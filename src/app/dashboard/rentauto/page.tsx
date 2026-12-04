import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  CalendarDays,
  CarFront,
  CheckCircle2,
  CircleDollarSign,
  LifeBuoy,
  MailCheck,
  PhoneCall,
  ShieldCheck,
  TrendingUp,
  WalletCards,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getRentautoClientData } from "@/lib/rentauto/rentauto-client-data";
import { getServerAccessContext } from "@/lib/security/access-context";
import { hasEnabledServiceModule } from "@/lib/services/service-access";
import { accountSay, getAccountLanguage } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

type Lang = "fr" | "en";
const locale = (lang: Lang) => (lang === "fr" ? "fr-CA" : "en-CA");

function money(amountMinor: number, currency: string, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang), {
    style: "currency",
    currency: currency || "CAD",
  }).format(amountMinor / 100);
}

function when(value: string | null, lang: Lang): string {
  if (!value) return lang === "fr" ? "Pas encore synchronisé" : "Not synchronized yet";
  return new Intl.DateTimeFormat(locale(lang), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Toronto",
  }).format(new Date(value));
}

function dateRange(startAt: string, endAt: string, lang: Lang): string {
  const format = new Intl.DateTimeFormat(locale(lang), {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Toronto",
  });

  return `${format.format(new Date(startAt))} – ${format.format(
    new Date(endAt),
  )}`;
}

function tripTone(status: string): "success" | "warning" | "neutral" | "danger" {
  if (status === "active" || status === "confirmed") return "success";
  if (
    status === "pending_payment" ||
    status === "requested" ||
    status === "approved" ||
    status === "check_in_pending" ||
    status === "check_out_pending" ||
    status === "draft"
  ) {
    return "warning";
  }
  if (status === "cancelled" || status === "disputed") return "danger";
  return "neutral";
}

/** Rentauto statuses in French (trips, verifications, host applications). */
const STATUS_FR: Record<string, string> = {
  draft: "Brouillon",
  requested: "Demandée",
  pending: "En attente",
  pending_payment: "Paiement en attente",
  approved: "Approuvée",
  confirmed: "Confirmée",
  active: "En cours",
  check_in_pending: "Prise en charge à faire",
  check_out_pending: "Retour à faire",
  completed: "Terminée",
  cancelled: "Annulée",
  canceled: "Annulée",
  disputed: "Contestée",
  declined: "Refusée",
  rejected: "Refusée",
  expired: "Expirée",
  submitted: "Envoyée",
  under_review: "En révision",
  in_review: "En révision",
  verified: "Vérifiée",
  not_started: "Pas commencée",
  needs_info: "Information requise",
  suspended: "Suspendue",
};

