import Link from "next/link";
import { ConnectorGrid } from "@/components/growth/connector-card";
import { GrowthHeader, HonestyNote } from "@/components/growth/growth-header";
import { InboxPanel } from "@/components/chat/inbox-panel";
import { WhatsAppButtonBuilder } from "@/components/growth/whatsapp-button-builder";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { requireGrowthAccess } from "@/lib/growth/access";
import { bi, growthFr } from "@/lib/growth/growth-fr";
import { growthReadsFrench } from "@/lib/growth/language";
import { getInboxSnapshot, type InboxSnapshot } from "@/lib/chat/service";
import { publicAppOrigin } from "@/lib/growth/public-origin";
import { getConnectorStatuses } from "@/lib/growth/status";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

const FEATURES = [
  { name: "Clavardage du site · Website chat", detail: "Les messages reçus par le widget installé apparaissent dans cette boîte · Messages received through an installed website widget appear in this inbox." },
  { name: "Bouton WhatsApp · WhatsApp click-to-chat", detail: "Ouvre WhatsApp pour une conversation séparée; les messages ne sont pas synchronisés ici · Opens WhatsApp for a separate conversation; messages are not synced here." },
  { name: "WhatsApp Business, Messenger et SMS", detail: "Connecteurs externes répertoriés; la réception et l’envoi bidirectionnels ne sont pas encore vérifiés dans cette boîte · External connectors are listed; two-way inbox delivery is not yet verified here." },
  { name: "Avis Google · Google reviews", detail: "Les avis Google Business Profile importés apparaissent dans la boîte Social · Imported Google Business Profile reviews appear in the Social inbox." },
];

export default async function ConversationsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const say = await accountSay();
  const { access, showSetupDetails } = await requireGrowthAccess("/dashboard/growth/conversations");
  // The account's language (Account settings › Preferences): one language on the page.
  const fr = await growthReadsFrench(access);
  const status = (await searchParams).status === "closed" ? "closed" : "open";
  const scoped = access.mode === "client_scoped" && hasEffectivePermission(access, "view_conversations");
  let inbox: InboxSnapshot | null = null;
  let unavailable = false;
  if (scoped) {
    try {
      inbox = await getInboxSnapshot(access.activeClientId, status);
    } catch {
      unavailable = true;
      console.error("[chat] inbox unavailable");
    }
  }
  const origin = await publicAppOrigin();
  const connectors = getConnectorStatuses().filter((c) => c.category === "messaging");
  const activeWebsiteChat = inbox?.widgets.some((widget) => widget.active) ?? false;
  const chatBadge = !inbox
    ? unavailable
      ? "Clavardage indisponible · Chat unavailable"
      : "Espace client requis · Client workspace required"
    : activeWebsiteChat
      ? "Clavardage du site actif · Website chat active"
      : "Aucun clavardage du site actif · No active website chat";

  return (
    <div className="space-y-6">
      <GrowthHeader fr={fr}
        title={say("Conversations")}
        description={say("Cette boîte affiche les messages reçus par le widget de clavardage du site. Le bouton WhatsApp ouvre une conversation séparée et ne synchronise pas les messages ici · This inbox shows messages received through the website chat widget. The WhatsApp button opens a separate conversation and does not sync messages here.")}
        badges={[{ label: bi(chatBadge, fr), tone: activeWebsiteChat ? "success" : "muted" }]}
        actions={
          <Link href="/dashboard/social/inbox" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-300">
            {bi("Boîte sociale · Social inbox →", fr)}
          </Link>
        }
      />

      {inbox ? (
        <InboxPanel data={inbox} canManage={access.mode === "client_scoped" && hasEffectivePermission(access, "manage_conversations")} origin={origin} status={status} />
      ) : (
        <HonestyNote>
          {bi(
            unavailable
              ? "La base des conversations est injoignable pour le moment : la boîte est masquée plutôt qu’incomplète · The conversations database is not reachable right now, so the inbox is hidden."
              : "Choisissez un espace client pour installer son clavardage et répondre aux conversations · Select a client workspace to install its website chat and answer conversations.",
            fr,
          )}
        </HonestyNote>
      )}

      <Card>
        <CardHeader
          title={growthFr("Bouton WhatsApp · WhatsApp chat button", fr)}
          subtitle={growthFr("Fonctionne dès aujourd’hui, sans API : un bouton flottant qui ouvre WhatsApp avec l’entreprise · Works today without any API.", fr)}
        />
        <CardBody>
          <WhatsAppButtonBuilder />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={growthFr("Canaux et couverture actuels · Current channel coverage", fr)} />
        <CardBody className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.name} className="rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
              <p className="text-xs font-semibold text-slate-800">{bi(f.name, fr)}</p>
              <p className="mt-0.5 text-xs text-slate-500">{bi(f.detail, fr)}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">{bi("Canaux de messagerie · Messaging channels", fr)}</h2>
        <ConnectorGrid fr={fr} connectors={connectors} showSetupDetails={showSetupDetails} />
        <HonestyNote>
          {bi("Le clavardage du site est la seule boîte de messages active ici, lorsqu’un widget est installé. Le bouton WhatsApp ouvre une conversation séparée sans synchronisation. Les avis Google importés sont dans la boîte Social; les DM et commentaires des réseaux ne sont pas encore synchronisés · Website chat is the only message inbox active here when a widget is installed. The WhatsApp button opens a separate conversation without inbox sync. Imported Google reviews are in the Social inbox; social DMs and comments are not yet synced.", fr)}
        </HonestyNote>
      </section>
    </div>
  );
}
