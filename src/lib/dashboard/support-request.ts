import { isUuid } from "@/lib/validation/common";

export const DASHBOARD_SUPPORT_PATH = "/dashboard/support";

const PREFILLED_REQUESTS: Record<string, string> = {
  "tiktok-business": "Bonjour, je veux brancher mon compte TikTok Business à TAKATAK. · Hello, I want to connect my TikTok Business account to TAKATAK.",
  "tiktok-ads": "Bonjour, je veux brancher mon compte TikTok Ads à TAKATAK. · Hello, I want to connect my TikTok Ads account to TAKATAK.",
  "google-business": "Bonjour, je veux brancher ma fiche Google Business Profile à TAKATAK. · Hello, I want to connect my Google Business Profile to TAKATAK.",
  website: "Bonjour, je veux ajouter un nouveau site Web à mon compte TAKATAK. · Hello, I want to add a new website to my TAKATAK account.",
  hosting: "Bonjour, je veux ajouter un hébergement à mon compte TAKATAK. · Hello, I want to add hosting to my TAKATAK account.",
  "hosting-plan": "Bonjour, je veux changer le forfait d’hébergement de mon site. · Hello, I want to change my website's hosting plan.",
  "hosting-settings": "Bonjour, je veux modifier les réglages de mon hébergement. · Hello, I want to change my hosting settings.",
  "hosting-backup": "Bonjour, je souhaite connaître les sauvegardes disponibles pour mon site. · Hello, I would like to see the available backups for my site.",
  "hosting-restore": "Bonjour, je souhaite préparer la restauration de mon site. · Hello, I would like to arrange a restoration of my site.",
  "hosting-staging": "Bonjour, je souhaite faire préparer un environnement de préproduction isolé pour mon site. · Hello, I would like the team to prepare an isolated staging environment for my site.",
  "website-settings": "Bonjour, je veux modifier les réglages de mon site Web. · Hello, I want to change my website settings.",
  "domain-settings": "Bonjour, je veux modifier les réglages d’un de mes domaines. · Hello, I want to change one of my domains' settings.",
  "website-connect": "Bonjour, je veux brancher mon site Web existant à TAKATAK (domaine, DNS et SSL). · Hello, I want to connect my existing website to TAKATAK (domain, DNS and SSL).",
  deploy: "Bonjour, je veux déployer une nouvelle version de mon site. · Hello, I want to deploy a new version of my website.",
  "hosting-upgrade": "Bonjour, je veux passer à un forfait d’hébergement supérieur. · Hello, I want to upgrade my hosting plan.",
  "site-favicon": "Bonjour, je veux changer l’icône (favicon) de mon site. · Hello, I want to change my website's favicon.",
  "hockey-membership": "Bonjour, je veux m’inscrire à l’abonnement hockey hebdomadaire. · Hello, I want to join the weekly hockey membership.",
  diagnostics: "Bonjour, je veux un diagnostic complet de mon hébergement (journaux, sauvegardes, performance). · Hello, I want a full hosting diagnostic (logs, backups, performance).",
  "add-service": "Bonjour, je veux ajouter un service à mon espace TAKATAK. Voici ce qu’il me faut : · Hello, I want to add a service to my TAKATAK workspace. Here is what I need:",
  "growth-plan": "Bonjour, je veux activer un forfait Growth pour mon entreprise. Voici mon besoin : · Hello, I want to activate a Growth plan for my business. Here is what I need:",
  "academy-access": "Bonjour, je veux activer mon accès à TAKATAK Academy pour mon compte. · Hello, I want to activate my TAKATAK Academy access for my account.",
  "voip-activation": "Bonjour, je veux activer le téléphone d’affaires (MIMT) pour mon entreprise. Voici mon besoin : · Hello, I want to activate business phone (MIMT) for my business. Here is what I need:",
  "client-billing-activation": "Bonjour, je veux activer la facturation de mes clients (Stripe Connect) dans mon espace TAKATAK. · Hello, I want to activate billing my customers (Stripe Connect) in my TAKATAK workspace.",
  "audiences-activation": "Bonjour, je veux activer le reciblage et le géociblage pour mes campagnes. Voici mon besoin : · Hello, I want to activate retargeting and geo-targeting for my campaigns. Here is what I need:",
};

/** Connector activation requests: `demande=connector-<key>` names the tool. */
const CONNECTOR_REQUESTS: Record<string, string> = {
  upmind: "Upmind",
  cloudflare: "Cloudflare",
  takatak_social: "TAKATAK Social",
  metricool: "Metricool",
  takatak_analytics: "TAKATAK Analytics",
  ga4: "Google Analytics 4",
  search_console: "Google Search Console",
  gtm: "Google Tag Manager",
  meta_pixel: "Meta Pixel + Conversions API",
  clarity: "Microsoft Clarity",
  takatak_ads: "TAKATAK ADS",
  google_ads: "Google Ads",
  meta_ads: "Meta Ads (Facebook & Instagram)",
  tiktok_ads: "TikTok Ads",
  microsoft_ads: "Microsoft Advertising",
  google_business_profile: "Google Business Profile",
  facebook_reviews: "Facebook Recommendations",
  yelp: "Yelp Fusion",
  trustpilot: "Trustpilot",
  takatak_review_funnel: "TAKATAK Review Funnel",
  qmaps: "QMAPS",
  brightlocal: "BrightLocal",
  whatsapp: "WhatsApp Business",
  messenger: "Facebook Messenger",
  twilio_sms: "Twilio SMS",
  web_chat: "TAKATAK Web Chat",
  takatak_site_audit: "TAKATAK Site Audit",
  pagespeed: "Google PageSpeed Insights",
  semrush: "Semrush",
  ahrefs: "Ahrefs",
  dataforseo: "DataForSEO",
  flexs: "FLEXS",
  stripe: "Stripe",
};

type QueryValue = string | string[] | undefined;

function singleQueryValue(value: QueryValue): string | undefined {
  if (Array.isArray(value)) return value.length === 1 ? value[0] : undefined;
  return value;
}

/** Only predefined requests and relevant hosting references survive sign-in. */
export function readDashboardSupportRequest(demande: QueryValue, hosting: QueryValue) {
  const kind = singleQueryValue(demande);
  if (!kind) return null;
  const connectorKey = kind.startsWith("connector-") ? kind.slice("connector-".length) : null;
  const connectorName = connectorKey && Object.hasOwn(CONNECTOR_REQUESTS, connectorKey) ? CONNECTOR_REQUESTS[connectorKey] : null;
  if (!connectorName && !Object.hasOwn(PREFILLED_REQUESTS, kind)) return null;

  const reference = singleQueryValue(hosting);
  const needsHosting = kind === "hosting-backup" || kind === "hosting-restore" || kind === "hosting-staging";
  const hostingId = needsHosting && reference && isUuid(reference) ? reference.toLowerCase() : null;
  const query = new URLSearchParams({ demande: kind });
  if (hostingId) query.set("hosting", hostingId);

  return {
    message: connectorName
      ? `Bonjour, je veux brancher ${connectorName} à mon compte TAKATAK. · Hello, I want to connect ${connectorName} to my TAKATAK account.`
      : PREFILLED_REQUESTS[kind],
    hostingId,
    returnPath: `${DASHBOARD_SUPPORT_PATH}?${query}`,
  };
}

export function readDashboardSupportRequestUrl(url: Pick<URL, "pathname" | "searchParams">) {
  if (url.pathname !== DASHBOARD_SUPPORT_PATH) return null;
  return readDashboardSupportRequest(url.searchParams.getAll("demande"), url.searchParams.getAll("hosting"));
}
