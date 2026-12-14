// Newsletter configuration. New sign-ups are off until the owner enables the
// website leads intake, selects the TAKATAK workspace, configures signing keys,
// and provides the mailing address CASL requires in every message.
//
// Confirm/unsubscribe links intentionally depend on the workspace id + token
// keyring, not the public sign-up kill-switch, so withdrawal keeps working even
// while new sign-ups are disabled.

import { brand } from "@/lib/website/brand";
import { readWebsiteLeadsClientId, readWebsiteLeadsConfig } from "@/lib/website-leads/config";

import {
  buildNewsletterTokenKeyring,
  type NewsletterSender,
  type NewsletterTokenKeyring,
} from "./consent";

/** Public business name (owner's entity rule: Groupe TAKATAK everywhere public). */
export const NEWSLETTER_SENDER_NAME = "Groupe TAKATAK";
const MAX_PREVIOUS_TOKEN_KEYS = 4;

export type NewsletterConfig =
  | { enabled: false; missing: string[] }
  | { enabled: true; clientId: string; keyring: NewsletterTokenKeyring; sender: NewsletterSender };

function previousTokenSecrets(env: Record<string, string | undefined>): string[] | null {
  const raw = env.NEWSLETTER_TOKEN_PREVIOUS_SECRETS?.trim() ?? "";
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > MAX_PREVIOUS_TOKEN_KEYS) return null;
    const secrets = parsed.map((value) => (typeof value === "string" ? value.trim() : ""));
    if (secrets.some((secret) => secret.length < 32)) return null;
    return Array.from(new Set(secrets));
  } catch {
    return null;
  }
}

function tokenKeyring(env: Record<string, string | undefined>): NewsletterTokenKeyring | null {
  const current = env.NEWSLETTER_TOKEN_SECRET?.trim() ?? "";
  const previous = previousTokenSecrets(env);
  if (current.length < 32 || previous === null) return null;
  return buildNewsletterTokenKeyring(current, previous.filter((secret) => secret !== current));
}

export function readNewsletterConfig(env: Record<string, string | undefined> = process.env): NewsletterConfig {
  const leads = readWebsiteLeadsConfig(env);
  const keyring = tokenKeyring(env);
  const address = env.NEWSLETTER_SENDER_ADDRESS?.trim().replace(/\s+/g, " ") ?? "";
  const missing: string[] = [];
  if (!leads.enabled) missing.push("WEBSITE_LEADS_ENABLED / WEBSITE_LEADS_CLIENT_ID");
  if (!keyring) missing.push("NEWSLETTER_TOKEN_SECRET / NEWSLETTER_TOKEN_PREVIOUS_SECRETS");
  if (address.length < 10 || address.length > 200) missing.push("NEWSLETTER_SENDER_ADDRESS");
  if (missing.length || !leads.enabled || !keyring) return { enabled: false, missing };
  return {
    enabled: true,
    clientId: leads.clientId,
    keyring,
    sender: { name: NEWSLETTER_SENDER_NAME, address, email: brand.supportEmail, web: brand.domain },
  };
}

/**
 * Confirm/unsubscribe links stay valid while public sign-ups are disabled.
 * Only a valid workspace id and token keyring are required.
 */
export function readNewsletterLinkConfig(
  env: Record<string, string | undefined> = process.env,
): { clientId: string; keyring: NewsletterTokenKeyring } | null {
  const clientId = readWebsiteLeadsClientId(env);
  const keyring = tokenKeyring(env);
  if (!clientId || !keyring) return null;
  return { clientId, keyring };
}
