// Centralized TAKATAK pricing (CAD). Single source of truth for all
// "starting at" pricing displayed across the site. Amounts are in whole
// CAD units (dollars).

export type Cadence = "one-time" | "monthly" | "yearly" | "per-lead" | "custom";

export interface PriceTier {
  key: string;
  name: string;
  amount: number;
  cadence: Cadence;
  suffix?: string; // e.g. "+ ad spend"
  description?: string;
  features?: readonly string[];
}

export const pricing = {
  domain: {
    // "From" price = the lowest yearly registration in the billing catalog where the
    // visitor pays (.ca, CA$35.82 since 2026-12-11). `npm run qa:upmind-prices` fails
    // when this or any price in `byTld` differs from the catalog.
    register: { key: "domain-register", name: "Domain registration", amount: 35.82, cadence: "yearly" as Cadence },
    transfer: { key: "domain-transfer", name: "Domain transfer", amount: 100, cadence: "one-time" as Cadence },
    // Yearly price per extension (CAD), owner decision 2026-12-11: registrar cost
    // is billed in USD, converted at 1 USD = 1.4408 CAD (2026-12-10), plus CA$5
    // margin. .ca: US$21.39 -> CA$30.82 + 5 = 35.82. .com: US$29.11 -> CA$41.94
    // + 5 = 46.94. .net: US$26.73 -> CA$38.51 + 5 = 43.51. .org: US$27.30 ->
    // CA$39.33 + 5 = 44.33. Review when the exchange rate moves.
    byTld: { ca: 35.82, com: 46.94, net: 43.51, org: 44.33 },
  },
  // Same prices and features as the TAKATAK billing catalog where hosting is
  // paid (monthly term, CAD). `npm run qa:upmind-prices` compares them daily.
  hosting: [
    { key: "portfolio", name: "Portfolio", amount: 18.99, cadence: "monthly", description: "Portfolios, online CVs and one-page sites.", features: ["1 website", "30 GB SSD", "100 GB bandwidth", "1 database · 1 FTP"] },
    { key: "bronze", name: "Bronze", amount: 24.95, cadence: "monthly", description: "Small business websites and blogs.", features: ["50 GB SSD", "About 1 TB bandwidth", "25 email accounts", "2 add-on domains"] },
    { key: "silver", name: "Silver", amount: 35.95, cadence: "monthly", description: "Growing businesses and several websites.", features: ["100 GB SSD", "1.9 TB bandwidth", "50 email accounts", "5 add-on domains"] },
    { key: "gold", name: "Gold", amount: 40, cadence: "monthly", description: "Businesses, agencies and online stores.", features: ["Up to 5 websites", "Unlimited SSD storage", "Unlimited bandwidth", "Unlimited email accounts"] },
  ] as const,
  // Website creation, sold in the billing catalog (category "Création de site web")
  // as a yearly recurring plan, or monthly (`monthly`: the catalog's 1-month
  // price). Custom sites are priced on request.
  websites: [
    { key: "portfolio", name: "Portfolio Website", amount: 499, cadence: "yearly", monthly: 41.58, description: "One page: a landing page or portfolio." },
    { key: "services", name: "Services Website", amount: 899, cadence: "yearly", monthly: 74.92, description: "5 pages for a service business." },
    { key: "ecommerce", name: "E-Commerce Website", amount: 1299, cadence: "yearly", monthly: 108.25, description: "5 pages with an online store included." },
    { key: "custom", name: "Custom Website", amount: 0, cadence: "custom", description: "Priced on request." },
  ] as const,
  apps: [
    { key: "prototype", name: "App Prototype", amount: 1999, cadence: "one-time" },
    { key: "mvp", name: "Business App MVP", amount: 7500, cadence: "one-time" },
    { key: "custom", name: "Custom Mobile App", amount: 15000, cadence: "custom", suffix: "+" },
  ] as const,
  branding: [
    { key: "logo", name: "Logo Design", amount: 149, cadence: "one-time" },
    { key: "kit", name: "Brand Kit", amount: 499, cadence: "one-time" },
    { key: "identity", name: "Full Brand Identity", amount: 1499, cadence: "one-time" },
  ] as const,
  marketing: [
    { key: "setup", name: "Campaign Setup", amount: 299, cadence: "one-time" },
    { key: "monthly", name: "Monthly Marketing", amount: 499, cadence: "monthly" },
    { key: "growth", name: "Advanced Growth", amount: 1500, cadence: "monthly", suffix: "+ ad spend" },
  ] as const,
  social: [
    { key: "starter", name: "Social Starter", amount: 149, cadence: "monthly" },
    { key: "business", name: "Social Business", amount: 399, cadence: "monthly" },
    { key: "pro", name: "Social Pro", amount: 799, cadence: "monthly" },
  ] as const,
  local: [
    { key: "setup", name: "Listing Setup", amount: 99, cadence: "one-time" },
    { key: "mgmt", name: "Local Visibility", amount: 199, cadence: "monthly" },
    { key: "multi", name: "Multi-location", amount: 499, cadence: "monthly" },
  ] as const,
  leads: [
    { key: "setup", name: "Lead System Setup", amount: 299, cadence: "one-time" },
    { key: "per-lead", name: "Qualified Leads", amount: 25, cadence: "per-lead" },
    { key: "managed", name: "Managed Lead Campaign", amount: 750, cadence: "monthly" },
  ] as const,
  voip: [
    { key: "starter", name: "Business Phone Starter", amount: 19.99, cadence: "monthly" },
    { key: "business", name: "VoIP Business", amount: 49.99, cadence: "monthly" },
    { key: "ai", name: "AI Call Routing", amount: 99, cadence: "monthly" },
  ] as const,
  ai: [
    { key: "workflow", name: "Workflow Automation", amount: 399, cadence: "one-time" },
    { key: "assistant", name: "Custom AI Assistant", amount: 999, cadence: "one-time" },
    { key: "ops", name: "Operations Automation", amount: 2500, cadence: "custom", suffix: "+" },
  ] as const,
  admin: [
    { key: "entry", name: "Data Entry", amount: 99, cadence: "one-time" },
    { key: "cleanup", name: "Spreadsheet Cleanup", amount: 149, cadence: "one-time" },
    { key: "workflow", name: "Admin Workflow", amount: 399, cadence: "one-time" },
  ] as const,
  design: [
    { key: "flyer", name: "Flyer Design", amount: 99, cadence: "one-time" },
    { key: "menu", name: "Restaurant Menu", amount: 199, cadence: "one-time" },
    { key: "campaign", name: "Print Campaign", amount: 499, cadence: "one-time" },
  ] as const,
} as const;

const cadFormatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 2,
});

export function formatCAD(amount: number): string {
  // Drop trailing .00 for whole-dollar amounts to keep pricing badges tight.
  const formatted = cadFormatter.format(amount);
  return formatted.replace(/\.00(?!\d)/, "");
}

export function cadenceLabel(cadence: Cadence): string {
  return cadenceLabelEn(cadence);
}

function cadenceLabelEn(cadence: Cadence): string {
  switch (cadence) {
    case "monthly": return "/month";
    case "yearly": return "/year";
    case "per-lead": return "/lead";
    case "custom": return "";
    case "one-time":
    default: return "";
  }
}

/** Translation keys for cadence suffixes, used with useLanguage().t(). */
export const cadenceKeys: Record<Cadence, string> = {
  monthly: "cadence.monthly",
  yearly: "cadence.yearly",
  "per-lead": "cadence.perLead",
  "one-time": "cadence.oneTime",
  custom: "cadence.custom",
};

export function startingAt(amount: number, cadence: Cadence = "one-time", suffix?: string): string {
  return `${formatCAD(amount)}${cadenceLabel(cadence)}${suffix ? ` ${suffix}` : ""}`;
}

// Homepage featured pricing rail — one representative price per category.
export interface FeaturedPrice {
  key: string;
  category: string;
  headline: string;
  from: number;
  cadence: Cadence;
  suffix?: string;
  cta: string;
  href: string;
}

