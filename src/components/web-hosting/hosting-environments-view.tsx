"use client";

import { useWord } from "@/components/dashboard/use-word";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import {
  displayHostingStatus,
  usageNumber,
  usagePair,
  usageString,
} from "@/lib/web-hosting/display";
import type { HostingServiceSummary, SslCertificateSummary } from "@/lib/web-hosting/types";
import { pricing } from "@/lib/website/pricing";
import { SSL_STATUS_LABELS } from "@/lib/web-hosting/status";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

const HOSTING_ACTIONS = [
  { label: "Sauvegardes · Backups", href: "/dashboard/web-hosting/backups" },
  { label: "Certificats SSL · SSL certificates", href: "/dashboard/web-hosting/ssl" },
  { label: "Zone DNS · DNS zone", href: "/dashboard/web-hosting/dns" },
  { label: "Surveillance · Monitoring", href: "/dashboard/web-hosting/monitoring" },
  { label: "Vérification de sécurité · Security check", href: "/dashboard/web-hosting/security" },
  { label: "Diagnostic par l’équipe · Team diagnostic", href: "/dashboard/support?demande=diagnostics" },
];

function catalogName(planName: string): string {
  const lower = planName.toLowerCase();
  return (
    pricing.hosting.find((plan) => lower.includes(plan.key) || lower.includes(plan.name.toLowerCase()))
      ?.name ?? planName
  );
}

const UNKNOWN_SERVER_HEALTH = { key: "unknown", label: "Non mesurée · Not measured", className: "bg-slate-100 text-slate-500" };
const SERVER_HEALTH = [
  { key: "healthy", label: "Healthy", className: "bg-emerald-50 text-emerald-700" },
  { key: "warning", label: "Attention", className: "bg-amber-50 text-amber-700" },
  { key: "error", label: "Alerte · Alert", className: "bg-rose-50 text-rose-700" },
  { key: "pending", label: "Relevé en attente · Reading pending", className: "bg-slate-100 text-slate-500" },
  UNKNOWN_SERVER_HEALTH,
] as const;

function serverHealth(service: HostingServiceSummary) {
  return SERVER_HEALTH.find(({ key }) => key === service.serverStatus) ?? UNKNOWN_SERVER_HEALTH;
}

function MiniBar({ value }: { value: number | null }) {
  const tone =
    value == null ? "bg-slate-200" : value >= 75 ? "bg-amber-500" : value >= 50 ? "bg-amber-400" : "bg-emerald-500";
  return (
    <div className="flex min-w-[72px] items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${value == null ? 0 : Math.min(value, 100)}%` }} />
      </div>
      <span className={`text-xs font-medium ${value != null && value >= 75 ? "text-amber-600" : "text-slate-600"}`}>
        {value == null ? "—" : `${value}%`}
      </span>
    </div>
  );
}

