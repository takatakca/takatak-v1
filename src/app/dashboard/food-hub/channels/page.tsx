'use client';

import { useWord } from "@/components/dashboard/use-word";
import { useCallback, useEffect, useState } from 'react';
import { api, ModeBanner, Section, StatusBadge } from '../ui';
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

type Channel = {
  channel: string; label: string; configured: boolean; canSend: boolean; missing: string[]; note: string; webhookUrl: string;
  extraWebhooks: Array<{ label: string; url: string }>;
  handoff: Array<{ label: string; envKey: string; set: boolean; value?: string }>;
};
type ChannelJob = { id: string; createdAt: string; kind: string; channel: string; status: string; reference?: string; result?: { message?: string } };
type Data = {
  mode: string; liveEnabled: boolean; dashboardProtected: boolean;
  clover: { configured: boolean; injectionEnabled: boolean; missing: string[]; note: string; webhookUrl: string; webhookAuthSet: boolean; verification: { code: string; at: string } | null; recordPayments: boolean; orderTypes: boolean; inventorySync: boolean };
  channels: Channel[]; jobs: ChannelJob[]; unparsed: Array<{ id: string; request?: { body?: unknown } }>;
};

function Copy({ text }: { text: string }) {
  const w = useWord();
  const [done, setDone] = useState(false);
  return <button className="btn-sm btn-light" onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}>{done ? w("Copied") : w("Copy")}</button>;
}

