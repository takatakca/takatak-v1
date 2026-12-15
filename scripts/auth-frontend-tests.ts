import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { NextRequest } from "next/server";
import { GET as handleAuthCallback } from "../src/app/auth/callback/route";
import { SUPPORT_RETURN_PATH_HEADER } from "../src/lib/auth/session-user";
import {
  formatAuthErrorMessage,
  isRetryableAuthFailure,
  parseAuthResponse,
} from "../src/lib/auth/parse-auth-response";
import { phoneAuthMessage } from "../src/lib/auth/phone-auth-message";
import { normalizePhone, validatePhone } from "../src/lib/auth/otp/phone";
import { authPageNavigation, type AuthPageQuery, authSwitchHref, sanitizeNextPath } from "../src/lib/security/safe-redirect";
import proxy from "../src/proxy";
import { challengeEmail, emailChallengeHref } from "../src/lib/auth/otp/email-challenge";

let failed = 0;

function assert(name: string, ok: boolean, detail = "") {
  if (ok) {
    console.log(`  PASS ${name}`);
    return;
  }
  failed += 1;
  console.error(`  FAIL ${name}${detail ? ` ${detail}` : ""}`);
}

function verifySafeNextPathInputs() {
  console.log("[auth-frontend] same-origin next-path sanitizer");
  const origin = "https://takatak.ca";
  const fallback = "/dashboard";
  const safeCases: Array<[string, string, string]> = [
    ["root-relative destination", "/dashboard", "/dashboard"],
    ["nested destination with a local query", "/dashboard/support?tab=billing", "/dashboard/support?tab=billing"],
    ["encoded path separator remains local", "/dashboard%2Fsupport", "/dashboard/support"],
    ["double-encoded separators remain same-origin", "/%252F%252Fevil.example", "/%2F%2Fevil.example"],
  ];

  for (const [name, raw, expected] of safeCases) {
    const sanitized = sanitizeNextPath(raw);
    const resolved = new URL(sanitized, origin);
    assert(name, sanitized === expected && resolved.origin === origin);
  }

  const hostileCases: Array<[string, string]> = [
    ["absolute HTTPS URL", "https://evil.example/path"],
    ["absolute HTTP URL", "http://evil.example/path"],
    ["protocol-relative URL", "//evil.example/path"],
    ["triple-slash URL", "///evil.example/path"],
    ["scheme-relative path", "/https://evil.example/path"],
    ["encoded protocol-relative URL", "/%2F%2Fevil.example/path"],
    ["backslash authority", "/\\\\evil.example/path"],
    ["encoded backslash authority", "/%5C%5Cevil.example/path"],
    ["encoded CRLF header injection", "/%0D%0ALocation%3A%20https%3A%2F%2Fevil.example"],
    ["encoded NUL", "/%00admin"],
    ["malformed percent escape", "/dashboard%2"],
    ["whitespace-prefixed path", " /dashboard"],
    ["non-root-relative path", "dashboard"],
    ["JavaScript URL", "javascript:alert(1)"],
    ["data URL", "data:text/html,hello"],
    ["query-embedded external scheme", "/dashboard?return=https%3A%2F%2Fevil.example"],
  ];

  for (const [name, raw] of hostileCases) {
    const sanitized = sanitizeNextPath(raw);
    const resolved = new URL(sanitized, origin);
    assert(name, sanitized === fallback && resolved.origin === origin);
  }

  const maliciousLogin = new URL(authSwitchHref("/login", "//evil.example/path"), origin);
  assert(
    "login switch drops an external next destination",
    maliciousLogin.origin === origin &&
      maliciousLogin.pathname === "/login" &&
      !maliciousLogin.searchParams.has("next"),
  );

  const maliciousRegister = new URL(authSwitchHref("/register", "https://evil.example/path"), origin);
  assert(
    "registration switch drops an absolute external next destination",
    maliciousRegister.origin === origin &&
      maliciousRegister.pathname === "/register" &&
      !maliciousRegister.searchParams.has("next"),
  );

  assert(
    "custom local fallback is retained for an invalid destination",
    sanitizeNextPath("//evil.example", "/oauth/consent") === "/oauth/consent",
  );
}

