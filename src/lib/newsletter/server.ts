import "server-only";

import { isGmailSmtpConfigured, isSendgridConfigured } from "@/lib/auth/otp/env";
import { getApplicationOrigin } from "@/lib/config/app-origin";
import { sendModeratorEmail, type ModeratorEmailResult } from "@/lib/contributions/moderator-email";

import {
  confirmationEmail,
  signToken,
  type Lang,
  type NewsletterSender,
  type NewsletterTokenKeyring,
} from "./consent";
import { readNewsletterConfig, type NewsletterConfig } from "./config";

export function newsletterReady(): NewsletterConfig {
  const config = readNewsletterConfig();
  if (!config.enabled) return config;
  if (!isSendgridConfigured() && !isGmailSmtpConfigured()) {
    return { enabled: false, missing: ["SENDGRID_API_KEY or Gmail SMTP"] };
  }
  return config;
}

export function newsletterLinks(
  id: string,
  keyring: NewsletterTokenKeyring,
  stamp = "",
): { confirm: string; unsubscribe: string } {
  const origin = getApplicationOrigin();
  return {
    confirm: `${origin}/infolettre/confirmer?t=${encodeURIComponent(signToken("confirm", id, keyring, stamp))}`,
    unsubscribe: `${origin}/infolettre/desabonnement?t=${encodeURIComponent(signToken("unsubscribe", id, keyring))}`,
  };
}

export async function sendConfirmation(input: {
  to: string;
  id: string;
  stamp: string;
  lang: Lang;
  sender: NewsletterSender;
  keyring: NewsletterTokenKeyring;
}): Promise<ModeratorEmailResult> {
  const links = newsletterLinks(input.id, input.keyring, input.stamp);
  const email = confirmationEmail(input.lang, input.sender, links.confirm, links.unsubscribe);
  return sendModeratorEmail({ to: input.to, ...email, fromName: input.sender.name });
}
