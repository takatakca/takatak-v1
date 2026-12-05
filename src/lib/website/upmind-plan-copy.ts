// Words of the hosting plan cards on /checkout. The cards come from the billing
// catalog (Upmind PlanCard widget), which has no French: its language packs are
// English, German and Spanish only, and each plan's feature list is written in
// a different language. The site therefore passes each plan's title and
// feature checklist in the visitor's language (official widget options), and
// translates the widget's own few words ("From", the price summary) for French
// visitors. Prices, links and the order itself stay the catalog's.

import { UPMIND_HOSTING_PLANS } from "./upmind-config";

type CardCopy = { title: string; features: string[] };

export type PlanCopy = {
  /** The catalog's short description these words were translated from. */
  source: string;
  fr: CardCopy;
  en: CardCopy;
};

const [PORTFOLIO, BRONZE, SILVER, GOLD] = UPMIND_HOSTING_PLANS;

/**
 * Same claims as each plan's catalog card, in French and in English, except
 * the catalog's first line (a pre-installed CMS): TAKATAK does not sell one,
 * so the site does not show it. `source` still mirrors the catalog text word
 * for word so the daily price check notices when the catalog changes.
 */
export const UPMIND_PLAN_COPY: Record<string, PlanCopy> = {
  [PORTFOLIO.id]: {
    source: "✔️ WORDPRESS PRÉ-INSTALLÉ\n✔️ 30 GB NVMe SSD\n✔️ 100 GB BANDE PASSANTE\n✔️ 1 FTP – 1 SQL",
    fr: {
      title: "Hébergement Portfolio",
      features: ["30 Go SSD NVMe", "100 Go de bande passante", "1 compte FTP · 1 base de données SQL"],
    },
    en: {
      title: "Portfolio Hosting",
      features: ["30 GB NVMe SSD", "100 GB bandwidth", "1 FTP account · 1 SQL database"],
    },
  },
  [BRONZE.id]: {
    source: "✔ WordPress Pre-Installed\n✔ 1 TB Bandwidth\n✔ TAKATAK Portfolio Hosting Included\n✔ 50GB NVMe SSD Storage\n✔ 1 vCPU Core",
    fr: {
      title: "Hébergement Bronze",
      features: ["1 To de bande passante", "Hébergement Portfolio TAKATAK inclus", "50 Go de stockage SSD NVMe", "1 cœur vCPU"],
    },
    en: {
      title: "Bronze Hosting",
      features: ["1 TB bandwidth", "TAKATAK Portfolio Hosting included", "50 GB NVMe SSD storage", "1 vCPU core"],
    },
  },
  [SILVER.id]: {
    source: "✔ WordPress pré-installé\n✔ Bande passante illimitée\n✔ 100GB NVMe SSD\n✔ 1 cœur vCPU • 3GB RAM garantie",
    fr: {
      title: "Hébergement Silver",
      features: ["Bande passante illimitée", "100 Go SSD NVMe", "1 cœur vCPU · 3 Go de RAM garantie"],
    },
    en: {
      title: "Silver Hosting",
      features: ["Unlimited bandwidth", "100 GB NVMe SSD", "1 vCPU core · 3 GB guaranteed RAM"],
    },
  },
  [GOLD.id]: {
    source: "✔ WordPress pré-installé\n✔ Bande passante illimitée\n✔ 3 vCPU Cores\n✔ Stockage NVMe SSD illimité\n✔ 5 Go RAM",
    fr: {
      title: "Hébergement Gold",
      features: ["Bande passante illimitée", "3 cœurs vCPU", "Stockage SSD NVMe illimité", "5 Go de RAM"],
    },
    en: {
      title: "Gold Hosting",
      features: ["Unlimited bandwidth", "3 vCPU cores", "Unlimited NVMe SSD storage", "5 GB RAM"],
    },
  },
};

export type PlanCardBind = {
  id: string;
  currencyCode: string;
  title?: string;
  showDescription?: boolean;
  features?: Array<{ label: string }>;
  ctaText?: string;
  priceSuffix?: string;
};

/**
 * The widget options for one plan card, in the visitor's language. The
 * features go in the widget's checklist: the catalog text was one paragraph
 * cut after four lines ("… 1…"), so visitors could not read every feature.
 */
export function planCardBind(planId: string, currencyCode: string, lang: "fr" | "en"): PlanCardBind {
  const bind: PlanCardBind = { id: planId, currencyCode };
  const copy = UPMIND_PLAN_COPY[planId]?.[lang];
  if (copy) {
    bind.title = copy.title;
    bind.showDescription = false;
    bind.features = copy.features.map((label) => ({ label }));
  }
  if (lang === "fr") {
    bind.ctaText = "Commencer";
    bind.priceSuffix = "/ mois";
  }
  return bind;
}

const FRENCH_WORDS: Record<string, string> = {
  From: "À partir de",
  Only: "Seulement",
  "Most popular": "Le plus populaire",
  "Get started": "Commencer",
  "/ month": "/ mois",
};

/** "1-month" → "1 mois", "2-year" → "2 ans" (the length of a term). */
function frenchTerm(term: string): string {
  return term
    .replace(/^(\d+)[- ]months?$/, (_, n: string) => `${n} mois`)
    .replace(/^(\d+)[- ]years?$/, (_, n: string) => `${n} an${n === "1" ? "" : "s"}`);
}

/** "month" → "mois", "year" → "année", "3 months" → "3 mois" (after "chaque"). */
function frenchEvery(term: string): string {
  if (term === "month") return "mois";
  if (term === "year") return "année";
  return frenchTerm(term);
}

function frenchPrice(price: string): string {
  return price.replace(/\/mo$/, "/mois").replace(/\/yr$/, "/an");
}

/**
 * French for one text of the plan card widget, or null when the text is not a
 * widget word (plan names, prices and features are left alone).
 */
export function frenchPlanCardText(text: string): string | null {
  const trimmed = text.trim();
  if (FRENCH_WORDS[trimmed]) return FRENCH_WORDS[trimmed];
  const was = /^Was (.+)$/.exec(trimmed);
  if (was) return `Prix régulier ${frenchPrice(was[1])}`;
  const every = /^For a (.+?) term\. Pay (.+?) today, then every (.+?) on renewal\.$/.exec(trimmed);
  if (every) {
    return `Pour une période de ${frenchTerm(every[1])}. Payez ${every[2]} aujourd’hui, puis chaque ${frenchEvery(every[3])} au renouvellement.`;
  }
  const then = /^For a (.+?) term\. Pay (.+?) today, then (.+?) on renewal\.$/.exec(trimmed);
  if (then) {
    return `Pour une période de ${frenchTerm(then[1])}. Payez ${then[2]} aujourd’hui, puis ${frenchPrice(then[3])} au renouvellement.`;
  }
  return null;
}