function verifyAuthPageNavigation() {
  const cases: Array<[string, AuthPageQuery, string]> = [
    ["default", {}, "/dashboard"],
    ["old login", { redirect: "/checkout/" }, "/checkout"],
    ["old registration", { redirect: "/checkout" }, "/checkout"],
    ["next wins", { next: "/dashboard/invoices", redirect: "/checkout" }, "/dashboard/invoices"],
    ["modern checkout query", { next: "/checkout?plan=hosting&lang=fr" }, "/checkout?plan=hosting&lang=fr"],
    ["unknown legacy page", { redirect: "/other" }, "/dashboard"],
    ["legacy query", { redirect: "/checkout?unexpected=value" }, "/dashboard"],
    ["external legacy URL", { redirect: "https://example.test" }, "/dashboard"],
    ["repeated redirect", { redirect: ["/checkout", "/checkout"] }, "/dashboard"],
    ["repeated next", { next: ["/a", "/b"], redirect: "/checkout" }, "/dashboard"],
    ["invalid next", { next: "//example.test", redirect: "/checkout/" }, "/dashboard"],
    ["empty next", { next: "", redirect: "/checkout/" }, "/dashboard"],
  ];
  for (const [label, params, expected] of cases) {
    const { nextPath, loginHref, registerHref } = authPageNavigation(params);
    const query = expected === "/dashboard" ? "" : `?next=${encodeURIComponent(expected)}`;
    assert(`auth pages agree on the return path for ${label}`,
      nextPath === expected && loginHref === `/login${query}` && registerHref === `/register${query}`);
  }
}

