import { FacturationsPayButton } from "@/components/billing/facturations-pay-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getClientInvoices } from "@/lib/billing/client-invoices/client-invoice-service";
import {
  formatMinor,
  summarizeClientInvoices,
  type ClientInvoiceStatus,
} from "@/lib/billing/client-invoices/invoice-view";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay, getAccountLanguage } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<ClientInvoiceStatus, string> = {
  paid: "Payée · Paid",
  open: "À payer · Due",
  overdue: "En retard · Overdue",
  void: "Annulée · Void",
  uncollectible: "Irrécouvrable · Uncollectible",
  refunded: "Remboursée · Refunded",
};

const SOURCE_LABELS = {
  stripe: "Abonnement · Subscription",
  facturations: "Facture de services · Service invoice",
} as const;

const STATUS_TONES: Record<ClientInvoiceStatus, "success" | "warning" | "danger" | "muted"> = {
  paid: "success",
  open: "warning",
  overdue: "danger",
  void: "muted",
  uncollectible: "muted",
  refunded: "muted",
};

function day(value: string | null, locale: string): string {
  return value
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "America/Toronto" }).format(new Date(value))
    : "—";
}

const PAYMENT_NOTICES: Record<string, { tone: string; text: string }> = {
  success: {
    tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
    text: "Merci! Stripe a reçu votre paiement. La facture sera marquée payée dès sa confirmation, en général en moins d’une minute. · Thank you! Stripe received your payment. The invoice will be marked paid as soon as it is confirmed, usually within a minute.",
  },
  cancelled: {
    tone: "border-slate-200 bg-slate-50 text-slate-700",
    text: "Paiement annulé. Aucun montant n’a été prélevé. · Payment cancelled. No amount was charged.",
  },
};

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string | string[] }>;
}) {
  const [say, language] = await Promise.all([accountSay(), getAccountLanguage()]);
  const locale = language === "fr" ? "fr-CA" : "en-CA";
  const { payment } = await searchParams;
  const notice = typeof payment === "string" && Object.hasOwn(PAYMENT_NOTICES, payment) ? PAYMENT_NOTICES[payment] : undefined;
  const access = await requireWorkspacePermission("manage_settings", "/dashboard/invoices");
  const result = await getClientInvoices(access.activeClientId);
  const invoices = result.status === "ok" ? result.invoices : [];
  const summary = summarizeClientInvoices(invoices);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
          {say("GROUPE TAKATAK")}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">{say("Factures · Invoices")}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {say("Les factures que GROUPE TAKATAK vous a envoyées pour vos abonnements et services. Payez en ligne ou téléchargez le PDF. · The invoices GROUPE TAKATAK sent you for your subscriptions and services. Pay online or download the PDF.")}
        </p>
      </div>

      {notice ? (
        <p role="status" className={`rounded-lg border px-4 py-3 text-sm ${notice.tone}`}>
          {say(notice.text)}
        </p>
      ) : null}

      {result.status === "ok" ? (
        <section className="grid gap-3 sm:grid-cols-3" aria-label={say("Résumé · Summary")}>
          <Card>
            <CardBody>
              <p className="text-xs font-medium text-slate-500">{say("Solde à payer · Balance due")}</p>
              <p className="mt-2 text-xl font-bold text-slate-950">
                {formatMinor(summary.outstandingMinor, summary.currency, locale)}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <p className="text-xs font-medium text-slate-500">{say("Factures en retard · Overdue invoices")}</p>
              <p className={`mt-2 text-xl font-bold ${summary.overdueCount > 0 ? "text-rose-600" : "text-slate-950"}`}>
                {summary.overdueCount}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <p className="text-xs font-medium text-slate-500">{say("Dernier paiement · Last payment")}</p>
              <p className="mt-2 text-xl font-bold text-slate-950">{day(summary.lastPaidAt, locale)}</p>
            </CardBody>
          </Card>
        </section>
      ) : null}

      <Card>
        <CardHeader
          title={say("Historique des factures · Invoice history")}
          subtitle={
            result.status === "ok" && result.partial
              ? say("Une partie de l’historique n’a pas pu être chargée. Réessayez dans quelques minutes. · Part of the history could not be loaded. Try again in a few minutes.")
              : say("Les 24 dernières factures par compte de facturation. · The last 24 invoices per billing account.")
          }
        />
        <CardBody className="overflow-x-auto p-0">
          {result.status === "no_billing_account" ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              {say("Aucun compte de facturation n’est encore associé à cet espace. Vos factures apparaîtront ici dès votre premier abonnement payant. · No billing account is linked to this workspace yet. Your invoices will show here from your first paid subscription.")}
            </p>
          ) : result.status === "unavailable" ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              {say("Vos factures sont temporairement indisponibles. Réessayez dans quelques minutes. · Your invoices are temporarily unavailable. Try again in a few minutes.")}
            </p>
          ) : invoices.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">{say("Aucune facture pour le moment. · No invoice yet.")}</p>
          ) : (
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2">{say("Facture · Invoice")}</th>
                  <th className="px-5 py-2">{say("Date")}</th>
                  <th className="px-5 py-2">{say("Échéance · Due")}</th>
                  <th className="px-5 py-2 text-right">{say("Total")}</th>
                  <th className="px-5 py-2">{say("Statut · Status")}</th>
                  <th className="px-5 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="align-top">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{invoice.number ?? say("Facture · Invoice")}</div>
                      <div className="text-xs text-slate-400">{say(SOURCE_LABELS[invoice.source])}</div>
                      {invoice.description ? (
                        <div className="max-w-xs truncate text-xs text-slate-500">{invoice.description}</div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{day(invoice.issuedAt, locale)}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{day(invoice.dueAt, locale)}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-slate-900">
                      {formatMinor(invoice.totalMinor, invoice.currency, locale)}
                      {invoice.amountDueMinor > 0 && invoice.amountDueMinor !== invoice.totalMinor ? (
                        <div className="text-xs font-normal text-amber-700">
                          {say("Reste · Remaining")}{" "}{formatMinor(invoice.amountDueMinor, invoice.currency, locale)}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={STATUS_TONES[invoice.status]}>{say(STATUS_LABELS[invoice.status])}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      <div className="flex justify-end gap-3 text-sm">
                        {invoice.checkoutRequestId ? (
                          <FacturationsPayButton requestId={invoice.checkoutRequestId} />
                        ) : null}
                        {invoice.payUrl ? (
                          <a
                            href={invoice.payUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-indigo-600 hover:text-indigo-500"
                          >
                            {invoice.status === "paid" ? say("Voir · View") : say("Payer · Pay")}
                          </a>
                        ) : null}
                        {invoice.pdfUrl ? (
                          <a
                            href={invoice.pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-600 hover:text-slate-900"
                          >
                            PDF
                          </a>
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

      <p className="text-xs text-slate-500">
        {say("Paiements sécurisés par Stripe. Une facture de services passe à « Payée » seulement après la confirmation du paiement par Stripe. · Payments secured by Stripe. A service invoice turns “Paid” only after Stripe confirms the payment.")}
      </p>
    </div>
  );
}