export default function ChannelsPage() {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState(false);
  const load = useCallback((reveal = false) => api<Data>(`/api/food-hub/channels${reveal ? '?reveal=1' : ''}`).then((d) => { setData(d); setRevealed(reveal); }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  if (!data) return <div><h1>{fr ? "Canaux" : "Channels"}</h1>{error ? <div className="fh-banner warn">{error}</div> : <p className="small">{w("Loading…")}</p>}</div>;

  return (
    <div>
      <div className="fh-head">
        <div>
          <h1>{w("Channels & Setup")}</h1>
          <div className="small">{w("Your own direct connections — no aggregator. Give each platform the URLs and secrets below; credentials go in the server environment with")}{" "}<span className="fh-mono">{w("npm run food-hub:setup")}</span>{w(", never in chat.")}</div>
        </div>
        <div className="fh-row">
          <button className="btn-light" onClick={() => load(!revealed)}>{revealed ? w("Hide secrets") : w("Show secrets to give platforms")}</button>
          <button className="btn-light" onClick={() => load(revealed)}>{fr ? "Actualiser" : "Refresh"}</button>
        </div>
      </div>
      <ModeBanner mode={data.mode} />
      {!data.liveEnabled && <div className="fh-banner warn">{w("Live connectors are OFF (LIVE_CONNECTORS_GLOBAL_ENABLED). Orders are still received, but nothing is sent to platforms until you switch it on.")}</div>}

      <Section title={w("Clover POS (order injection + menu import)")} right={data.clover.configured ? <span className="badge badge-green">{fr ? "Branché" : "Connected"}</span> : <span className="badge badge-yellow">{fr ? "Non configuré" : "Not configured"}</span>}>
        <p className="small" style={{ margin: 0 }}>{data.clover.note}{!data.clover.injectionEnabled && ' Injection is turned OFF (FOODHUB_POS_INJECTION=off).'}</p>
        <ul className="small" style={{ margin: '8px 0 0' }}>
          <li>{w("Delivery orders recorded as")}{" "}<strong>paid</strong>{" "}{w("with a tender per platform (Uber Eats, DoorDash, SkipTheDishes, Too Good To Go) when they leave the kitchen; orders cancelled before that are removed from the register:")}{" "}{data.clover.recordPayments ? 'on' : w("off (FOODHUB_CLOVER_RECORD_PAYMENT=off)")}</li>
          <li>{w("Order type per platform on every Clover order:")}{" "}{data.clover.orderTypes ? 'on' : w("off (FOODHUB_CLOVER_ORDER_TYPES=off)")}</li>
          <li>{w("Out of stock in Clover → 86 on every platform, Clover price changes flagged:")}{" "}{data.clover.inventorySync ? w("on (checked every sync; instant with webhooks below)") : w("off (FOODHUB_CLOVER_INVENTORY_SYNC=off)")}</li>
        </ul>
        <dl className="fh-kv" style={{ marginTop: 10 }}>
          <dt>{fr ? "Adresse du webhook Clover" : "Clover webhook URL"}</dt><dd className="fh-mono">{data.clover.webhookUrl}</dd>
          <dt>{fr ? "Événements à suivre" : "Events to subscribe"}</dt><dd>{fr ? "Inventaire" : "Inventory"}</dd>
          <dt>{fr ? "Code de vérification" : "Verification code"}</dt><dd>{data.clover.verification ? <><span className="fh-mono">{data.clover.verification.code}</span> <span className="small">{w("— paste it in the Clover developer dashboard (received")}{" "}{new Date(data.clover.verification.at).toLocaleString('fr-CA')})</span></> : <span className="small">{fr ? "Apparaît ici après l’enregistrement de l’adresse dans Clover." : "Appears here after you save the URL in Clover."}</span>}</dd>
          <dt>{fr ? "Code X-Clover-Auth" : "X-Clover-Auth code"}</dt><dd>{data.clover.webhookAuthSet ? <span className="badge badge-green">set</span> : <span className="small">{w("Copy the auth code Clover shows into CLOVER_WEBHOOK_AUTH (npm run food-hub:setup).")}</span>}</dd>
        </dl>
      </Section>

      <div className="grid grid-2">
        {data.channels.map((c) => (
          <div key={c.channel} className="card">
            <div className="fh-head" style={{ marginBottom: 8 }}>
              <strong>{c.label}</strong>
              {c.channel === 'tgtg'
                ? (c.configured ? <span className="badge badge-blue">{fr ? "Entrant seulement" : "Inbound only"}</span> : <span className="badge badge-yellow">{fr ? "Facultatif" : "Optional"}</span>)
                : c.canSend ? <span className="badge badge-green">{fr ? "En direct" : "Live"}</span> : c.configured ? <span className="badge badge-yellow">{fr ? "Prêt, pas en ligne" : "Ready, not live"}</span> : <span className="badge badge-red">{fr ? "À configurer" : "Needs setup"}</span>}
            </div>
            <p className="small">{c.note}</p>
            <div className="small">{c.extraWebhooks.length ? w("Order webhook URL") : w("Webhook URL")}</div>
            <div className="fh-row"><span className="fh-mono">{c.webhookUrl}</span><Copy text={c.webhookUrl} /></div>
            {c.extraWebhooks.map((w) => (
              <div key={w.url} style={{ marginTop: 6 }}>
                <div className="small">{w.label}</div>
                <div className="fh-row"><span className="fh-mono">{w.url}</span><Copy text={w.url} /></div>
              </div>
            ))}
            {c.handoff.map((h) => (
              <div key={h.envKey} style={{ marginTop: 6 }}>
                <div className="small">{h.label}</div>
                {!h.set ? <span className="badge badge-red">{w("Not generated — run npm run food-hub:setup")}</span>
                  : h.value ? <div className="fh-row"><span className="fh-mono">{h.value}</span><Copy text={h.value} /></div>
                  : <span className="fh-mono small">{w("•••••••• (Show secrets)")}</span>}
              </div>
            ))}
          </div>
        ))}
      </div>

      <Section title={w("Recent channel jobs")}>
        {data.jobs.length === 0 ? <p className="small">{fr ? "Aucune action sur le menu, les articles ou les magasins pour l’instant." : "No menu, item or store actions yet."}</p> : (
          <table>
            <thead><tr><th>{fr ? "Quand" : "When"}</th><th>{fr ? "Type" : "Kind"}</th><th>{fr ? "Canal" : "Channel"}</th><th>{fr ? "Statut" : "Status"}</th><th>{fr ? "Détail" : "Detail"}</th></tr></thead>
            <tbody>{data.jobs.map((j) => (
              <tr key={j.id}><td className="small">{new Date(j.createdAt).toLocaleString('fr-CA', { dateStyle: 'short', timeStyle: 'short' })}</td><td>{j.kind}</td><td>{j.channel}</td><td><StatusBadge status={j.status === 'error' ? 'error' : j.status} /></td><td className="small">{j.result?.message || ''}{j.reference ? ` · ref ${j.reference}` : ''}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Section>

      {data.unparsed.length > 0 && (
        <Section title={`Unparsed webhook payloads (${data.unparsed.length})`}>
          <p className="small">{w("These arrived but did not match a known order shape. Nothing was lost — send one to your developer to finalize the parser.")}</p>
          {data.unparsed.slice(0, 5).map((j) => <pre key={j.id} style={{ maxHeight: 200 }}>{JSON.stringify(j.request?.body, null, 2)}</pre>)}
        </Section>
      )}
    </div>
  );
}