export const featuredPrices: readonly FeaturedPrice[] = [
  { key: "domain",    category: "Domain Names",     headline: "Register a .ca, .com, .net or .org", from: pricing.domain.register.amount, cadence: "yearly",   cta: "Search domains",       href: "/domain" },
  { key: "hosting",   category: "Web Hosting",      headline: "Managed hosting with SSL & backups", from: pricing.hosting[0].amount,      cadence: "monthly",  cta: "View hosting plans",    href: "/hosting" },
  { key: "website",   category: "Website Creation", headline: "Websites that convert",              from: pricing.websites[0].amount,     cadence: pricing.websites[0].cadence, cta: "Start website intake",  href: "/services/websites" },
  { key: "app",       category: "Mobile Apps",      headline: "iOS & Android app builds",           from: pricing.apps[0].amount,         cadence: "one-time", cta: "Start app project",     href: "/services/mobile-apps" },
  { key: "marketing", category: "Marketing",        headline: "Paid campaigns & funnels",           from: pricing.marketing[0].amount,    cadence: "one-time", cta: "Start marketing",       href: "/services/marketing" },
  { key: "social",    category: "Social Automation",headline: "Content, planning & publishing",     from: pricing.social[0].amount,       cadence: "monthly",  cta: "Set up social",         href: "/services/social-media" },
  { key: "local",     category: "Local Visibility", headline: "Get found on Maps & directories",    from: pricing.local[0].amount,        cadence: "one-time", cta: "Improve local visibility", href: "/services/local-listings" },
  { key: "leads",     category: "Lead Generation",  headline: "Qualified leads on demand",          from: pricing.leads[1].amount,        cadence: "per-lead", cta: "Set up lead generation", href: "/services/lead-generation" },
  { key: "voip",      category: "Business VoIP",    headline: "Numbers, IVR & call flows",          from: pricing.voip[0].amount,         cadence: "monthly",  cta: "Set up VoIP",           href: "/services/voip" },
  { key: "ai",        category: "AI Business Tools",headline: "Automations & AI assistants",        from: pricing.ai[0].amount,           cadence: "one-time", cta: "Describe your workflow", href: "/services/ai-business-tools" },
  { key: "logo",      category: "Logo & Branding",  headline: "Brand identity & logo systems",      from: pricing.branding[0].amount,     cadence: "one-time", cta: "Start branding",         href: "/marketplace/search" },
  { key: "design",    category: "Menus & Flyers",   headline: "Flyers, menus & print design",       from: pricing.design[0].amount,       cadence: "one-time", cta: "Start design project",   href: "/marketplace/search" },
] as const;
// Starting price (CAD) per service key from src/lib/services.ts.
export const serviceStartingPrice: Record<string, { amount: number; cadence: Cadence; suffix?: string }> = {
  domains: { amount: pricing.domain.register.amount, cadence: "yearly" },
  hosting: { amount: pricing.hosting[0].amount, cadence: "monthly" },
  websites: { amount: pricing.websites[0].amount, cadence: pricing.websites[0].cadence },
  mobile_apps: { amount: pricing.apps[0].amount, cadence: "one-time" },
  online_marketing: { amount: pricing.marketing[0].amount, cadence: "one-time" },
  social_media: { amount: pricing.social[0].amount, cadence: "monthly" },
  local_listings: { amount: pricing.local[0].amount, cadence: "one-time" },
  lead_generation: { amount: pricing.leads[0].amount, cadence: "one-time" },
  voip_phone: { amount: pricing.voip[0].amount, cadence: "monthly" },
  ai_business_tools: { amount: pricing.ai[0].amount, cadence: "one-time" },
  freelancer_marketplace: { amount: pricing.admin[0].amount, cadence: "one-time" },
};

// Full pricing table used by /pricing.
export interface PricingGroup {
  key: string;
  title: string;
  blurb: string;
  href: string;
  tiers: readonly { key: string; name: string; amount: number; cadence: Cadence; suffix?: string; description?: string }[];
}

export const pricingGroups: readonly PricingGroup[] = [
  { key: "domains", title: "Domain Names", blurb: "Registration, transfer, DNS and renewals in CAD.", href: "/domain", tiers: [pricing.domain.register, pricing.domain.transfer] },
  { key: "hosting", title: "Web Hosting", blurb: "Managed hosting with SSL, backups and support.", href: "/hosting", tiers: pricing.hosting },
  { key: "websites", title: "Websites", blurb: "Designed, built and launched by our team.", href: "/services/websites", tiers: pricing.websites },
  { key: "apps", title: "Mobile Apps", blurb: "Prototype to production app delivery.", href: "/services/mobile-apps", tiers: pricing.apps },
  { key: "branding", title: "Logo & Branding", blurb: "Identity systems and brand assets.", href: "/marketplace", tiers: pricing.branding },
  { key: "marketing", title: "Marketing", blurb: "Campaign setup and ongoing growth.", href: "/services/marketing", tiers: pricing.marketing },
  { key: "social", title: "Social Media", blurb: "Content planning and publishing.", href: "/services/social-media", tiers: pricing.social },
  { key: "local", title: "Local Visibility", blurb: "Maps, directories and local search.", href: "/services/local-listings", tiers: pricing.local },
  { key: "leads", title: "Lead Generation", blurb: "Qualified leads and managed campaigns.", href: "/services/lead-generation", tiers: pricing.leads },
  { key: "voip", title: "Business VoIP", blurb: "Numbers, IVR and call routing.", href: "/services/voip", tiers: pricing.voip },
  { key: "ai", title: "Automation & AI Tools", blurb: "Workflow automation and assistants.", href: "/services/ai-business-tools", tiers: pricing.ai },
  { key: "admin", title: "Admin Support", blurb: "Data, spreadsheets and back-office tasks.", href: "/marketplace", tiers: pricing.admin },
  { key: "design", title: "Print & Design", blurb: "Flyers, menus and campaign collateral.", href: "/marketplace", tiers: pricing.design },
];
