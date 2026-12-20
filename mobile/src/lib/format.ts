// Locale-aware formatting and labels for the native TAKATAK app.
import type { Language } from "./i18n";
const localeFor = (language: Language) => language === "fr" ? "fr-CA" : "en-CA";

export const formatDate = (iso: string | null | undefined, language: Language = "fr") =>
  iso ? new Intl.DateTimeFormat(localeFor(language), { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso.length === 10 ? `${iso}T12:00:00` : iso)) : "";

export const formatShort = (iso: string | null | undefined, language: Language = "fr") =>
  iso ? new Intl.DateTimeFormat(localeFor(language), { day: "numeric", month: "short" }).format(new Date(iso.length === 10 ? `${iso}T12:00:00` : iso)) : "";

export const formatTime = (iso: string, language: Language = "fr") =>
  new Intl.DateTimeFormat(localeFor(language), { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export const formatDateTime = (iso: string, language: Language = "fr") => `${formatDate(iso, language)} · ${formatTime(iso, language)}`;

export function relative(iso: string, language: Language = "fr") {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return language === "fr" ? "à l’instant" : "just now";
  if (min < 60) return language === "fr" ? `il y a ${min} min` : `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return language === "fr" ? `il y a ${h} h` : `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 7) return language === "fr" ? `il y a ${d} j` : `${d} days ago`;
  return formatShort(iso, language);
}

export function bytes(n: number | undefined | null, language: Language = "fr") {
  if (!n && n !== 0) return "";
  const decimal = (value: number) => value.toFixed(1).replace(".", language === "fr" ? "," : ".");
  if (n < 1024) return language === "fr" ? `${n} o` : `${n} B`;
  if (n < 1024 ** 2) return language === "fr" ? `${(n / 1024).toFixed(0)} Ko` : `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return language === "fr" ? `${decimal(n / 1024 ** 2)} Mo` : `${decimal(n / 1024 ** 2)} MB`;
  return language === "fr" ? `${decimal(n / 1024 ** 3)} Go` : `${decimal(n / 1024 ** 3)} GB`;
}

export const money = (cents: number, language: Language = "fr") =>
  `${(cents / 100).toLocaleString(localeFor(language), { minimumFractionDigits: cents % 100 ? 2 : 0 })} ${language === "fr" ? "$" : "$"}`;

export function daysLabel(daysLeft: number, language: Language = "fr") {
  if (daysLeft < 0) return language === "fr" ? `En retard de ${-daysLeft} j` : `${-daysLeft} days overdue`;
  if (daysLeft === 0) return language === "fr" ? "Aujourd’hui" : "Today";
  if (daysLeft === 1) return language === "fr" ? "Demain" : "Tomorrow";
  return language === "fr" ? `Dans ${daysLeft} jours` : `In ${daysLeft} days`;
}

export const initials = (text: string) => text.split(/\s+/u).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("") || "T";

export function compact(n: number | null | undefined, language: Language = "fr") {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const locale = localeFor(language);
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toLocaleString(locale, { maximumFractionDigits: 1 })} M`;
  if (Math.abs(n) >= 10_000) return `${Math.round(n / 1000).toLocaleString(locale)} k`;
  return n.toLocaleString(locale, { maximumFractionDigits: 1 });
}

/** Change against the previous period, or null when there is nothing to compare. */
export function change(value: number | null, previous: number | null) {
  if (value === null || previous === null || previous === 0) return null;
  return Math.round(((value - previous) / Math.abs(previous)) * 100);
}

export const amount = (minor: number, currency = "CAD", language: Language = "fr") =>
  (minor / 100).toLocaleString(localeFor(language), { style: "currency", currency: currency.toUpperCase(), minimumFractionDigits: 2 });

const INVOICE_STATUS_I18N: Record<string, { fr: string; en: string; tone: "green" | "gold" | "red" | "muted" }> = {
  paid: { fr: "Payée", en: "Paid", tone: "green" },
  open: { fr: "À payer", en: "Due", tone: "gold" },
  overdue: { fr: "En retard", en: "Overdue", tone: "red" },
  void: { fr: "Annulée", en: "Voided", tone: "muted" },
  uncollectible: { fr: "Non recouvrable", en: "Uncollectible", tone: "muted" },
  refunded: { fr: "Remboursée", en: "Refunded", tone: "muted" },
};
export const INVOICE_STATUS = Object.fromEntries(Object.entries(INVOICE_STATUS_I18N).map(([key, item]) => [key, { label: item.fr, tone: item.tone }]));
export function invoiceStatus(value: string, language: Language = "fr") {
  const item = INVOICE_STATUS_I18N[value];
  return item ? { label: language === "fr" ? item.fr : item.en, tone: item.tone } : { label: value, tone: "muted" as const };
}

type Tone = "green" | "gold" | "red" | "muted" | "wine";
const LEAD_STATUS_I18N: Record<string, { fr: string; en: string; tone: Tone }> = {
  new_internal: { fr: "Nouveau", en: "New", tone: "wine" },
  follow_up_planned: { fr: "Suivi prévu", en: "Follow-up planned", tone: "gold" },
  contacted_internal: { fr: "Contacté", en: "Contacted", tone: "muted" },
  qualified_internal: { fr: "Qualifié", en: "Qualified", tone: "green" },
  proposal_planned: { fr: "Soumission", en: "Proposal", tone: "gold" },
  won_internal: { fr: "Gagné", en: "Won", tone: "green" },
  lost_internal: { fr: "Perdu", en: "Lost", tone: "muted" },
  archived: { fr: "Archivé", en: "Archived", tone: "muted" },
};
export const LEAD_STATUS = Object.fromEntries(Object.entries(LEAD_STATUS_I18N).map(([key, item]) => [key, { label: item.fr, tone: item.tone }]));
export function leadStatus(value: string, language: Language = "fr") {
  const item = LEAD_STATUS_I18N[value];
  return item ? { label: language === "fr" ? item.fr : item.en, tone: item.tone } : { label: value, tone: "muted" as const };
}

const PRIORITIES: Record<string, { fr: string; en: string }> = {
  low: { fr: "Basse", en: "Low" }, normal: { fr: "Normale", en: "Normal" },
  high: { fr: "Haute", en: "High" }, urgent: { fr: "Urgente", en: "Urgent" },
};
export const PRIORITY = Object.fromEntries(Object.entries(PRIORITIES).map(([key, item]) => [key, item.fr]));
export const priorityLabel = (value: string, language: Language = "fr") =>
  PRIORITIES[value] ? PRIORITIES[value]![language] : value;

const OK = ["active", "connected", "verified", "valid", "issued", "ok", "online", "running", "healthy"];
const BAD = ["error", "expired", "suspended", "failed", "offline", "down", "cancelled"];
const WARN = ["warning", "pending", "pending_connection", "planned", "provisioning", "expiring"];
const WORDS: Record<string, { fr: string; en: string }> = {
  active: { fr: "Actif", en: "Active" }, connected: { fr: "Relié", en: "Connected" }, verified: { fr: "Vérifié", en: "Verified" },
  valid: { fr: "Valide", en: "Valid" }, issued: { fr: "Émis", en: "Issued" }, ok: { fr: "OK", en: "OK" },
  online: { fr: "En ligne", en: "Online" }, running: { fr: "En marche", en: "Running" }, healthy: { fr: "En santé", en: "Healthy" },
  error: { fr: "Erreur", en: "Error" }, expired: { fr: "Expiré", en: "Expired" }, suspended: { fr: "Suspendu", en: "Suspended" },
  failed: { fr: "Échec", en: "Failed" }, offline: { fr: "Hors ligne", en: "Offline" }, down: { fr: "En panne", en: "Down" },
  cancelled: { fr: "Annulé", en: "Cancelled" }, warning: { fr: "À vérifier", en: "Needs review" }, pending: { fr: "En attente", en: "Pending" },
  pending_connection: { fr: "À relier", en: "Not connected" }, planned: { fr: "Prévu", en: "Planned" }, provisioning: { fr: "En préparation", en: "Provisioning" },
  expiring: { fr: "Expire bientôt", en: "Expiring soon" }, not_configured: { fr: "Non configuré", en: "Not configured" },
  not_connected: { fr: "Non relié", en: "Not connected" }, unknown: { fr: "Inconnu", en: "Unknown" },
};
export function statusOf(value: string | null | undefined, language: Language = "fr"): { label: string; tone: Tone } {
  const v = (value ?? "unknown").toLowerCase();
  const tone: Tone = OK.includes(v) ? "green" : BAD.includes(v) ? "red" : WARN.includes(v) ? "gold" : "muted";
  return { label: WORDS[v]?.[language] ?? v.replace(/_/gu, " "), tone };
}

export function daysUntil(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return null;
  return Math.ceil((new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).getTime() - now) / 86400000);
}

const ROLES: Record<string, { fr: string; en: string }> = {
  owner: { fr: "Propriétaire", en: "Owner" }, admin: { fr: "Administrateur", en: "Administrator" },
  manager: { fr: "Gestionnaire", en: "Manager" }, editor: { fr: "Rédacteur", en: "Editor" },
  staff: { fr: "Employé", en: "Staff" }, viewer: { fr: "Lecture seule", en: "View only" },
  member: { fr: "Membre", en: "Member" }, client: { fr: "Client", en: "Client" },
};
export const ROLE = Object.fromEntries(Object.entries(ROLES).map(([key, item]) => [key, item.fr]));
export const roleLabel = (value: string, language: Language = "fr") => ROLES[value]?.[language] ?? value;
