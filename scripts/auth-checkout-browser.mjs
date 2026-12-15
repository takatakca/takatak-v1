// Run with Playwright against a local test build using the Supabase fixture
// http://127.0.0.1:54321. All auth exchanges are intercepted in the browser.
import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = new URL(process.argv[2] || "http://127.0.0.1:3231");
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.protocol, "http:");
const fixture = "http://127.0.0.1:54321";
const email = "visitor@example.test";
const code = "123456";

async function check(browser, locale, width) {
  const context = await browser.newContext({
    locale, viewport: { width, height: 850 }, serviceWorkers: "block",
  });
  const requests = [];
  const errors = [];
  let googleCallback;
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const reply = json => route.fulfill({
      json, headers: { "Access-Control-Allow-Origin": base.origin },
    });
    if (url.origin === fixture && request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: {
        "Access-Control-Allow-Origin": base.origin,
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": request.headers()["access-control-request-headers"] || "*",
      } });
    }
    if (url.origin === fixture && path === "/auth/v1/authorize") {
      googleCallback = url.searchParams.get("redirect_to");
      return route.fulfill({ contentType: "text/html", body: "OAuth fixture" });
    }
    if (url.origin === fixture && path === "/auth/v1/verify") {
      requests.push(path);
      const body = request.postDataJSON();
      if (body.type !== "email" || body.email !== email || body.token !== code) {
        errors.push("Incorrect Supabase verification body");
      }
      return reply({
        user: { id: "00000000-0000-4000-8000-000000000001", email },
        access_token: "local-test-session", refresh_token: "local-test-refresh",
        token_type: "bearer", expires_in: 3600,
      });
    }
    if (url.origin !== base.origin) return route.abort();
    if (path.startsWith("/api/auth/")) {
      requests.push(path);
      if (path === "/api/auth/verify-otp") {
        const body = request.postDataJSON();
        if (body.email !== "recovery@example.test" || body.next !== "/checkout" || body.otp !== code) {
          errors.push("Incorrect recovery verification body");
        }
      }
      return reply({ ok: true });
    }
    if (!["GET", "HEAD"].includes(request.method())) return route.abort();
    return route.continue();
  });
  try {
    const go = path => page.goto(new URL(path, base).href, { waitUntil: "networkidle" });
    const submit = page.locator("[data-auth-form] button[type=submit]");
    const create = page.locator('a[href="/register?next=%2Fcheckout"]');
    const login = page.locator('a[href="/login?next=%2Fcheckout"]');
    const digit = page.locator('input[autocomplete="one-time-code"]');
    const enterCode = async () => {
      await digit.fill(code);
      await page.waitForURL(url => url.origin === base.origin && url.pathname === "/checkout");
      await page.locator("main h1").first().waitFor();
      assert.equal(await page.evaluate(() => sessionStorage.getItem("verifyEmail")), null);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false,
        "the checkout must fit the viewport");
    };
    await go("/login?redirect=%2Fcheckout%2F");
    await create.first().waitFor();
    await create.first().click();
    await page.waitForURL("**/register?next=%2Fcheckout");
    await login.first().waitFor();
    await page.locator("#auth-email").fill(email);
    await submit.click();
    await page.locator("[data-auth-form] [role=alert]").waitFor();
    assert.deepEqual(requests, []);
    await page.locator('[data-auth-form] input[type="checkbox"]').check();
    await submit.click();
    await digit.waitFor();
    assert.equal(new URL(page.url()).search, "?provider=supabase-email&next=%2Fcheckout");
    await page.reload({ waitUntil: "networkidle" });
    await page.getByText(email, { exact: true }).first().waitFor();
    await login.first().waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    await enterCode();
    assert.deepEqual(requests, ["/api/auth/email-code", "/auth/v1/verify", "/api/auth/sync-profile"]);
    console.log("PASS", locale, width, "terms, registration, reload, OTP, sync and checkout");

    await go("/signup?redirect=/checkout/");
    assert.equal(new URL(page.url()).pathname + new URL(page.url()).search, "/register?next=%2Fcheckout");
    await login.first().click();
    await page.waitForURL("**/login?next=%2Fcheckout");
    await page.locator("#auth-email").fill(email);
    await submit.click();
    await digit.waitFor();
    await page.getByRole("button", { name: /recovery email|courriel de récupération/i }).click();
    await page.locator("#otp-email").fill("recovery@example.test");
    await page.locator('form:has(#otp-email) button[type=submit]').click();
    await page.waitForURL("**/otp?provider=recovery-email&next=%2Fcheckout");
    await page.reload({ waitUntil: "networkidle" });
    await enterCode();
    assert.deepEqual(requests.slice(3), ["/api/auth/email-code", "/api/auth/login", "/api/auth/verify-otp"]);
    console.log("PASS", locale, width, "signup alias, login switch, recovery provider and checkout");

    await go("/login?next=/a&next=/b&redirect=/checkout");
    assert.equal(await create.count(), 0);
    await page.locator('a[href="/register"]:visible').last().waitFor();
    await go("/login?redirect=/checkout/");
    await page.locator('[data-auth-form] button[type="button"]').click();
    await page.waitForURL(url => url.origin === fixture);
    assert.equal(googleCallback, base.origin + "/auth/callback?next=%2Fcheckout");
    assert.deepEqual(errors, []);
    console.log("PASS", locale, width, "ambiguous input falls back, Google callback retains checkout");
  } finally {
    await context.close();
  }
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    for (const [locale, width] of [["fr-CA", 360], ["en-CA", 1280]]) {
      await check(browser, locale, width);
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