async function verifySupportReturnPaths() {
  console.log("[auth-frontend] support request context after sign-in");
  const origin = "https://takatak.ca";
  const support = "/dashboard/support";
  const hostingId = "abcdef00-0000-4000-8000-000000000001";
  const backup = `${support}?demande=hosting-backup&hosting=${hostingId}`;
  const staging = `${support}?demande=hosting-staging&hosting=${hostingId}`;
  const headers = { host: "takatak.ca", "x-forwarded-proto": "https" };
  const authEnv = {
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-auth-fixture",
  };
  const savedEnv = Object.keys(authEnv).map((key) => [key, process.env[key]] as const);
  Object.assign(process.env, authEnv);

  try {
    const redirects = [
      ["valid backup retains canonical service reference", `${support}?demande=hosting-backup&hosting=${hostingId.toUpperCase()}`, backup],
      ["staging keeps a valid service reference through sign-in", `${staging}&message=ignored`, staging],
      ["staging ignores a malformed service reference", `${support}?demande=hosting-staging&hosting=foreign`, `${support}?demande=hosting-staging`],
      ["restore ignores free text", `${support}?demande=hosting-restore&message=ignored`, `${support}?demande=hosting-restore`],
      ["other support links keep only the predefined kind", `${support}?demande=website-connect&hosting=${hostingId}`, `${support}?demande=website-connect`],
      ["ambiguous hosting reference is dropped", `${backup}&hosting=${hostingId}`, `${support}?demande=hosting-backup`],
      ["ambiguous request kind is dropped", `${support}?demande=website-connect&demande=deploy`, support],
      ["unknown request kind is dropped", `${support}?demande=unknown`, support],
      ["unrelated dashboard redirects keep their existing behavior", "/dashboard/web-hosting?demande=hosting-backup", "/dashboard/web-hosting"],
    ];
    for (const [name, path, expected] of redirects) {
      const response = await proxy(new NextRequest(`${origin}${path}`, { headers }));
      const login = new URL(response.headers.get("location") ?? "/", origin);
      assert(name, response.status === 307 && login.pathname === "/login" && login.searchParams.get("next") === expected);
    }

    const registration = new URL(authSwitchHref("/register", backup), origin);
    assert("existing login and registration sanitizers retain the support destination", sanitizeNextPath(registration.searchParams.get("next")) === backup);

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const spoofed = { ...headers, [SUPPORT_RETURN_PATH_HEADER]: "/dashboard/unrelated" };
    const internalHeader = `x-middleware-request-${SUPPORT_RETURN_PATH_HEADER}`;
    const scoped = await proxy(new NextRequest(`${origin}${backup}`, { headers: spoofed }));
    assert("workspace selection receives the validated support path", scoped.headers.get(internalHeader) === backup);
    const otherPage = await proxy(new NextRequest(`${origin}/dashboard`, { headers: spoofed }));
    assert("unrelated pages do not receive a supplied return-path header", !otherPage.headers.has(internalHeader));
  } finally {
    for (const [key, value] of savedEnv) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

async function main() {
  verifySafeNextPathInputs();
  verifyAuthPageNavigation();
  const stored = "checkout@example.test";
  for (const provider of ["supabase-email", "recovery-email"] as const) {
    const href = emailChallengeHref(provider, "/checkout");
    const query = new URL(href, "https://example.test").searchParams;
    assert(`${provider} keeps the address out of the URL and retains checkout`,
      href === `/otp?provider=${provider}&next=%2Fcheckout` && challengeEmail(query, stored) === stored);
    assert(`${provider} without tab state needs a new address`, challengeEmail(query, null) === "");
    assert(`${provider} keeps the default destination implicit`,
      emailChallengeHref(provider, "/dashboard") === `/otp?provider=${provider}`);
  }
  assert("older email links still work", challengeEmail(new URLSearchParams({email: stored}), "old@example.test") === stored);
  assert("unrelated OTP pages never select a stale address", challengeEmail(new URLSearchParams(), stored) === "");
  assert("phone challenge never selects the stored address",
    challengeEmail(new URLSearchParams({provider: "supabase-phone", phone: "fixture"}), stored) === "");
  await verifySupportReturnPaths();
  console.log("[auth-frontend] phone OTP error messages");
  assert("Nigeria local with chosen country", normalizePhone("070 1234 5678", "NG") === "+2347012345678");
  assert("Nigeria international remains unchanged", normalizePhone("+234 701 234 5678", "CA") === "+2347012345678");
  assert("Nigeria local never becomes invalid +0", normalizePhone("070 1234 5678") === null);
  assert("Canada local stays supported", normalizePhone("(514) 555-0123") === "+15145550123");
  assert("Unspecified international local number needs +country", normalizePhone("07700900123", "INTL") === null);
  assert("Nigerian leading 0 is not E.164", normalizePhone("+07012345678") === null);
  assert("Bad phone inputs are rejected", validatePhone("not-a-number") !== undefined);
  assert("Country-specific format guidance", validatePhone("07012345678", "CA")?.includes("selected country") === true);
  assert("unknown number → create identity", phoneAuthMessage("Signups not allowed for otp", "otp_disabled").includes("Create your identity"));
  assert("unknown number (message only)", phoneAuthMessage("Signups not allowed for otp").includes("Create your identity"));
  assert("phone provider off", phoneAuthMessage("Unsupported phone provider", "phone_provider_disabled").includes("not enabled"));
  assert("Twilio failure", phoneAuthMessage("Error sending confirmation OTP to provider: Invalid From Number", "sms_send_failed").includes("SMS provider"));
  assert("rate limit", phoneAuthMessage("For security purposes, you can only request this after 42 seconds.", "over_sms_send_rate_limit").includes("Too many"));
  assert("Supabase E.164 formatting error is actionable", phoneAuthMessage("Invalid phone number format (E.164 required)").includes("country calling code"));
  assert("Twilio country geo block is actionable", phoneAuthMessage("The number was blocked by Verify Geo Permissions 60605").includes("restricted"));
  assert("unknown error stays generic", phoneAuthMessage("boom") === "Unable to send the TAKATAK SMS code. Please try again.");

  console.log("[auth-frontend] OTP response parsing");

  const loginRoute = readFileSync(
    resolve(process.cwd(), "src/app/api/auth/login/route.ts"),
    "utf8",
  );
  const verifyRoute = readFileSync(
    resolve(process.cwd(), "src/app/api/auth/verify-otp/route.ts"),
    "utf8",
  );
  const resendRoute = readFileSync(
    resolve(process.cwd(), "src/app/api/auth/resend-code/route.ts"),
    "utf8",
  );

  assert(
    "legacy login route cannot send server-side phone OTP",
    !loginRoute.includes("sendPhoneOtp(") &&
      loginRoute.includes("phone_auth_migrated"),
  );
  assert(
    "legacy verify route cannot convert Twilio phone proof into an email-confirmed session",
    !verifyRoute.includes("verifyPhoneOtp(") &&
      verifyRoute.includes("phone_auth_migrated"),
  );
  assert(
    "legacy resend route cannot use the old phone OTP sender",
    !resendRoute.includes("sendPhoneOtp(") &&
      resendRoute.includes("phone_auth_migrated"),
  );

  const missingInvitation = await handleAuthCallback(new NextRequest(
    "https://takatak.ca/auth/callback?type=invite&token_hash=fixture",
  ));
  const missingDestination = new URL(missingInvitation.headers.get("location") ?? "https://invalid.example");
  assert(
    "a missing workspace token is rejected before invite verification",
    missingInvitation.status === 307 &&
      missingDestination.pathname === "/login" &&
      missingDestination.searchParams.get("error") === "invitation_token_missing",
  );
  const invalidInvitation = await handleAuthCallback(new NextRequest(
    "https://takatak.ca/auth/callback?type=magiclink&invitation_token=invalid&token_hash=fixture",
  ));
  const invalidDestination = new URL(invalidInvitation.headers.get("location") ?? "https://invalid.example");
  assert(
    "an invalid invitation token is rejected before magic-link verification",
    invalidInvitation.status === 307 &&
      invalidDestination.pathname === "/login" &&
      invalidDestination.searchParams.get("error") === "invalid_invitation_link",
  );

  const loginForm = readFileSync(
    resolve(process.cwd(), "src/components/auth/master-phone-login-form.tsx"),
    "utf8",
  );
  const smsLoginRoute = readFileSync(
    resolve(process.cwd(), "src/app/api/auth/sms-login/route.ts"),
    "utf8",
  );
  assert(
    "SMS login uses a same-origin backend and never replays the request",
    loginForm.includes('fetch("/api/auth/sms-login"') &&
      !loginForm.includes("signInWithOtp(") &&
      smsLoginRoute.includes("shouldCreateUser: false") &&
      smsLoginRoute.includes("readTrustedJsonBody(") &&
      !smsLoginRoute.includes("setTimeout("),
  );
  const registrationForm = readFileSync(
    resolve(process.cwd(), "src/components/auth/master-phone-registration-form.tsx"),
    "utf8",
  );
  // The phone form itself stays in the repo (switched off), but the login opens on email.
  const loginPage = readFileSync(resolve(process.cwd(), "src/app/(website)/login/page.tsx"), "utf8");
  const registerPage = readFileSync(resolve(process.cwd(), "src/app/(website)/register/page.tsx"), "utf8");
  const emailGoogleForm = readFileSync(resolve(process.cwd(), "src/components/auth/email-google-auth-form.tsx"), "utf8");
  const emailCodeRoute = readFileSync(resolve(process.cwd(), "src/app/api/auth/email-code/route.ts"), "utf8");
  const otpForm = readFileSync(resolve(process.cwd(), "src/components/auth/otp-form.tsx"), "utf8");
  const smsRegisterRoute = readFileSync(resolve(process.cwd(), "src/app/api/auth/sms-register/route.ts"), "utf8");
  assert(
    "login and register offer only an email code or Google (owner order 2026-11-12)",
    loginPage.includes("EmailGoogleAuthForm") &&
      registerPage.includes("EmailGoogleAuthForm") &&
      !loginPage.includes("MasterPhoneLoginForm") &&
      !registerPage.includes("MasterPhoneRegistrationForm") &&
      !emailGoogleForm.includes("type=\"tel\"") &&
      !emailGoogleForm.toLowerCase().includes("sms"),
  );
  assert(
    "Google sign-in starts with Supabase OAuth and returns through the existing /auth/callback",
    emailGoogleForm.includes('provider: "google"') &&
      emailGoogleForm.includes("signInWithOAuth(") &&
      emailGoogleForm.includes('"/auth/callback"'),
  );
  assert(
    "email code goes through a same-origin backend, creates the account for a new address, and is not replayed",
    emailGoogleForm.includes('fetch("/api/auth/email-code"') &&
      !emailGoogleForm.includes("signInWithOtp(") &&
      emailCodeRoute.includes("shouldCreateUser: true") &&
      emailCodeRoute.includes("readTrustedJsonBody(") &&
      !emailCodeRoute.includes("setTimeout("),
  );
  assert(
    "registration requires the terms before either method starts",
    emailGoogleForm.includes("requireTerms()") &&
      emailGoogleForm.includes('mode === "register"'),
  );
  assert(
    "the code is verified as an email OTP, then the profile is synchronized",
    otpForm.includes('provider === "supabase-email"') &&
      otpForm.includes('type: "email"') &&
      otpForm.indexOf('type: "email"') < otpForm.indexOf("/api/auth/sync-profile"),
  );
  assert(
    "SMS login and SMS registration answer 410 unless TAKATAK_PHONE_LOGIN=true",
    smsLoginRoute.includes('process.env.TAKATAK_PHONE_LOGIN !== "true"') &&
      smsRegisterRoute.includes('process.env.TAKATAK_PHONE_LOGIN !== "true"') &&
      smsLoginRoute.includes("410") &&
      smsRegisterRoute.includes("410"),
  );
  assert(
    "registration does not submit an unverified recovery email",
    !registrationForm.includes("validateEmail") &&
      registrationForm.includes("confirm the message sent to that inbox"),
  );

  const accessRoute = readFileSync(
    resolve(process.cwd(), "src/app/api/account/access/route.ts"),
    "utf8",
  );
  const profileSync = readFileSync(
    resolve(process.cwd(), "src/lib/auth/profile-sync.ts"),
    "utf8",
  );
  assert(
    "account access cannot mark a new email confirmed",
    !accessRoute.includes("email_confirm") &&
      !accessRoute.includes("updateUserById") &&
      accessRoute.includes("verificationPending") &&
      accessRoute.includes("account_email_verification_requested"),
  );
  assert(
    "profile sync ignores client-supplied email metadata",
    !profileSync.includes("user_metadata?.email") &&
      !profileSync.includes("user_metadata.email") &&
      profileSync.includes("email_confirmed_at"),
  );

  const json = await parseAuthResponse(
    new Response(JSON.stringify({ ok: false, message: "Invalid OTP recheck!", code: "invalid_otp" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    }),
  );
  assert("valid JSON uses server message", json.message === "Invalid OTP recheck!");
  assert("invalid OTP is not retryable", isRetryableAuthFailure(json) === false);

  const html = await parseAuthResponse(
    new Response("<html>Internal Server Error</html>", {
      status: 500,
      headers: { "content-type": "text/html" },
    }),
  );
  assert("HTML 500 is non-json", html.kind === "non_json");
  assert("HTML 500 uses stable fallback", html.message.includes("temporarily unavailable"));
  assert("HTML 500 is retryable", isRetryableAuthFailure(html) === true);

  const plain = await parseAuthResponse(
    new Response("Internal Server Error", {
      status: 500,
      headers: { "content-type": "text/plain" },
    }),
  );
  assert("plain text 500 is non-json", plain.kind === "non_json");

  const empty = await parseAuthResponse(new Response("", { status: 500 }));
  assert("empty response is handled", empty.kind === "empty");

  const withId = await parseAuthResponse(
    new Response(
      JSON.stringify({
        ok: false,
        message: "The verification service is temporarily unavailable.",
        errorId: "atk_test_1",
      }),
      { status: 500, headers: { "content-type": "application/json" } },
    ),
  );
  assert(
    "errorId is shown to users",
    formatAuthErrorMessage(withId).includes("atk_test_1"),
  );

  const session = await parseAuthResponse(
    new Response(
      JSON.stringify({
        ok: false,
        message: "Unable to start a session. Please try again.",
        code: "session_unavailable",
      }),
      { status: 503, headers: { "content-type": "application/json" } },
    ),
  );
  assert("session failure is retryable", isRetryableAuthFailure(session) === true);

  if (failed > 0) {
    process.exit(1);
  }
}

void main();
