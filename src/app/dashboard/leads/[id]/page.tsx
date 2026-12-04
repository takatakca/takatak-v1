import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Paperclip } from "lucide-react";

import { LeadOrderBillingForm } from "@/components/billing/lead-order-billing-form";
import { LeadAttachmentUpload } from "@/components/leads/lead-attachment-upload";
import { readWebsiteLeadsConfig } from "@/lib/website-leads/config";
import { LeadActionsForm } from "@/components/leads/lead-actions-form";
import { EmptyState } from "@/components/saas/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getLeadOrderBilling, type LeadOrderBillingState } from "@/lib/billing/invoices/lead-order-service";
import { getLeadDetail } from "@/lib/leads/lead-detail";
import { leadPriorityPair, leadStatusPair, leadToneForStatus } from "@/lib/leads/status";
import { getServerAccessContext } from "@/lib/security/access-context";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { getPlatformAdminAccess } from "@/lib/security/platform-admin-access";
import { accountSay, getAccountLanguage } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Lead"), robots: { index: false, follow: false } };
}

const KIND_LABELS: Record<string, string> = {
  domain_request: "Demande de domaine · Domain request",
  hosting_request: "Demande d’hébergement · Hosting request",
  project_request: "Demande de projet · Project request",
  package_order: "Commande du catalogue · Marketplace order",
};

function when(date: Date, lang: "fr" | "en"): string {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-CA" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Toronto",
  }).format(date);
}

function money(cents: number, currency: string | null): string {
  return new Intl.NumberFormat("fr-CA", { style: "currency", currency: currency || "CAD" }).format(cents / 100);
}

const BILLING_STATUS_LABELS: Record<string, string> = {
  pending: "queued — review it in Admin › Billing",
  submitting: "sending",
  submitted: "draft created in Facturations",
  failed: "failed — retry from Admin › Billing",
  rejected: "rejected",
  needs_reconciliation: "needs reconciliation",
  cancelled: "cancelled",
};

const BLOCKER_COPY: Record<string, string> = {
  not_an_order: "This lead is not a takatak.ca package order.",
  not_won: "Mark the lead as Won to bill this order.",
  no_email: "Add the customer's email to bill this order.",
  no_name: "Add the customer's name or company to bill this order.",
};

