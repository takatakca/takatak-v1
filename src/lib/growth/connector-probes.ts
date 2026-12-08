import "server-only";

// Real, read-only connection tests for connectors whose server credentials are
// set. Each probe makes one authenticated GET to the provider and reports only
// ok/not ok with a short reason: never a secret, never a response body.

import { attemptUpmindTestRequest } from "@/lib/integrations/upmind/client";

export type ProbeResult = { ok: boolean; detail: string };

type Fetcher = typeof fetch;

async function get(fetcher: Fetcher, url: string, headers: Record<string, string>): Promise<ProbeResult> {
  try {
    const response = await fetcher(url, { method: "GET", headers, signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (response.ok) return { ok: true, detail: `HTTP ${response.status}` };
    if (response.status === 401 || response.status === 403) return { ok: false, detail: `Credentials refused (HTTP ${response.status})` };
    return { ok: false, detail: `Provider answered HTTP ${response.status}` };
  } catch {
    return { ok: false, detail: "Provider unreachable or timed out" };
  }
}

function env(name: string, source: Record<string, string | undefined>): string {
  return source[name]?.trim() ?? "";
}

export const PROBEABLE_CONNECTORS = ["stripe", "twilio_sms", "cloudflare", "upmind"] as const;
export type ProbeableConnector = (typeof PROBEABLE_CONNECTORS)[number];

export function isProbeable(key: string): key is ProbeableConnector {
  return (PROBEABLE_CONNECTORS as readonly string[]).includes(key);
}

export async function probeConnector(
  key: ProbeableConnector,
  fetcher: Fetcher = fetch,
  source: Record<string, string | undefined> = process.env,
): Promise<ProbeResult> {
  switch (key) {
    case "stripe": {
      const secret = env("STRIPE_SECRET_KEY", source);
      if (!secret) return { ok: false, detail: "STRIPE_SECRET_KEY is not set" };
      return get(fetcher, "https://api.stripe.com/v1/balance", { Authorization: `Bearer ${secret}` });
    }
    case "twilio_sms": {
      const sid = env("TWILIO_ACCOUNT_SID", source);
      const token = env("TWILIO_AUTH_TOKEN", source);
      if (!sid || !token) return { ok: false, detail: "Twilio credentials are not set" };
      if (!/^AC[0-9a-f]{32}$/i.test(sid)) return { ok: false, detail: "TWILIO_ACCOUNT_SID has an invalid format" };
      return get(fetcher, `https://api.twilio.com/2010-04-01/Accounts/${sid}.json`, {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
      });
    }
    case "cloudflare": {
      const token = env("CLOUDFLARE_API_TOKEN", source);
      if (!token) return { ok: false, detail: "CLOUDFLARE_API_TOKEN is not set" };
      return get(fetcher, "https://api.cloudflare.com/client/v4/user/tokens/verify", { Authorization: `Bearer ${token}` });
    }
    case "upmind": {
      try {
        const result = await attemptUpmindTestRequest();
        return { ok: result.state === "connected", detail: result.state === "connected" ? "Billing API answered" : result.message.slice(0, 120) };
      } catch {
        return { ok: false, detail: "Billing API unreachable" };
      }
    }
  }
}
