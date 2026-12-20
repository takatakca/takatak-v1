"use client";

import { useWord } from "@/components/dashboard/use-word";
import Link from "next/link";

import { deleteAudienceAction, toggleSiteAction } from "@/app/dashboard/growth/analytics/actions";
import { CopySnippet } from "@/components/growth/copy-snippet";
import { GrowthKpi } from "@/components/growth/growth-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { AnalyticsSummary } from "@/lib/analytics/service";

import { verificationMetaTag, verificationTxtValue } from "@/lib/analytics/verification";

import { CreateAudienceForm, CreateSiteForm, LinkGoogleForm, VerifySiteForm } from "./analytics-forms";
import { DailyChart, TopList } from "./daily-chart";

export function AnalyticsPanel({
  data,
  canManage,
  origin,
  googleEmail = null,
}: {
  data: AnalyticsSummary;
  canManage: boolean;
  origin: string;
  googleEmail?: string | null;
}) {
  const w = useWord();
  const qs = (patch: Record<string, string | number | null>) => {
    const params = new URLSearchParams();
    const site = "site" in patch ? patch.site : data.selectedSiteId;
    const days = "days" in patch ? patch.days : data.days;
    if (site) params.set("site", String(site));
    if (days && days !== 30) params.set("days", String(days));
    const s = params.toString();
    return s ? `?${s}` : "?";
  };
  // Share of visits that converted at least once — never above 100%.
  const convRate = data.totals.visitors ? ((data.totals.convertingVisitors / data.totals.visitors) * 100).toFixed(1) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium text-slate-500">{w("Site · Website :")}</span>
        <Link href={qs({ site: null })} className={`rounded-full px-3 py-1 ${!data.selectedSiteId ? "bg-indigo-600 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
          {w("Tous · All")}
        </Link>
        {data.sites.map((s) => (
          <Link key={s.id} href={qs({ site: s.id })} className={`rounded-full px-3 py-1 ${data.selectedSiteId === s.id ? "bg-indigo-600 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
            {s.name}
          </Link>
        ))}
        <span className="ml-auto font-medium text-slate-500">{w("Période · Period :")}</span>
        {[7, 30, 90].map((d) => (
          <Link key={d} href={qs({ days: d })} className={`rounded-full px-3 py-1 ${data.days === d ? "bg-indigo-600 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
            {d} jours
          </Link>
        ))}
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <GrowthKpi label={w("Pages vues · Page views")} value={data.totals.pageviews.toLocaleString("fr-CA")} />
        <GrowthKpi label={w("Visites (uniques par jour) · Visits")} value={data.totals.visitors.toLocaleString("fr-CA")} hint={w("Sans témoins ; remis à zéro chaque jour · Cookie-free")} />
        <GrowthKpi label={w("Conversions")} value={data.totals.conversions.toLocaleString("fr-CA")} hint={w("Clics téléphone/courriel/WhatsApp et tentatives de formulaire; les résultats confirmés exigent un événement de succès · Phone/email/WhatsApp clicks and form-submit attempts; confirmed outcomes need a success event")} />
        <GrowthKpi label={w("Taux de conversion · Conversion rate")} value={convRate !== null ? `${convRate.replace(".", ",")} %` : "—"} hint={w("Visites avec au moins un événement suivi; pas un taux de ventes vérifiées sans événements de succès · Visits with at least one tracked event; not a verified-sales rate without success events")} />
      </section>

      <Card>
        <CardHeader title={w("Pages vues · Page views")} subtitle={`${data.days} derniers jours · Last ${data.days} days`} />
        <CardBody>
          <DailyChart data={data.daily.map((d) => ({ day: d.day, value: d.pageviews }))} label={w("Pages vues · Page views")} />
        </CardBody>
      </Card>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <TopList title={w("Pages les plus vues · Top pages")} rows={data.topPages} empty={w("Aucune page vue pour l’instant · No page views yet.")} />
        <TopList title={w("Sources de trafic · Traffic sources")} rows={data.topReferrers} empty={w("Aucun référent pour l’instant (accès direct seulement) · No referrers yet.")} />
        <TopList title={w("Conversions")} rows={data.conversions} empty={w("Aucune conversion pour l’instant · No conversions yet.")} />
        <TopList title={w("Campagnes (utm_campaign) · Campaigns")} rows={data.campaigns} empty={w("Ajoutez utm_campaign à vos liens d’annonces pour les voir ici · Tag ad links with utm_campaign.")} />
        <TopList title={w("Appareils · Devices")} rows={data.devices} empty="—" />
        <TopList title={w("Pays · Countries")} rows={data.countries} empty={w("Le pays s’affiche quand le site passe par un réseau qui l’indique (ex. : Cloudflare) · Shown when a CDN provides it.")} />
      </section>

      <Card>
        <CardHeader
          title={w("Publics de reciblage · Retargeting audiences")}
          subtitle={w("Des règles bâties sur vos propres visiteurs ; la portée compte les visites correspondantes (uniques par jour) sur la période · Built from your own visitors.")}
        />
        <CardBody className="space-y-3">
          {data.audiences.length === 0 ? <p className="text-sm text-slate-500">{w("Aucun public pour l’instant · No audiences yet.")}</p> : null}
          {data.audiences.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 text-xs">
              <p className="text-sm font-semibold text-slate-900">{a.name}</p>
              <span className="text-slate-500">{a.siteName}</span>
              <span className="text-slate-500">
                {[a.pathPrefixes.length ? `pages ${a.pathPrefixes.join(", ")}` : null, a.eventNames.length ? `événements ${a.eventNames.join(", ")}` : null]
                  .filter(Boolean)
                  .join(" ou ")}{" "}
                · {a.lookbackDays} jours
              </span>
              <Badge tone="accent">{a.reach.toLocaleString("fr-CA")}{" "}{w("personnes · reach")}</Badge>
              {canManage ? (
                <form action={deleteAudienceAction} className="ml-auto">
                  <input type="hidden" name="audienceId" value={a.id} />
                  <button className="text-slate-400 hover:text-rose-600">{w("Supprimer · Delete")}</button>
                </form>
              ) : null}
            </div>
          ))}
          {canManage && data.sites.length > 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-4">
              <CreateAudienceForm sites={data.sites.map((s) => ({ id: s.id, name: s.name }))} />
            </div>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title={w("Sites suivis · Tracked websites")}
          subtitle={w("Sans témoins ni stockage navigateur; GPC et DNT sont respectés. Décrivez cette collecte dans votre avis de confidentialité et validez sa base légale avant activation. · No cookies or browser storage; GPC and DNT are respected. Disclose this collection in your privacy notice and confirm its lawful basis before activation.")}
        />
        <CardBody className="space-y-4">
          {data.sites.map((s) => (
            <div key={s.id} className="space-y-2 rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                <span className="text-xs text-slate-500">{s.domain}</span>
                {s.brandName ? <span className="text-xs text-slate-400">· {s.brandName}</span> : null}
                <Badge tone={s.active ? "success" : "muted"}>{s.active ? w("En collecte · Collecting") : w("En pause · Paused")}</Badge>
                {canManage ? (
                  <form action={toggleSiteAction} className="ml-auto">
                    <input type="hidden" name="siteId" value={s.id} />
                    <input type="hidden" name="active" value={s.active ? "false" : "true"} />
                    <button className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700">{s.active ? w("Mettre en pause · Pause") : w("Reprendre · Resume")}</button>
                  </form>
                ) : null}
              </div>
              <CopySnippet code={`<script defer src="${origin}/takatak-analytics.js" data-site="${s.publicKey}"></script>`} />
              <CopySnippet
                code={`window.takatak.track("lead_created", { conversion: true });`}
                hint="Événement de conversion confirmé (après succès serveur) · Confirmed conversion event (after server success)"
              />
              <p className="text-[11px] text-slate-500">
                {w("Pour les réservations, utilisez booking_confirmed; pour les achats, purchase_completed. Déclenchez uniquement après la confirmation réelle du serveur. · For bookings, use booking_confirmed; for purchases, use purchase_completed. Fire only after the server confirms success.")}
              </p>
              {canManage ? (
                <details className="rounded-xl border border-slate-200 bg-white p-3">
                  <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                    {w("Connexions Google · Google connections")}{s.ga4PropertyId || s.searchConsoleProperty ? " ✓" : ""}
                  </summary>
                  <div className="mt-3 space-y-2">
                    <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[11px] font-semibold text-slate-700">{w(`1. Prouvez que ${s.domain} vous appartient · 1. Prove you own ${s.domain}`)}</p>
                        <Badge tone={s.domainVerifiedAt ? "success" : "warning"}>{s.domainVerifiedAt ? w("Vérifié · Verified") : w("Non vérifié · Not verified")}</Badge>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {w(`Ajoutez cet enregistrement TXT au DNS de ${s.domain}, ou la balise meta dans le <head> de sa page d’accueil, puis vérifiez. Les données Google ne s’affichent que pour les sites vérifiés. · Add this TXT record to the DNS of ${s.domain}, or the meta tag in the <head> of its homepage, then verify. Google data only shows for verified sites.`)}
                      </p>
                      <CopySnippet code={verificationTxtValue(s.verificationToken)} hint={`Option A — enregistrement DNS TXT sur ${s.domain}`} />
                      <CopySnippet code={verificationMetaTag(s.verificationToken)} hint={`Option B — dans le <head> de https://${s.domain}/`} />
                      <VerifySiteForm siteId={s.id} verified={Boolean(s.domainVerifiedAt)} />
                    </div>
                    <p className="text-[11px] font-semibold text-slate-700">{w("2. Branchez Google · Connect Google")}</p>
                    {googleEmail ? (
                      <p className="text-[11px] text-slate-500">
                        {w(`Dans GA4 (Lecteur) et Search Console (Utilisateur restreint), ajoutez ${googleEmail}, puis collez les identifiants ici. · In GA4 (Viewer) and Search Console (Restricted user), add ${googleEmail}, then paste the IDs here.`)}
                      </p>
                    ) : (
                      <p className="text-[11px] text-amber-700">
                        {w("La connexion Google s’ouvre dès que TAKATAK branche son compte Google ; écrivez au soutien pour l’activer · Google data turns on once TAKATAK connects its Google account; message support to turn it on.")}
                      </p>
                    )}
                    {s.domainVerifiedAt ? (
                      <LinkGoogleForm siteId={s.id} ga4PropertyId={s.ga4PropertyId} searchConsoleProperty={s.searchConsoleProperty} />
                    ) : (
                      <p className="text-[11px] text-slate-500">
                        {w(`Disponible dès que ${s.domain} est vérifié. La propriété GA4 doit avoir un flux Web sur ${s.domain}, et la propriété Search Console doit être sc-domain:${s.domain} ou https://${s.domain}/ · Available once ${s.domain} is verified. The GA4 property needs a web stream on ${s.domain}, and the Search Console property must be sc-domain:${s.domain} or https://${s.domain}/`)}
                      </p>
                    )}
                  </div>
                </details>
              ) : null}
            </div>
          ))}
          {canManage ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-4">
              <p className="mb-3 text-sm font-semibold text-slate-900">{w("Ajouter un site · Add a website")}</p>
              {data.brandRequired && data.brands.length === 0 ? (
                <p className="text-sm text-slate-600">{w("Aucune marque accessible dans cet espace. · No brands are accessible in this workspace.")}</p>
              ) : (
                <CreateSiteForm brands={data.brands} brandRequired={data.brandRequired} />
              )}
            </div>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}