function sentenceStatus(value: string | null, lang: Lang): string {
  if (!value) return lang === "fr" ? "Pas commencé" : "Not started";
  if (lang === "fr" && STATUS_FR[value]) return STATUS_FR[value];
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function RentautoDashboardPage() {
  const say = await accountSay();
  const lang = await getAccountLanguage();
  const { access } = await getServerAccessContext();
  const enabled = await hasEnabledServiceModule(access, "rentauto");

  if (!enabled) {
    redirect("/dashboard");
  }

  const data = await getRentautoClientData();

  const hostVisible =
    data.roles.includes("host") ||
    data.roles.includes("admin") ||
    Boolean(data.host.applicationStatus);

  const actionItems = [
    !data.emailVerified
      ? {
          label: say("Vérifiez votre courriel · Verify your email"),
          detail: say("Requis pour une identité TAKATAK entièrement vérifiée. · Required for a fully verified TAKATAK identity."),
          href: "https://rentauto.ca/profile",
        }
      : null,
    data.approvedAwaitingPaymentCount > 0
      ? {
          label: say(`${data.approvedAwaitingPaymentCount} réservation(s) approuvée(s) prête(s) pour le paiement · ${data.approvedAwaitingPaymentCount} approved booking${data.approvedAwaitingPaymentCount === 1 ? "" : "s"} ready for payment`),
          detail: say("L’hôte a approuvé votre demande. Payez pendant que le véhicule vous est réservé. · The host approved your request. Complete payment while the vehicle hold is active."),
          href: "https://rentauto.ca/trips",
        }
      : null,
    data.pendingRequestCount > 0
      ? {
          label: say(`${data.pendingRequestCount} demande(s) de réservation en attente de l’hôte · ${data.pendingRequestCount} booking request${data.pendingRequestCount === 1 ? "" : "s"} awaiting host`),
          detail: say("Aucun paiement n’est pris pendant que l’hôte étudie la demande. · No payment has been taken while the host reviews the request."),
          href: "https://rentauto.ca/trips",
        }
      : null,
    data.driverVerificationStatus !== "approved"
      ? {
          label:
            data.driverVerificationStatus === "pending"
              ? say("Vérification du conducteur en cours · Driver verification under review")
              : say("Faites vérifier votre permis de conduire · Verify your driver licence"),
          detail:
            data.driverVerificationStatus === "pending"
              ? say("Rentauto doit approuver votre permis avant que le paiement de la réservation se débloque. · Rentauto must approve your licence before booking payment unlocks.")
              : say("Un permis de conduire vérifié est requis pour réserver et payer un véhicule. · A verified driver licence is required to reserve and pay for vehicles."),
          href: "https://rentauto.ca/dashboard/documents?focus=driver",
        }
      : null,
    hostVisible && data.host.verificationStatus !== "approved"
      ? {
          label: say("Terminez la vérification d’identité de l’hôte · Finish host identity review"),
          detail: say("La vérification de l’hôte doit être approuvée avant de publier des véhicules. · Host verification must be approved before publishing vehicles."),
          href: "https://rentauto.ca/host/onboarding",
        }
      : null,
    hostVisible && !data.host.payoutsReady
      ? {
          label: say("Terminez la configuration des versements · Finish payout setup"),
          detail: say("Les paiements et les versements Stripe doivent être activés tous les deux. · Stripe charges and payouts must both be enabled."),
          href: "https://rentauto.ca/host/onboarding",
        }
      : null,
    data.host.pendingVehicleReviewCount > 0
      ? {
          label: say(`${data.host.pendingVehicleReviewCount} véhicule(s) en révision · ${data.host.pendingVehicleReviewCount} vehicle review${data.host.pendingVehicleReviewCount === 1 ? "" : "s"} pending`),
          detail: say("L’administration TAKATAK vérifie l’immatriculation et l’assurance. · TAKATAK administration is reviewing registration and insurance."),
          href: "https://rentauto.ca/host/cars",
        }
      : null,
    data.openSupportCount > 0
      ? {
          label: say(`${data.openSupportCount} demande(s) de soutien ouverte(s) · ${data.openSupportCount} open support request${data.openSupportCount === 1 ? "" : "s"}`),
          detail: say("Suivez les réponses et les demandes non résolues. · Track replies and unresolved requests."),
          href: "https://rentauto.ca/dashboard/support",
        }
      : null,
    data.unreadNotifications > 0
      ? {
          label: say(`${data.unreadNotifications} avis Rentauto non lu(s) · ${data.unreadNotifications} unread Rentauto notice${data.unreadNotifications === 1 ? "" : "s"}`),
          detail: say("Nouvelles des réservations, paiements, vérifications et trajets. · Booking, payment, verification and trip updates."),
          href: "https://rentauto.ca/dashboard/notifications",
        }
      : null,
  ].filter(
    (item): item is { label: string; detail: string; href: string } =>
      item !== null,
  );

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-5 p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white">
              <CarFront className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-orange-600">
                {say("Service TAKATAK branché · TAKATAK connected service")}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
                {say("Rentauto")}
              </h1>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                {say("Une seule identité TAKATAK pour votre compte Rentauto, vos trajets, votre accès d’hôte et vos sommaires de paiement. Les opérations de location restent séparées dans Rentauto. · One TAKATAK identity for your Rentauto account, trips, host access and payment summaries. Rental operations remain isolated inside Rentauto.")}
              </p>
            </div>
          </div>

          <Link
            href="https://rentauto.ca"
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {say("Ouvrir Rentauto · Open Rentauto")}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid border-t border-slate-100 sm:grid-cols-3">
          <div className="px-6 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {say("Trajets à venir · Upcoming trips")}
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">
              {data.upcomingTripCount}
            </p>
          </div>
          <div className="border-t border-slate-100 px-6 py-4 sm:border-l sm:border-t-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {say("Actif maintenant · Active now")}
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">
              {data.activeTripCount}
            </p>
          </div>
          <div className="border-t border-slate-100 px-6 py-4 sm:border-l sm:border-t-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {say("Avis Rentauto non lus · Unread Rentauto notices")}
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">
              {data.unreadNotifications}
            </p>
          </div>
        </div>
      </section>

      {data.nextTrip ? (
        <section className="rounded-2xl border border-slate-200 bg-slate-950 p-6 text-white shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {say("Prochain trajet Rentauto · Next Rentauto trip")}
                </p>
                <Badge tone={tripTone(data.nextTrip.status)}>
                  {sentenceStatus(data.nextTrip.status, lang)}
                </Badge>
              </div>
              <h2 className="mt-2 text-xl font-semibold">
                {data.nextTrip.vehicleName}
              </h2>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  {dateRange(data.nextTrip.startAt, data.nextTrip.endAt, lang)}
                </span>
                <span>{data.nextTrip.bookingReference}</span>
                {data.nextTrip.totalCents !== null ? (
                  <span>
                    {money(data.nextTrip.totalCents, data.nextTrip.currency, lang)}
                  </span>
                ) : null}
              </div>
            </div>

            <Link
              href={
                data.nextTrip.status === "approved"
                  ? `https://rentauto.ca/checkout/${data.nextTrip.id}`
                  : `https://rentauto.ca/trips/${data.nextTrip.id}`
              }
              className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg bg-white px-4 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
            >
              {data.nextTrip.status === "approved" ? say("Payer · Complete payment") : say("Voir le trajet · View trip")}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}

      <Card>
        <CardHeader
          title={say("Centre de commande Rentauto · Rentauto command center")}
          subtitle={say("État en direct venant du système TAKATAK partagé — pas un rapport en différé. · Live operational state from the shared TAKATAK backend — not a delayed reporting snapshot.")}
        />
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Trajets terminés · Completed trips")}</p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">{data.completedTripCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Total payé · Lifetime paid")}</p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">{money(data.lifetimePaidCents, "CAD", lang)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Ouvrir le soutien · Open support")}</p>
              <p className="mt-2 inline-flex items-center gap-2 text-2xl font-semibold text-slate-950">
                <LifeBuoy className="h-5 w-5 text-slate-400" aria-hidden="true" />
                {data.openSupportCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Incidents ouverts · Open incidents")}</p>
              <p className="mt-2 inline-flex items-center gap-2 text-2xl font-semibold text-slate-950">
                <AlertTriangle className="h-5 w-5 text-slate-400" aria-hidden="true" />
                {data.openIncidentCount}
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{say("Centre d’actions · Action center")}</p>
                <p className="text-xs text-slate-500">{say("Seuls les éléments qui demandent votre attention apparaissent ici. · Only items that need your attention appear here.")}</p>
              </div>
              {actionItems.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {say("Tout est en ordre · All clear")}
                </span>
              ) : null}
            </div>
            {actionItems.length ? (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {actionItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center justify-between gap-4 p-4 transition hover:bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{item.detail}</p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">{say("Aucune vérification, aucun versement, véhicule, demande de soutien ni avis n’attend. · No verification, payout, vehicle, support or notification action is waiting.")}</p>
            )}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={say("Liaison du compte · Account connection")} subtitle={say(data.sourceLabel)} />
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2">
                <BadgeCheck
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-slate-900">
                  {say("Identité principale · Master identity")}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                {data.linked ? say("Lié · Linked") : say("Pas encore lié · Not linked yet")}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2">
                <MailCheck
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-slate-900">
                  {say("Vérification du courriel · Email verification")}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                {data.emailVerified ? say("Vérifié · Verified") : say("Non vérifié · Not verified")}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-slate-900">
                  {say("Admissibilité des conducteurs · Driver eligibility")}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                {sentenceStatus(data.driverVerificationStatus, lang)}
              </p>
              {data.driverLicenseExpiresOn ? (
                <p className="mt-1 text-xs text-slate-400">
                  {say("Expiration du permis : · Licence expiry:")} {data.driverLicenseExpiresOn}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2">
                <PhoneCall
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-slate-900">
                  {say("Vérification du téléphone · Phone verification")}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                {data.phoneVerified ? say("Vérifié · Verified") : say("Non vérifié · Not verified")}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>
              {say("Statut du compte : · Account status:")} {data.accountStatus ? sentenceStatus(data.accountStatus, lang) : say("Pas synchronisé · Not synchronized")}
            </span>
            <span aria-hidden="true">•</span>
            <span>{say("Dernière synchro : · Last sync:")} {when(data.lastSynchronizedAt, lang)}</span>
          </div>
        </CardBody>
      </Card>

      {hostVisible ? (
        <Card>
          <CardHeader
            title={say("Activités d’hôte · Host operations")}
            subtitle={say("L’accès d’hôte Rentauto reste séparé de vos autres services TAKATAK. · Rentauto host access stays separate from your other TAKATAK services.")}
            action={
              data.roles.includes("host") || data.roles.includes("admin") ? (
                <Link
                  href="https://rentauto.ca/host"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950"
                >
                  {say("Ouvrir le tableau de bord de l’hôte · Open host dashboard")}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : undefined
            }
          />
          <CardBody>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {say("Demande · Application")}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {sentenceStatus(data.host.applicationStatus, lang)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {say("Vérification d’identité · Identity review")}
                </p>
                <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  {sentenceStatus(data.host.verificationStatus, lang)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {say("Flotte · Fleet")}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {say(`${data.host.activeVehicleCount} actif(s) sur ${data.host.vehicleCount} · ${data.host.activeVehicleCount} active / ${data.host.vehicleCount} total`)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {say(`${data.host.draftVehicleCount} brouillon(s), ${data.host.pendingVehicleReviewCount} en attente de révision · ${data.host.draftVehicleCount} draft, ${data.host.pendingVehicleReviewCount} awaiting review`)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {say("Stripe Connect")}
                </p>
                <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <WalletCards className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  {data.host.payoutsReady ? say("Compte prêt · Account ready") : say("Configuration requise · Setup required")}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {say("Règlement Rentauto : · Rentauto settlement:")}{" "}
                  {data.host.payoutReleaseEnabled
                    ? say("versement activé · release enabled")
                    : data.host.settlementPolicyConfigured
                      ? say("versement désactivé · release disabled")
                      : say("règle non configurée · policy not configured")}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Demandes de réservation · Booking requests")}</p>
                <p className="mt-1 text-lg font-semibold text-slate-950">{data.host.pendingRequestCount}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Approuvé / non payé · Approved / unpaid")}</p>
                <p className="mt-1 text-lg font-semibold text-slate-950">{data.host.approvedAwaitingPaymentCount}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Réservations à venir · Upcoming bookings")}</p>
                <p className="mt-1 text-lg font-semibold text-slate-950">{data.host.upcomingTripCount}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Locations en cours · Active rentals")}</p>
                <p className="mt-1 text-lg font-semibold text-slate-950">{data.host.activeTripCount}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Locations terminées · Completed rentals")}</p>
                <p className="mt-1 text-lg font-semibold text-slate-950">{data.host.completedTripCount}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Valeur brute des réservations · Gross booking value")}</p>
                <p className="mt-1 inline-flex items-center gap-2 text-lg font-semibold text-slate-950">
                  <TrendingUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {money(data.host.grossBookingValueCents, "CAD", lang)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Revenus admissibles · Eligible earnings")}</p>
                <p className="mt-1 text-lg font-semibold text-slate-950">
                  {money(data.host.eligibleEarningsCents, data.host.settlementCurrency, lang)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Retenu / bloqué · Held / blocked")}</p>
                <p className="mt-1 text-lg font-semibold text-slate-950">
                  {money(data.host.heldEarningsCents, data.host.settlementCurrency, lang)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{say("Net transféré · Net transferred")}</p>
                <p className="mt-1 text-lg font-semibold text-slate-950">
                  {money(data.host.transferredEarningsCents, data.host.settlementCurrency, lang)}
                </p>
              </div>
            </div>

            {data.host.reversalRequiredCount > 0 ? (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                {say(`${data.host.reversalRequiredCount} versement(s) demandent une révision d’annulation dans Rentauto. · ${data.host.reversalRequiredCount} payout${data.host.reversalRequiredCount === 1 ? "" : "s"} require a reversal review in Rentauto.`)}
              </div>
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title={say("Paiements Rentauto · Rentauto payment projection")}
          subtitle={say("Sommaires de réservation synchronisés depuis Rentauto. Les identifiants du processeur de paiement ne sont jamais affichés. · Customer-facing booking summaries synchronized from Rentauto. Processor IDs are never shown.")}
          action={
            data.unreadNotifications > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                {say(`${data.unreadNotifications} non lu(s) · ${data.unreadNotifications} unread`)}
              </span>
            ) : undefined
          }
        />
        <CardBody>
          {data.paymentSummaries.length ? (
            <div className="divide-y divide-slate-100">
              {data.paymentSummaries.map((payment) => (
                <div
                  key={payment.bookingNumber}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <CircleDollarSign
                        className="h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-medium text-slate-900">
                        {payment.bookingNumber}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {when(payment.transactionDate, lang)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge
                      tone={
                        payment.status === "PAID"
                          ? "success"
                          : payment.status === "FAILED"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {payment.status}
                    </Badge>
                    <span className="text-sm font-semibold text-slate-900">
                      {money(payment.amountMinor, payment.currency, lang)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {say("Aucun sommaire de paiement Rentauto n’est lié à ce compte TAKATAK pour l’instant. · No Rentauto payment summaries are linked to this TAKATAK account yet.")}
            </p>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