function size(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const say = await accountSay();
  const lang = await getAccountLanguage();
  const { id } = await params;
  const { access } = await getServerAccessContext();
  const restriction = access.mode === "client_scoped" ? await loadBrandRestriction(access) : null;
  const lead = await getLeadDetail(id, access, restriction);
  if (lead === null) notFound();

  if (lead === "unavailable") {
    return (
      <EmptyState title={say("Prospect indisponible · Lead unavailable")} description={say("Connectez-vous à un espace qui a accès aux prospects, ou réessayez sous peu. · Sign in to a workspace with access to leads, or try again shortly.")} />
    );
  }

  const canEdit = access.mode === "client_scoped" && hasEffectivePermission(access, "edit_content");
  const config = readWebsiteLeadsConfig();
  const canUpload = canEdit && config.enabled && Boolean(config.uploads);
  // Billing a won order is a platform owner/admin action, like the billing queue.
  const platform = await getPlatformAdminAccess();
  let billing: LeadOrderBillingState | null = null;
  if (platform.mode === "authorized") {
    try {
      billing = await getLeadOrderBilling(lead.id);
    } catch {
      billing = null;
    }
  }

  const contact = [
    lead.email ? { label: say("Courriel · Email"), value: lead.email, href: `mailto:${lead.email}` } : null,
    lead.phone ? { label: say("Téléphone · Phone"), value: lead.phone, href: `tel:${lead.phone.replace(/[^+\d]/g, "")}` } : null,
    lead.company ? { label: say("Entreprise · Company"), value: lead.company, href: null } : null,
  ].filter((item): item is { label: string; value: string; href: string | null } => item !== null);

  return (
    <div className="space-y-5">
      <Link href="/dashboard/leads/inbox" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={14} /> {say("Boîte des prospects · Lead inbox")}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{lead.name ?? say("Prospect sans nom · Unnamed lead")}</h1>
          <p className="text-sm text-slate-500">
            {lead.website?.kind ? `${say(KIND_LABELS[lead.website.kind] ?? lead.website.kind)} · ` : ""}
            {lead.sourceName ?? say("Aucune source · No source")} · {when(lead.createdAt, lang)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={leadToneForStatus(lead.status)}>{say(leadStatusPair(lead.status))}</Badge>
          <Badge tone={leadToneForStatus(lead.priority)}>{say(leadPriorityPair(lead.priority))}</Badge>
          {lead.valueCents !== null ? <Badge tone="neutral">{money(lead.valueCents, lead.currency)}</Badge> : null}
          {lead.followUpOn ? <Badge tone="neutral">{say("Relancer le · Follow up")} {lead.followUpOn}</Badge> : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title={say("Demande · Request")} />
            <CardBody>
              {lead.message ? (
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{lead.message}</p>
              ) : (
                <p className="text-sm text-slate-500">{say("Aucun message. · No message.")}</p>
              )}
            </CardBody>
          </Card>

          {canEdit ? (
            <Card>
              <CardHeader title={say("Mise à jour · Update")} subtitle={say("Les changements sont notés dans l’historique ci-dessous. · Changes are recorded in the history below.")} />
              <CardBody>
                <LeadActionsForm
                  leadId={lead.id}
                  status={lead.status}
                  priority={lead.priority}
                  followUpOn={lead.followUpOn}
                />
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title={say("Historique · History")} />
            <CardBody>
              {lead.activities.length ? (
                <ol className="space-y-3">
                  {lead.activities.map((item) => (
                    <li key={item.id} className="border-l-2 border-slate-200 pl-3">
                      <p className="text-sm font-medium text-slate-800">{item.title}</p>
                      {item.note ? <p className="whitespace-pre-wrap break-words text-sm text-slate-600">{item.note}</p> : null}
                      <p className="text-xs text-slate-400">{when(item.createdAt, lang)}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-slate-500">{say("Aucune activité pour l’instant. · No activity yet.")}</p>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          {billing ? (
            <Card>
              <CardHeader title={say("Invoice")} subtitle={say("Facturations, through the billing queue.")} />
              <CardBody className="space-y-2 text-sm">
                {billing.request ? (
                  <>
                    <p>
                      {say("Invoice request")}{" "}<Badge tone="neutral">{BILLING_STATUS_LABELS[billing.request.status] ?? billing.request.status}</Badge>
                    </p>
                    <p className="text-xs text-slate-500">
                      {say("Estimate")}{" "}{money(Number(billing.request.estimatedTotalCents), "CAD")}{" "}{say("· due")}{" "}{billing.request.dueDate}
                    </p>
                    <Link href="/dashboard/admin/billing" className="text-xs font-medium text-emerald-700 hover:underline">
                      {say("Open Admin › Billing")}
                    </Link>
                  </>
                ) : billing.blockers.length ? (
                  <ul className="list-disc space-y-1 pl-4 text-slate-600">
                    {billing.blockers.map((blocker) => (
                      <li key={blocker}>{BLOCKER_COPY[blocker]}</li>
                    ))}
                  </ul>
                ) : (
                  <LeadOrderBillingForm leadId={lead.id} totalCents={billing.order.totalCents} />
                )}
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title={say("Coordonnées · Contact")} />
            <CardBody className="space-y-2 text-sm">
              {contact.length ? (
                contact.map((item) => (
                  <div key={item.label}>
                    <p className="text-xs text-slate-400">{item.label}</p>
                    {item.href ? (
                      <a href={item.href} className="break-all font-medium text-emerald-700 hover:underline">{item.value}</a>
                    ) : (
                      <p className="font-medium text-slate-800">{item.value}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-slate-500">{say("Aucune coordonnée. · No contact details.")}</p>
              )}
              {lead.website?.sourcePage ? (
                <p className="pt-1 text-xs text-slate-400">
                  {say("Envoyé depuis · Sent from")} {lead.website.sourcePage}
                  {lead.website.language ? ` · ${lead.website.language.toUpperCase()}` : ""}
                </p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={say(`Pièces jointes (${lead.attachments.length}) · Attachments (${lead.attachments.length})`)} />
            <CardBody className="space-y-2">
              {canUpload ? <LeadAttachmentUpload leadId={lead.id} /> : null}
              {lead.attachments.length ? (
                lead.attachments.map((file) =>
                  file.status === "quarantined" ? (
                    <a
                      key={file.id}
                      href={`/api/leads/attachments/${file.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2 text-slate-700">
                        <Paperclip size={13} className="shrink-0" />
                        <span className="truncate">{file.originalName}</span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-slate-400">
                        {size(file.sizeBytes)} <Download size={13} />
                      </span>
                    </a>
                  ) : (
                    <div
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs"
                    >
                      <span className="truncate text-rose-900">{file.originalName}</span>
                      <span className="shrink-0 text-rose-700">{say("Bloqué · Blocked")}</span>
                    </div>
                  ),
                )
              ) : (
                <p className="text-sm text-slate-500">{say("Aucun fichier. · No files.")}</p>
              )}
              {lead.attachments.length ? (
                <p className="text-[11px] text-slate-400">
                  {say("Ouvrez les fichiers avec prudence. Les liens expirent après une minute. · Open files with care. Links expire after one minute.")}
                </p>
              ) : null}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
