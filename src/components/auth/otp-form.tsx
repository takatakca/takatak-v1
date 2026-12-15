"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { challengeEmail, emailChallengeHref } from "@/lib/auth/otp/email-challenge";
import { Loader2, Mail, Phone } from "lucide-react";
import {
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { createSupabaseBrowserClient } from "@/lib/auth/supabase-browser";
import {
  formatAuthErrorMessage,
  parseAuthResponse,
} from "@/lib/auth/parse-auth-response";
import { useLanguage } from "@/lib/website/use-language";
import { authMessageFr } from "@/lib/auth/auth-messages-fr";

export function OtpForm({ nextPath: next, loginHref }: { nextPath: string; loginHref: string }) {
  // Public page: the visitor's site language (French first for French browsers).
  const fr = useLanguage().lang === "fr";
  const searchParams = useSearchParams();
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const submissionInProgressReference = useRef(false);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState<string[]>(() => new Array(6).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);
  const [canResend, setCanResend] = useState(true);
  const [countdown, setCountdown] = useState(60);
  const [step, setStep] = useState<"code" | "enter-email">("code");
  const [emailDraft, setEmailDraft] = useState("");

  const provider = searchParams.get("provider");

  useEffect(() => {
    const queryEmail = challengeEmail(searchParams, sessionStorage.getItem("verifyEmail"));
    const queryPhone = searchParams.get("phone")?.trim() ?? "";

    setEmail(queryEmail);
    setPhone(queryPhone);
    setEmailDraft(queryEmail);

    setStep(queryEmail || queryPhone ? "code" : "enter-email");

    const storedAttempts = sessionStorage.getItem("otpAttempts");
    if (storedAttempts) {
      setAttempts(Number.parseInt(storedAttempts, 10) || 0);
    }
  }, [searchParams]);

  useEffect(() => {
    sessionStorage.setItem("otpAttempts", String(attempts));
  }, [attempts]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, [step]);

  useEffect(() => {
    if (canResend) {
      return;
    }

    setCountdown(60);
    const timer = window.setInterval(() => {
      setCountdown((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [canResend]);

  async function verifyCode(digits: string[]) {
    if (submissionInProgressReference.current || loading) {
      return;
    }

    if (digits.some((digit) => digit === "")) {
      setError("Please enter all 6 digits");
      return;
    }

    if (!email && !phone) {
      setError("No contact info found. Please return to the login page.");
      return;
    }

    submissionInProgressReference.current = true;
    setLoading(true);
    setError(null);

    try {
      if (provider === "supabase-email" && email) {
        // Email code through the TAKATAK identity (owner order 2026-11-12: email and Google only).
        const supabase = createSupabaseBrowserClient();
        if (!supabase) {
          setError("TAKATAK authentication is not configured.");
          return;
        }

        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          email,
          token: digits.join(""),
          type: "email",
        });

        if (verifyError || !data.session || !data.user) {
          setError(
            verifyError?.message?.toLowerCase().includes("expired")
              ? "That code has expired. Request a new code."
              : "The code is invalid or has expired.",
          );
          setAttempts((current) => current + 1);
          return;
        }

        const syncResponse = await fetch("/api/auth/sync-profile", {
          method: "POST",
          credentials: "same-origin",
          headers: { Accept: "application/json" },
        });
        const syncResult = await parseAuthResponse(syncResponse);
        if (!syncResult.ok) {
          setError(
            formatAuthErrorMessage(syncResult) ||
              "Your email was verified, but TAKATAK could not finalize your profile.",
          );
          return;
        }

        sessionStorage.removeItem("verifyEmail");
        sessionStorage.removeItem("verifyPhone");
        sessionStorage.removeItem("otpAttempts");
        window.location.assign(next);
        return;
      }

      if (provider === "supabase-phone" && phone) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) {
          setError("TAKATAK authentication is not configured.");
          return;
        }

        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          phone,
          token: digits.join(""),
          type: "sms",
        });

        if (verifyError || !data.session || !data.user) {
          setError(
            verifyError?.message?.toLowerCase().includes("expired")
              ? "That SMS code has expired. Request a new code."
              : "The SMS code is invalid or has expired.",
          );
          setAttempts((current) => current + 1);
          return;
        }

        const syncResponse = await fetch("/api/auth/sync-profile", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
          },
        });

        const syncResult = await parseAuthResponse(syncResponse);
        if (!syncResult.ok) {
          setError(
            formatAuthErrorMessage(syncResult) ||
              "Your mobile was verified, but TAKATAK could not finalize your profile.",
          );
          return;
        }

        sessionStorage.removeItem("verifyEmail");
        sessionStorage.removeItem("verifyPhone");
        sessionStorage.removeItem("otpAttempts");
        window.location.assign(next);
        return;
      }

      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email || undefined,
          phone: phone || undefined,
          otp: digits.join(""),
          next,
        }),
      });

      const result = await parseAuthResponse(response);

      if (!result.ok) {
        setError(formatAuthErrorMessage(result));
        if (result.code === "invalid_otp") {
          setAttempts((current) => current + 1);
        }
        if (
          result.code === "too_many_attempts" ||
          result.code === "disabled_account"
        ) {
          setLocked(true);
        }
        return;
      }

      sessionStorage.removeItem("verifyEmail");
      sessionStorage.removeItem("verifyPhone");
      sessionStorage.removeItem("otpAttempts");

      window.location.assign(result.redirectTo ?? next);
    } catch {
      setError(
        "A network error occurred. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
      submissionInProgressReference.current = false;
    }
  }

  async function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    await verifyCode(otp);
  }

  function applyDigits(raw: string, startIndex: number) {
    const incoming = raw.replace(/\D/g, "");
    if (!incoming) {
      return;
    }

    const start = incoming.length >= 6 ? 0 : startIndex;
    const nextDigits = [...otp];
    const usable = incoming.slice(0, 6 - start);

    for (let offset = 0; offset < usable.length; offset += 1) {
      nextDigits[start + offset] = usable[offset] ?? "";
    }

    setOtp(nextDigits);
    setError(null);

    const focusIndex = Math.min(start + usable.length, 5);
    inputRefs.current[focusIndex]?.focus();

    if (nextDigits.every((item) => item !== "")) {
      void verifyCode(nextDigits);
    }
  }

  function handleChange(value: string, index: number) {
    const digits = value.replace(/\D/g, "");

    if (digits.length > 1) {
      applyDigits(digits, index);
      return;
    }

    const nextDigits = [...otp];
    nextDigits[index] = digits.slice(-1);
    setOtp(nextDigits);
    setError(null);

    if (digits && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (digits && nextDigits.every((item) => item !== "")) {
      void verifyCode(nextDigits);
    }
  }

  function handlePaste(
    event: ClipboardEvent<HTMLInputElement>,
    index: number,
  ) {
    event.preventDefault();
    applyDigits(event.clipboardData.getData("text"), index);
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    index: number,
  ) {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  async function resendCode() {
    if (!canResend || loading) {
      return;
    }

    if (!email && !phone) {
      setError("Email or phone number is not found");
      return;
    }

    setLoading(true);
    setError(null);
    setCanResend(false);

    try {
      if (provider === "supabase-email" && email) {
        const response = await fetch("/api/auth/email-code", {
          method: "POST",
          credentials: "same-origin",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const result = await parseAuthResponse(response);
        if (!result.ok) {
          setError(formatAuthErrorMessage(result));
          setCanResend(true);
          return;
        }
        setAttempts(0);
        setLocked(false);
        return;
      }

      if (provider === "supabase-phone" && phone) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) {
          setError("TAKATAK authentication is not configured.");
          setCanResend(true);
          return;
        }

        const { error: resendError } = await supabase.auth.resend({
          type: "sms",
          phone,
        });

        if (resendError) {
          setError("Unable to resend the TAKATAK SMS code. Please try again.");
          setCanResend(true);
          return;
        }

        setAttempts(0);
        setLocked(false);
        return;
      }

      const response = await fetch("/api/auth/resend-code", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email || undefined,
          phone: phone || undefined,
        }),
      });

      const result = await parseAuthResponse(response);
      if (!result.ok) {
        setError(formatAuthErrorMessage(result));
        setCanResend(true);
        return;
      }

      setAttempts(0);
      setLocked(false);
    } catch {
      setError("A network error occurred. Check your connection and try again.");
      setCanResend(true);
    } finally {
      window.setTimeout(() => setCanResend(true), 60_000);
      setLoading(false);
    }
  }

  async function sendToEmail(event: FormEvent) {
    event.preventDefault();
    const nextEmail = emailDraft.trim().toLowerCase();
    if (!nextEmail) {
      setError("Email is required.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: nextEmail }),
      });

      const result = await parseAuthResponse(response);
      if (!result.ok) {
        setError(formatAuthErrorMessage(result));
        return;
      }

      setEmail(nextEmail);
      setPhone("");
      sessionStorage.setItem("verifyEmail", nextEmail);
      sessionStorage.removeItem("verifyPhone");
      // The recovery code came from /api/auth/login, not the initial
      // Supabase challenge. Keep verification and resend on that provider.
      window.history.replaceState(null, "", emailChallengeHref("recovery-email", next));
      setOtp(new Array(6).fill(""));
      setAttempts(0);
      setLocked(false);
      setStep("code");
    } catch {
      setError("A network error occurred. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (step === "enter-email") {
    return (
      <form onSubmit={sendToEmail} className="space-y-4" aria-busy={loading}>
        <div>
          <label
            htmlFor="otp-email"
            className="mb-1.5 block text-xs font-semibold text-foreground"
          >
            {fr ? "Courriel de récupération déjà vérifié" : "Previously verified recovery email"}
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="otp-email"
              type="email"
              value={emailDraft}
              onChange={(event) => {
                setEmailDraft(event.target.value);
                setError(null);
              }}
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="you@company.com"
            />
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-lg bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200"
          >
            {fr ? authMessageFr(error) : error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:opacity-60"
          style={{ backgroundImage: "var(--gradient-hero)" }}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          {loading ? (fr ? "Envoi du code…" : "Sending code…") : fr ? "Recevoir un code" : "Send sign-in code"}
        </button>

        <button
          type="button"
          onClick={() => {
            setAttempts(0);
            setStep("code");
          }}
          className="block w-full text-center text-xs font-semibold text-primary"
        >
          {fr ? "Utiliser le code déjà envoyé" : "Use the code already sent"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" aria-busy={loading}>
      {provider === "supabase-email" ? (
        // A first-time address can receive Supabase's confirmation link instead
        // of a code. The link works (/auth/callback), so say so.
        <p className="rounded-lg bg-sky-50 px-3 py-2.5 text-xs font-medium text-sky-900 ring-1 ring-inset ring-sky-200">
          {fr
            ? "Nouveau client ? Si le courriel contient un bouton « Confirm email address » au lieu d’un code, touchez ce bouton pour terminer votre inscription. Vérifiez aussi les pourriels."
            : "New here? If the email has a “Confirm email address” link instead of a code, tap that link to finish signing up. Check your spam folder too."}
        </p>
      ) : null}

      {phone ? (
        <p className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
          {phone}
        </p>
      ) : email ? (
        <p className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
          {email}
        </p>
      ) : (
        <p className="text-sm font-medium text-rose-700">
          {fr ? "Aucune coordonnée trouvée. Retournez à la page de connexion." : "No contact info found. Please return to the login page."}
        </p>
      )}

      <div className="flex justify-center gap-2">
        {otp.map((digit, index) => (
          <input
            key={index}
            ref={(element) => {
              inputRefs.current[index] = element;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={6}
            value={digit}
            disabled={locked || loading}
            onChange={(event) => handleChange(event.target.value, index)}
            onPaste={(event) => handlePaste(event, index)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            aria-label={fr ? `Chiffre ${index + 1} sur 6` : `Digit ${index + 1} of 6`}
            className={`h-12 w-10 rounded-lg border bg-background text-center text-lg font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-muted ${
              digit ? "border-border" : "border-rose-300"
            }`}
          />
        ))}
      </div>

      {locked ? (
        <p className="text-center text-xs font-medium text-rose-700">
          {fr ? "Vous avez atteint le nombre maximal de tentatives. Réessayez plus tard." : "You have reached the maximum number of attempts. Please try again later."}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200"
        >
          {fr ? authMessageFr(error) : error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading || locked}
        className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        style={{ backgroundImage: "var(--gradient-hero)" }}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {loading ? "Verifying…" : "Verify"}
      </button>

      <div className="space-y-2 text-center">
        <button
          type="button"
          onClick={() => void resendCode()}
          disabled={!canResend || loading}
          className="text-xs font-semibold text-primary disabled:text-muted-foreground"
        >
          {canResend
            ? (fr ? "Renvoyer le code" : "Resend one-time password")
            : (fr ? `Veuillez patienter… ${countdown} s` : `Please wait… ${countdown}s`)}
        </button>
        <button
          type="button"
          onClick={() => {
            setAttempts(0);
            setStep("enter-email");
          }}
          className="block w-full text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          {fr ? "Se connecter avec un courriel de récupération déjà vérifié" : "Sign in using an already verified recovery email"}
        </button>
        <Link
          href={loginHref}
          className="block text-xs font-semibold text-primary"
        >
          {fr ? "Aller à la connexion" : "Go to Login"}
        </Link>
      </div>
    </form>
  );
}
