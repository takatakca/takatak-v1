import Link from "next/link";

import { ClientConnectButton } from "@/components/billing/client-connect-button";
import { ClientInvoiceActions } from "@/components/billing/client-invoice-actions";
import { ClientInvoiceForm } from "@/components/billing/client-invoice-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import {
  getClientConnectStatus,
  syncClientConnectAccount,
  type ClientConnectStatus,
} from "@/lib/billing/client-invoicing/connect-service";
import type { ClientConnectState } from "@/lib/billing/client-invoicing/connect-policy";
import {
  canActOnClientInvoice,
  filterClientIssuedInvoices,
  parseClientInvoiceFilter,
  summarizeClientIssuedInvoices,
  type ClientInvoiceFilter,
} from "@/lib/billing/client-invoicing/invoice-actions";
import { listClientIssuedInvoices } from "@/lib/billing/client-invoicing/invoice-service";
import { formatMinor, type ClientInvoiceStatus } from "@/lib/billing/client-invoices/invoice-view";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay, getAccountLanguage } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

const STATE_COPY: Record<ClientConnectState, { badge: string; tone: "success" | "warning" | "danger" | "muted"; text: string; action: string | null }> = {
  not_connected: {
    badge: "Non connecté · Not connected",
    tone: "muted",
    text: "Connectez votre propre compte Stripe. Vous pourrez ensuite facturer vos clients depuis TAKATAK et être payé directement dans votre compte bancaire. · Connect your own Stripe account. You can then bill your customers from TAKATAK and be paid directly into your bank account.",
    action: "Connecter mon compte Stripe · Connect my Stripe account",
  },
  onboarding: {
    badge: "Configuration à terminer · Setup to finish",
    tone: "warning",
    text: "Stripe a besoin de quelques informations sur votre entreprise avant d’accepter des paiements. · Stripe needs a few details about your business before accepting payments.",
    action: "Terminer la configuration · Finish setup",
  },
  restricted: {
    badge: "Informations demandées · Information requested",
    tone: "danger",
    text: "Stripe a reçu votre dossier mais demande encore des informations avant d’activer les paiements. · Stripe received your file but still needs information before activating payments.",
    action: "Compléter mon dossier Stripe · Complete my Stripe file",
  },
  active: {
    badge: "Actif · Active",
    tone: "success",
    text: "Votre compte Stripe est prêt. Les paiements de vos clients sont versés directement dans votre compte bancaire. · Your Stripe account is ready. Your customers’ payments go directly into your bank account.",
    action: null,
  },
};

// Partial on purpose: statuses added to the shared view later fall back to "muted".
const INVOICE_STATUS: Partial<Record<ClientInvoiceStatus, { label: string; tone: "success" | "warning" | "danger" | "muted" }>> = {
  paid: { label: "Payée · Paid", tone: "success" },
  open: { label: "Envoyée · Sent", tone: "warning" },
  overdue: { label: "En retard · Overdue", tone: "danger" },
  void: { label: "Annulée · Void", tone: "muted" },
  uncollectible: { label: "Irrécouvrable · Uncollectible", tone: "muted" },
};

const FILTERS: Array<{ key: ClientInvoiceFilter; label: string }> = [
  { key: "all", label: "Toutes · All" },
  { key: "unpaid", label: "À encaisser · To collect" },
  { key: "overdue", label: "En retard · Overdue" },
  { key: "paid", label: "Payées · Paid" },
];

function day(value: string | null, locale: string): string {
  return value
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "America/Toronto" }).format(new Date(value))
    : "—";
}

