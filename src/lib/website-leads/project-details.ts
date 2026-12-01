// Project details a buyer sends after paying for a website package.
// Pure helpers: whitelist and bound the text, and pick the buyer's paid Lead.

const REF_RE = /^[A-Z0-9]{8}$/;

export interface ProjectDetails {
  business: string;
  goals: string;
  links: string;
  phone: string;
}

export type CleanedDetails =
  | { ok: true; reference: string; details: ProjectDetails }
  | { ok: false; fieldErrors: Record<string, string> };

function field(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ").trim().slice(0, max);
}

export function cleanProjectDetails(input: unknown): CleanedDetails {
  const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const reference = field(raw.reference, 8).toUpperCase();
  const details: ProjectDetails = {
    business: field(raw.business, 200),
    goals: field(raw.goals, 2000),
    links: field(raw.links, 1000),
    phone: field(raw.phone, 40),
  };
  const fieldErrors: Record<string, string> = {};
  if (!REF_RE.test(reference)) fieldErrors.reference = "invalid";
  if (!details.business) fieldErrors.business = "required";
  if (!details.goals) fieldErrors.goals = "required";
  if (details.phone && !/^[+()0-9 .-]{7,40}$/.test(details.phone)) fieldErrors.phone = "invalid";
  return Object.keys(fieldErrors).length ? { ok: false, fieldErrors } : { ok: true, reference, details };
}

function refOf(id: string): string {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

/** The buyer's own Lead with this reference, only if its payment is confirmed. */
export function findPaidLeadByReference<T extends { id: string; metadata: unknown }>(
  leads: T[],
  reference: string,
): (T & { metadata: Record<string, unknown> }) | null {
  for (const lead of leads) {
    if (refOf(lead.id) !== reference) continue;
    const meta = lead.metadata && typeof lead.metadata === "object" ? (lead.metadata as Record<string, unknown>) : {};
    const payment = meta.payment && typeof meta.payment === "object" ? (meta.payment as Record<string, unknown>) : {};
    if (payment.status === "paid") return { ...lead, metadata: meta };
  }
  return null;
}
