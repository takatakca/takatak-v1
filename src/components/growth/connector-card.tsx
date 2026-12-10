import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { ConnectorState, ConnectorStatus } from "@/lib/growth/types";
import { bi, growthFr } from "@/lib/growth/growth-fr";
import { ConnectorTestButton } from "@/components/growth/connector-test-button";

const TESTABLE = new Set(["stripe", "twilio_sms", "cloudflare", "upmind"]);

const STATE_LABEL: Record<ConnectorState, string> = {
  built_in: "Intégré · Built in",
  configured_untested: "Clé posée · Key set",
  not_configured: "Non branché · Not connected",
  planned: "Prévu · Planned",
};

const STATE_TONE: Record<ConnectorState, "success" | "accent" | "warning" | "muted"> = {
  built_in: "success",
  configured_untested: "accent",
  not_configured: "warning",
  planned: "muted",
};

/** `fr`: the account's language (undefined keeps both languages). */
export function ConnectorStateBadge({ state, fr }: { state: ConnectorState; fr?: boolean }) {
  return <Badge tone={STATE_TONE[state]}>{fr === undefined ? STATE_LABEL[state] : bi(STATE_LABEL[state], fr)}</Badge>;
}

export function ConnectorCard({
  connector,
  showSetupDetails,
  fr,
}: {
  connector: ConnectorStatus;
  showSetupDetails: boolean;
  /** The account's language; without it the card shows both languages, as before. */
  fr?: boolean;
}) {
  const pair = (text: string) => (fr === undefined ? text : bi(text, fr));
  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{connector.name}</h3>
        <ConnectorStateBadge state={connector.state} fr={fr} />
      </div>
      <p className="mt-1.5 flex-1 text-xs leading-5 text-slate-600">{fr === undefined ? connector.purpose : growthFr(connector.purpose, fr)}</p>
      {showSetupDetails && connector.missing.length > 0 ? (
        <p className="mt-2 break-words font-mono text-[10px] leading-4 text-slate-400">
          {pair("Requis · Needs")} : {connector.missing.join(", ")}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium">
        {connector.managedIn ? (
          <Link href={connector.managedIn} className="inline-flex min-h-10 items-center text-indigo-600 hover:text-indigo-800">
            {pair("Ouvrir · Open")} →
          </Link>
        ) : null}
        {showSetupDetails && connector.state === "configured_untested" && TESTABLE.has(connector.key) ? (
          <ConnectorTestButton connectorKey={connector.key} fr={fr} />
        ) : null}
        {showSetupDetails && connector.docsUrl ? (
          <a href={connector.docsUrl} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-10 items-center text-slate-500 hover:text-slate-800">
            {pair("Doc API · API docs")} ↗
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function ConnectorGrid({
  connectors,
  showSetupDetails,
  fr,
}: {
  connectors: ConnectorStatus[];
  showSetupDetails: boolean;
  fr?: boolean;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {connectors.map((c) => (
        <ConnectorCard key={c.key} connector={c} showSetupDetails={showSetupDetails} fr={fr} />
      ))}
    </div>
  );
}
