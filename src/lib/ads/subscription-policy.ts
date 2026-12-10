import {
  ADS_PLAN_CATALOG,
  ADS_UNSUBSCRIBED_PLAN_CODE,
  isAdsPlanCode,
} from "./plan-catalog";
import type {
  AdsFeature,
  AdsPlanCode,
  AdsSubscriptionAccess,
} from "./types";

const PAID_STATUSES = new Set([
  "trial",
  "active",
  "past_due",
  "grace_period",
]);

function parseDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function resolveAdsSubscriptionAccess(input: {
  status?: string | null;
  cancelAtPeriodEnd?: boolean;
  currentPeriodEnd?: Date | string | null;
  now?: Date;
}): AdsSubscriptionAccess {
  const status = input.status ?? null;
  const now = input.now ?? new Date();
  const periodEnd = parseDate(input.currentPeriodEnd);

  if (PAID_STATUSES.has(status ?? "")) {
    if (
      input.cancelAtPeriodEnd &&
      (!periodEnd || periodEnd.getTime() <= now.getTime())
    ) {
      return "blocked";
    }
    return "paid";
  }

  if (
    status === "canceled" &&
    periodEnd &&
    periodEnd.getTime() > now.getTime()
  ) {
    return "paid";
  }

  return "blocked";
}

export function resolveEffectiveAdsPlan(input: {
  status?: string | null;
  planCode?: string | null;
  cancelAtPeriodEnd?: boolean;
  currentPeriodEnd?: Date | string | null;
  now?: Date;
}): AdsPlanCode {
  const access = resolveAdsSubscriptionAccess(input);
  if (access !== "paid" || !isAdsPlanCode(input.planCode)) {
    return ADS_UNSUBSCRIBED_PLAN_CODE;
  }
  return input.planCode;
}

export function adsSubscriptionAllows(
  input: {
    status?: string | null;
    planCode?: string | null;
    cancelAtPeriodEnd?: boolean;
    currentPeriodEnd?: Date | string | null;
    now?: Date;
  },
  feature: AdsFeature,
): boolean {
  const planCode = resolveEffectiveAdsPlan(input);
  return ADS_PLAN_CATALOG[planCode].features.includes(feature);
}

export type AdsCampaignScopeKey = "single_site" | "local_network" | "max_lead_pro";

const SCOPE_FEATURE: Record<AdsCampaignScopeKey, AdsFeature> = {
  single_site: "single_site_campaigns",
  local_network: "network_campaigns",
  max_lead_pro: "max_lead_pro",
};

/**
 * The campaign types a workspace may create. Mirrors the server rule in
 * createAdsCampaign: a billing-exempt workspace may create every type,
 * otherwise the paid plan decides.
 */
export function allowedAdsScopes(
  subscription: Parameters<typeof adsSubscriptionAllows>[0] | null | undefined,
  exempt: boolean,
): AdsCampaignScopeKey[] {
  const all = Object.keys(SCOPE_FEATURE) as AdsCampaignScopeKey[];
  if (exempt) return all;
  if (!subscription) return [];
  return all.filter((scope) => adsSubscriptionAllows(subscription, SCOPE_FEATURE[scope]));
}

/** Exact, client-readable cause when no campaign type is allowed (bilingual). */
export function adsLockReason(
  subscription: { status?: string | null; planCode?: string | null; planName?: string | null } | null | undefined,
): string {
  if (!subscription) {
    return "Cet espace n’a aucun abonnement TAKATAK ADS : choisissez le forfait TAKATAK ADS Direct ou supérieur pour créer des campagnes. · This workspace has no TAKATAK ADS subscription: choose TAKATAK ADS Direct or higher to create campaigns.";
  }
  const status = subscription.status ?? "inconnu";
  const plan = subscription.planName ?? subscription.planCode ?? "—";
  return `Votre abonnement (${plan}, état : ${status}) ne permet pas de créer de campagne : il est expiré, annulé ou son forfait n’inclut pas ce type. Renouvelez-le ou changez de forfait. · Your subscription (${plan}, status: ${status}) does not allow creating campaigns: it is expired, cancelled or its plan does not include this type. Renew it or change plan.`;
}