export default async function ClientBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ connect?: string | string[]; filtre?: string | string[] }>;
}) {
  const [say, language] = await Promise.all([accountSay(), getAccountLanguage()]);
  const locale = language === "fr" ? "fr-CA" : "en-CA";
  const access = await requireWorkspacePermission("manage_settings", "/dashboard/client-billing");
  const { connect, filtre } = await searchParams;
  const filter = parseClientInvoiceFilter(filtre);
  let status: ClientConnectStatus = await getClientConnectStatus(access.activeClientId);
  let syncFailed = false;

  // Back from Stripe onboarding: re-read the account flags server-side.
  if ((connect === "return" || connect === "refresh") && status.state !== "not_connected") {
    try {
      status = await syncClientConnectAccount(access.activeClientId);
    } catch {
      syncFailed = true;
    }
  }

  const copy = STATE_COPY[status.state];
  const issued = status.enabled && status.state === "active" ? await listClientIssuedInvoices(access.activeClientId) : null;
  const summary = issued?.status === "ok" ? summarizeClientIssuedInvoices(issued.invoices) : null;
  const shown = issued?.status === "ok" ? filterClientIssuedInvoices(issued.invoices, filter) : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">{say("GROUPE TAKATAK")}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">{say("Facturer mes clients · Bill my customers")}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {say("Envoyez des factures à vos propres clients et recevez leurs paiements directement. Les factures et les paiements restent dans votre compte Stripe : GROUPE TAKATAK ne détient jamais votre argent. · Send invoices to your own customers and receive their payments directly. Invoices and payments stay in your Stripe account: GROUPE TAKATAK never holds your money.")}
        </p>
      </div>

      {!status.enabled ? (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          <span>{say("Activez la facturation de vos clients pour votre espace : l’équipe branche votre Stripe Connect avec vous. · Activate billing your customers for your workspace: the team connects your Stripe Connect with you.")}</span>
          <Link
            href="/dashboard/support?demande=client-billing-activation"
            className="inline-flex min-h-10 items-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {say("Demander l’activation · Request activation")} →
          </Link>
        </div>
      ) : null}

      {syncFailed ? (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {say("Nous n’avons pas pu relire votre compte Stripe. Réessayez dans quelques minutes. · We could not read your Stripe account. Try again in a few minutes.")}
        </p>
      ) : null}

      <Card>
        <CardHeader title={say("Compte Stripe · Stripe account")} subtitle={say("Votre compte, vos clients, vos paiements. · Your account, your customers, your payments.")} />
        <CardBody className="space-y-4">
          <div className="flex items-center gap-3">
            <Badge tone={copy.tone}>{say(copy.badge)}</Badge>
            {status.flags?.country ? (
              <span className="text-xs text-slate-500">
                {status.flags.country}
                {status.flags.defaultCurrency ? ` · ${status.flags.defaultCurrency.toUpperCase()}` : ""}
                {status.flags.payoutsEnabled ? say(" · virements activés") : ""}
              </span>
            ) : null}
          </div>
          <p className="max-w-2xl text-sm leading-6 text-slate-600">{say(copy.text)}</p>
          {status.enabled && copy.action ? <ClientConnectButton label={say(copy.action)} /> : null}
          {status.state === "active" ? (
            <a
              href="https://dashboard.stripe.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm font-medium text-indigo-600 hover:text-indigo-500"
            >
              {say("Ouvrir mon tableau de bord Stripe · Open my Stripe dashboard")}
            </a>
          ) : null}
        </CardBody>
      </Card>

      {summary ? (
        <section aria-label={say("Résumé · Summary")} className="grid gap-4 sm:grid-cols-3">
          <SummaryTile
            label={say("À encaisser · To collect")}
            value={formatMinor(summary.outstandingMinor, summary.currency, locale)}
            detail={say(`${summary.outstandingCount} facture${summary.outstandingCount > 1 ? "s" : ""} ouverte${summary.outstandingCount > 1 ? "s" : ""} · ${summary.outstandingCount} open invoice${summary.outstandingCount > 1 ? "s" : ""}`)}
          />
          <SummaryTile
            label={say("En retard · Overdue")}
            value={formatMinor(summary.overdueMinor, summary.currency, locale)}
            detail={summary.overdueCount > 0
              ? say(`${summary.overdueCount} facture${summary.overdueCount > 1 ? "s" : ""} à relancer · ${summary.overdueCount} invoice${summary.overdueCount > 1 ? "s" : ""} to follow up`)
              : say("Aucune facture en retard · No overdue invoice")}
            tone={summary.overdueCount > 0 ? "danger" : "muted"}
          />
          <SummaryTile
            label={say("Payé (30 derniers jours) · Paid (last 30 days)")}
            value={formatMinor(summary.paidLast30DaysMinor, summary.currency, locale)}
            detail={say(`${summary.paidLast30DaysCount} paiement${summary.paidLast30DaysCount > 1 ? "s" : ""} · ${summary.paidLast30DaysCount} payment${summary.paidLast30DaysCount > 1 ? "s" : ""}`)}
          />
          {summary.otherCurrencyCount > 0 ? (
            <p className="text-xs text-slate-500 sm:col-span-3">
              {say(summary.otherCurrencyCount > 1
                ? `Montants en ${summary.currency}. ${summary.otherCurrencyCount} factures dans une autre devise ne sont pas comptées. · Amounts in ${summary.currency}. ${summary.otherCurrencyCount} invoices in another currency are not counted.`
                : `Montants en ${summary.currency}. ${summary.otherCurrencyCount} facture dans une autre devise n’est pas comptée. · Amounts in ${summary.currency}. ${summary.otherCurrencyCount} invoice in another currency is not counted.`)}
            </p>
          ) : null}
        </section>
      ) : null}

      {status.enabled && status.state === "active" ? (
        <>
          <Card>
            <CardHeader title={say("Nouvelle facture · New invoice")} subtitle={say("Envoyée par Stripe depuis votre compte, payable en ligne par votre client. · Sent by Stripe from your account, payable online by your customer.")} />
            <CardBody>
              <ClientInvoiceForm />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={say("Factures envoyées · Invoices sent")} subtitle={say("Les 100 dernières factures de votre compte Stripe. · The last 100 invoices of your Stripe account.")} />
            <CardBody className="overflow-x-auto p-0">
              {issued?.status === "ok" && issued.invoices.length > 0 ? (
                <nav aria-label={say("Filtrer les factures · Filter invoices")} className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3">
                  {FILTERS.map((item) => (
                    <Link
                      key={item.key}
                      href={item.key === "all" ? "/dashboard/client-billing" : `/dashboard/client-billing?filtre=${item.key}`}
                      aria-current={filter === item.key ? "page" : undefined}
                      className={`rounded-full px-3 py-1 text-xs font-medium ${filter === item.key ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
                    >
                      {say(item.label)}
                    </Link>
                  ))}
                </nav>
              ) : null}
              {issued?.status === "unavailable" ? (
                <p className="px-5 py-6 text-sm text-slate-500">{say("Vos factures sont temporairement indisponibles. · Your invoices are temporarily unavailable.")}</p>
              ) : issued?.status !== "ok" || issued.invoices.length === 0 ? (
                <p className="px-5 py-6 text-sm text-slate-500">{say("Aucune facture envoyée pour le moment. · No invoice sent yet.")}</p>
              ) : shown.length === 0 ? (
                <p className="px-5 py-6 text-sm text-slate-500">{say("Aucune facture dans cette catégorie. · No invoice in this category.")}</p>
              ) : (
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-2">{say("Facture · Invoice")}</th>
                      <th className="px-5 py-2">{say("Date")}</th>
                      <th className="px-5 py-2">{say("Échéance · Due")}</th>
                      <th className="px-5 py-2 text-right">{say("Total")}</th>
                      <th className="px-5 py-2 text-right">{say("Reste dû · Balance due")}</th>
                      <th className="px-5 py-2">{say("Statut · Status")}</th>
                      <th className="px-5 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shown.map((invoice) => (
                      <tr key={invoice.id}>
                        <td className="px-5 py-3 font-medium text-slate-900">{invoice.number ?? say("Facture · Invoice")}</td>
                        <td className="whitespace-nowrap px-5 py-3 text-slate-600">{day(invoice.issuedAt, locale)}</td>
                        <td className="whitespace-nowrap px-5 py-3 text-slate-600">{day(invoice.dueAt, locale)}</td>
                        <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-slate-900">
                          {formatMinor(invoice.totalMinor, invoice.currency, locale)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right text-slate-600">
                          {canActOnClientInvoice(invoice.status) ? formatMinor(invoice.amountDueMinor, invoice.currency, locale) : "—"}
                        </td>
                        <td className="px-5 py-3">
                          <Badge tone={INVOICE_STATUS[invoice.status]?.tone ?? "muted"}>
                            {say(INVOICE_STATUS[invoice.status]?.label ?? invoice.status)}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right">
                          <div className="flex items-start justify-end gap-3">
                            {canActOnClientInvoice(invoice.status) ? (
                              <ClientInvoiceActions invoiceId={invoice.id} remindable={invoice.remindable} />
                            ) : null}
                            {invoice.payUrl ? (
                              <a href={invoice.payUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-600 hover:text-indigo-500">{say("Voir · View")}</a>
                            ) : null}
                            {invoice.pdfUrl ? (
                              <a href={invoice.pdfUrl} target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-slate-900">PDF</a>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardBody>
          </Card>
        </>
      ) : null}

      <p className="text-xs text-slate-500">
        {say("La configuration se fait sur la page sécurisée de Stripe. Stripe vérifie l’identité de votre entreprise et prélève ses frais directement sur votre compte. · Setup happens on Stripe’s secure page. Stripe verifies your business identity and takes its fees directly from your account.")}
      </p>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  detail,
  tone = "muted",
}: {
  label: string;
  value: string;
  detail: string;
  tone?: "danger" | "muted";
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${tone === "danger" ? "text-rose-600" : "text-slate-950"}`}>{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  );
}
