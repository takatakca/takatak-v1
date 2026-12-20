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
  planned: "À activer · To activate",
};

/**
 * Every card carries a real client action: the screen that connects the
 * client's own account (social OAuth, Stripe Connect, analytics linking),
 * or a prefilled activation request naming the connector. Never a dead card.
 */
const CLIENT_ACTION: Record<string, { href: string; label: string }> = {
  takatak_social: { href: "/dashboard/social?connections=open", label: "Brancher mes comptes · Connect my accounts" },
  google_ads: { href: "/dashboard/social?connections=open", label: "Brancher mon compte · Connect my account" },
  meta_ads: { href: "/dashboard/social?connections=open", label: "Brancher mon compte · Connect my account" },
  tiktok_ads: { href: "/dashboard/social?connections=open", label: "Brancher mon compte · Connect my account" },
  google_business_profile: { href: "/dashboard/social?connections=open", label: "Brancher ma fiche · Connect my listing" },
  facebook_reviews: { href: "/dashboard/social?connections=open", label: "Brancher mon compte · Connect my account" },
  messenger: { href: "/dashboard/social?connections=open", label: "Brancher mon compte · Connect my account" },
  stripe: { href: "/dashboard/client-billing", label: "Connecter mon Stripe · Connect my Stripe" },
  ga4: { href: "/dashboard/growth/analytics", label: "Lier ma propriété · Link my property" },
  search_console: { href: "/dashboard/growth/analytics", label: "Lier mon site · Link my site" },
  meta_pixel: { href: "/dashboard/growth/audiences", label: "Ouvrir les publics · Open audiences" },
  gtm: { href: "/dashboard/growth/audiences", label: "Ouvrir les publics · Open audiences" },
};

function clientAction(connector: ConnectorStatus): { href: string; label: string } {
  const direct = CLIENT_ACTION[connector.key];
  if (direct) return direct;
  // managedIn screens that only bounce a client back here are not an action.
  if (connector.managedIn && connector.managedIn !== "/dashboard/integrations") {
    return { href: connector.managedIn, label: "Ouvrir · Open" };
  }
  return {
    href: `/dashboard/support?demande=connector-${connector.key}`,
    label: "Demander l’activation · Request activation",
  };
}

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
        {(() => {
          const action = clientAction(connector);
          return (
            <Link
              href={action.href}
              className="inline-flex min-h-10 items-center rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700"
            >
              {pair(action.label)} →
            </Link>
          );
        })()}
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