export function HostingEnvironmentsView({
  services,
  certificates,
  sourceLabel,
}: {
  services: HostingServiceSummary[];
  certificates: SslCertificateSummary[];
  sourceLabel: string;
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const [search, setSearch] = useState("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [healthFilter, setHealthFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(services[0]?.id ?? null);
  const [assistantOpen, setAssistantOpen] = useState(true);

  const plans = useMemo(
    () => Array.from(new Set(services.map((service) => catalogName(service.planName)))),
    [services],
  );
  const stages = useMemo(() => Array.from(new Set(services.map((service) => service.status))), [services]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return services.filter((service) => {
      const health = serverHealth(service);
      const plan = catalogName(service.planName);
      const matchesQuery =
        !query ||
        (service.primaryDomain ?? "").toLowerCase().includes(query) ||
        service.planName.toLowerCase().includes(query) ||
        (service.brandName ?? "").toLowerCase().includes(query);
      const matchesService = serviceFilter === "all" || service.status === serviceFilter;
      const matchesSource = sourceFilter === "all" || service.fromUpmind === (sourceFilter === "takatak");
      const matchesHealth = healthFilter === "all" || health.key === healthFilter;
      const matchesPlan = planFilter === "all" || plan === planFilter;
      return matchesQuery && matchesService && matchesSource && matchesHealth && matchesPlan;
    });
  }, [services, search, serviceFilter, sourceFilter, healthFilter, planFilter]);

  const selected = filtered.find((service) => service.id === selectedId) ?? filtered[0] ?? null;
  const selectedStatus = selected ? serverHealth(selected) : null;
  const selectedSsl = selected
    ? certificates.find((certificate) => certificate.domainName === selected.primaryDomain)
    : null;
  const alerts = services.filter(
    (service) => service.serverStatus === "warning" || service.serverStatus === "error",
  );
  const hosted = services.filter((service) => service.primaryDomain).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-400">{w("Web & Domain > Hosting Overview")}</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{fr ? "Vue d’ensemble de l’hébergement" : "Hosting Overview"}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {fr ? "Surveillez sites, environnements, ressources, déploiements, sauvegardes et santé de l’infrastructure depuis un seul espace client sécurisé." : "Monitor websites, environments, resources, deployments, backups and infrastructure health from one client-safe workspace."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/web-hosting/security" className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:border-blue-300">
            {w("Vérifier la santé · Run health check")}
          </Link>
          <Link href="/hosting" className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700">
            {w("Ajouter un hébergement · Add hosting")}
          </Link>
          <details className="relative">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:border-blue-300 [&::-webkit-details-marker]:hidden">
              {w("Actions")}{" "}<ChevronDown className="h-4 w-4" />
            </summary>
            <div className="absolute right-0 z-20 mt-1 w-64 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
              {HOSTING_ACTIONS.map((action) => (
                <Link key={action.href} href={action.href} className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  {w(action.label)}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-6">
        <Metric label={w("Hébergements avec domaine · Hosting services with a domain")} value={String(hosted)} hint={w("Domaine principal enregistré · Primary domain recorded")} />
        <Metric label={w("Uptime")} value="—" hint={w("Observed availability is not connected")} />
        <Metric
          label={w("Resource Alerts")}
          value={String(alerts.length)}
          hint={alerts.length ? `${alerts.length} tracked warning/error` : w("No telemetry alerts")}
          tone={alerts.length ? "warn" : undefined}
        />
        <Metric label={w("Backup Coverage")} value="—" hint={w("Backups are not connected")} />
        <Metric
          label={w("Serveurs en erreur · Servers reporting errors")}
          value={String(services.filter((service) => service.serverStatus === "error").length)}
          hint={w("From server status only")}
        />
        <Metric label={w("Deployments")} value="—" hint={w("Deploy history is not connected")} />
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label={w("Rechercher un hébergement · Find a hosting service")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={w("Search website or environment...")}
          className="h-9 min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm"
        />
        <select
          aria-label={w("État du service · Service status")}
          value={serviceFilter}
          onChange={(event) => setServiceFilter(event.target.value)}
          className="h-9 rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="all">{w("Tous les états de service · All service statuses")}</option>
          {stages.map((stage) => (
            <option key={stage} value={stage}>{w(displayHostingStatus(stage).label)}</option>
          ))}
        </select>
        <select
          aria-label={w("Origine de la fiche · Record source")}
          value={sourceFilter}
          onChange={(event) => setSourceFilter(event.target.value)}
          className="h-9 rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="all">{w("Toutes les sources · All sources")}</option>
          <option value="takatak">TAKATAK</option>
          <option value="other">{w("Autres fiches · Other records")}</option>
        </select>
        <select
          aria-label={w("Santé du serveur · Server health")}
          value={healthFilter}
          onChange={(event) => setHealthFilter(event.target.value)}
          className="h-9 rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="all">{w("Tous les relevés de santé · All health readings")}</option>
          {SERVER_HEALTH.map(({ key, label }) => (
            <option key={key} value={key}>{w(label)}</option>
          ))}
        </select>
        <select
          aria-label={w("Forfait d’hébergement · Hosting plan")}
          value={planFilter}
          onChange={(event) => setPlanFilter(event.target.value)}
          className="h-9 rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="all">{fr ? "Tous les forfaits" : "All plans"}</option>
          {plans.map((plan) => (
            <option key={plan} value={plan}>{plan}</option>
          ))}
        </select>
        <div className="ml-auto flex flex-wrap gap-1">
          {["Deployments", "Backups", "Incidents", "Usage Report", "Export"].map((label) => (
            <span key={label} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500">
              {w(label)}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <article className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <div className="px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-900">{fr ? "Environnements d’hébergement" : "Hosting Environments"}</h3>
            <p className="text-xs text-slate-400">{w("État des services et derniers relevés des serveurs. · Service status and the latest server readings.")}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-y border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-2">{fr ? "Site Web" : "Website"}</th>
                  <th className="px-3 py-2">{w("État du service · Service status")}</th>
                  <th className="px-3 py-2">{fr ? "Forfait" : "Plan"}</th>
                  <th className="px-3 py-2">{fr ? "Disponibilité" : "Uptime"}</th>
                  <th className="px-3 py-2">CPU</th>
                  <th className="px-3 py-2">{w("Mem")}</th>
                  <th className="px-3 py-2">{fr ? "Stockage" : "Storage"}</th>
                  <th className="px-3 py-2">{fr ? "Déployer" : "Deploy"}</th>
                  <th className="px-3 py-2">{fr ? "Sauvegarde" : "Backup"}</th>
                  <th className="px-3 py-2">{w("Santé du serveur · Server health")}</th>
                  <th className="px-3 py-2">{w("Action")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((service) => {
                  const status = serverHealth(service);
                  const cpu = usageNumber(service.usageSummary, ["cpu"]);
                  const mem = usageNumber(service.usageSummary, ["memory"]);
                  const storage = usagePair(
                    service.usageSummary,
                    ["diskUsed", "storageUsed", "storage"],
                    ["diskTotal", "storageTotal"],
                  )?.percent ?? usageNumber(service.usageSummary, ["disk", "storage"]);
                  const active = service.id === selected?.id;
                  return (
                    <tr
                      key={service.id}
                      onClick={() => setSelectedId(service.id)}
                      className={`cursor-pointer border-b border-slate-100 ${active ? "bg-violet-50/70" : "hover:bg-slate-50"}`}
                    >
                      <td className="px-5 py-3 font-medium text-slate-800">
                        {service.primaryDomain ?? service.brandName ?? service.planName}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {w(displayHostingStatus(service.status).label)}
                      </td>
                      <td className="px-3 py-3 text-slate-600">{catalogName(service.planName)}</td>
                      <td className="px-3 py-3 text-slate-400">—</td>
                      <td className="px-3 py-3"><MiniBar value={cpu} /></td>
                      <td className="px-3 py-3"><MiniBar value={mem} /></td>
                      <td className="px-3 py-3"><MiniBar value={storage} /></td>
                      <td className="px-3 py-3 text-slate-400">—</td>
                      <td className="px-3 py-3 text-slate-400">—</td>
                      <td className="px-3 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${status.className}`}>
                          {w(status.label)}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          href={`/dashboard/web-hosting/environments?env=${service.id}`}
                          onClick={(event) => event.stopPropagation()}
                          className="text-sm font-medium text-blue-600"
                        >
                          {status.key === "error" || status.key === "warning" ? w("Review") : w("Manage")}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-5 py-8 text-sm text-slate-400">
                      {services.length
                        ? w("Aucun hébergement ne correspond aux filtres. · No hosting services match these filters.")
                        : w("Aucun hébergement enregistré. · No hosting services recorded.")}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </article>

        <article className="h-fit rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-slate-400">{fr ? "Environnement choisi" : "Selected Environment"}</p>
              <p className="text-sm font-semibold text-slate-900">
                {selected ? `${selected.primaryDomain ?? selected.planName} — Production` : w("None")}
              </p>
            </div>
            {selectedStatus ? (
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${selectedStatus.className}`}>
                {w(selectedStatus.label)}
              </span>
            ) : null}
          </div>
          {selected ? (
            <>
              <dl className="mt-4 space-y-2 text-sm">
                <Row label={w("Provider")} value="TakaTak Managed" />
                <Row
                  label={w("Region")}
                  value={usageString(selected.usageSummary, ["dataCenter", "region", "location"]) ?? "—"}
                />
                <Row label={w("Runtime")} value="—" />
                <Row label={w("Database")} value="—" />
                <Row label={w("CDN / Cache")} value="—" />
                <Row
                  label="SSL"
                  value={
                    selectedSsl
                      ? w(SSL_STATUS_LABELS[selectedSsl.status] ?? selectedSsl.status)
                      : "—"
                  }
                />
                <Row label={w("Last deploy")} value="—" />
                <Row label={w("Last backup")} value="—" />
              </dl>
              <div className="mt-4 space-y-3">
                <Gauge label="CPU" value={usageNumber(selected.usageSummary, ["cpu"])} />
                <Gauge label={w("Memory")} value={usageNumber(selected.usageSummary, ["memory"])} />
                <Gauge
                  label={w("Storage")}
                  value={
                    usagePair(
                      selected.usageSummary,
                      ["diskUsed", "storageUsed", "storage"],
                      ["diskTotal", "storageTotal"],
                    )?.percent ?? usageNumber(selected.usageSummary, ["disk", "storage"])
                  }
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link
                  href={`/dashboard/web-hosting/environments?env=${selected.id}`}
                  className="rounded-lg bg-slate-900 py-2 text-center text-sm font-medium text-white"
                >
                  {fr ? "Ouvrir l’environnement" : "Open Environment"}
                </Link>
                <Link
                  href="/dashboard/web-hosting/monitoring"
                  className="rounded-lg border border-slate-200 py-2 text-center text-sm font-medium text-slate-700 hover:border-blue-300"
                >
                  {w("Journaux · View logs")}
                </Link>
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-slate-400">{fr ? "Choisissez un environnement dans le tableau." : "Select an environment from the table."}</p>
          )}
        </article>
      </div>

      <section className="grid gap-4 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <h3 className="text-sm font-semibold text-slate-900">{fr ? "Capacité et limites" : "Capacity & Limits"}</h3>
          <p className="mt-3 text-sm text-slate-400">
            {fr ? "Les pointes de processeur, de mémoire et de stockage apparaissent une fois la télémétrie de l’hébergement branchée." : "Peak CPU, memory, and storage appear when hosting telemetry is connected."}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <h3 className="text-sm font-semibold text-slate-900">{fr ? "Fiabilité et opérations" : "Reliability & Operations"}</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li className="flex justify-between"><span>{w("Incidents")}</span><span className="text-slate-400">{fr ? "Non branché" : "Not connected"}</span></li>
            <li className="flex justify-between"><span>{fr ? "Sauvegardes" : "Backups"}</span><span className="text-slate-400">{fr ? "Non branché" : "Not connected"}</span></li>
            <li className="flex justify-between"><span>{fr ? "Vérification de la restauration" : "Recovery verification"}</span><span className="text-slate-400">{fr ? "Non branché" : "Not connected"}</span></li>
            <li className="flex justify-between"><span>{fr ? "Déploiements" : "Deployments"}</span><span className="text-slate-400">{fr ? "Non branché" : "Not connected"}</span></li>
          </ul>
          <div className="mt-4 flex gap-2">
            <Link href="/dashboard/web-hosting/monitoring" className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-blue-300">
              {w("Opérations · Open operations")}
            </Link>
            <Link href="/dashboard/web-hosting/backups" className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-blue-300">
              {fr ? "Sauvegardes" : "Backups"}
            </Link>
          </div>
        </article>
        {assistantOpen ? (
        <article className="rounded-2xl bg-violet-50 p-5">
          <h3 className="text-sm font-semibold text-violet-950">{fr ? "Assistant IA d’hébergement TakaTak" : "TakaTak AI Hosting Assistant"}</h3>
          <p className="mt-2 text-sm text-violet-800">
            {fr ? "L’analyse en direct apparaît une fois la télémétrie de l’hébergement branchée. Rien n’est déduit de fiches fictives." : "Live analysis appears after hosting telemetry is connected. Nothing is inferred from placeholder records."}
          </p>
          {alerts.length ? (
            <p className="mt-2 text-sm text-violet-900">
              {w(`${alerts.length} environnement(s) signalent en ce moment un avertissement ou une erreur. · ${alerts.length} environment${alerts.length === 1 ? "" : "s"} currently report a warning or error status.`)}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/dashboard/web-hosting/security" className="rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-800">
              {w("Correctifs à faire · Review actions")}
            </Link>
            <Link href="/dashboard/support?demande=diagnostics" className="rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs font-medium text-violet-800 hover:border-violet-400">
              {w("Diagnostic complet · Run diagnostics")}
            </Link>
            <button type="button" onClick={() => setAssistantOpen(false)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-violet-700 hover:bg-violet-100">
              {w("Masquer · Dismiss")}
            </button>
          </div>
        </article>
        ) : null}
      </section>
      <p className="text-[11px] text-slate-400">{sourceLabel}</p>
    </div>
  );
}

function Metric({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "warn";
}) {
  const w = useWord();
  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      <p className="text-sm text-slate-500">{w(label)}</p>
      <p className={`mt-1 text-2xl font-semibold ${tone === "warn" ? "text-amber-600" : "text-slate-900"}`}>{value}</p>
      <p className={`mt-1 text-[11px] ${tone === "warn" ? "text-amber-600" : "text-slate-400"}`}>{w(hint)}</p>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const w = useWord();
  return (
    <div className="flex justify-between gap-3">
      <span className="text-slate-400">{w(label)}</span>
      <span className="text-right font-medium text-slate-800">{value}</span>
    </div>
  );
}

function Gauge({ label, value }: { label: string; value: number | null }) {
  const w = useWord();
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-500">
        <span>{w(label)}</span>
        <span>{value == null ? "—" : `${value}%`}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-emerald-500"
          style={{ width: `${value == null ? 0 : Math.min(value, 100)}%` }}
        />
      </div>
    </div>
  );
}
