import { AdminAccessBanner } from "@/components/admin/admin-access-banner";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { isBillingExemptWorkspace } from "@/lib/billing/billing-exemption-policy";
import { resolveSocialSubscriptionLifecycle } from "@/lib/billing/social/subscription-lifecycle";
import { getPrisma } from "@/lib/db/prisma";
import { getFoodHubTenant } from "@/lib/food-hub/access";
import { getFacturationsEnvStatus } from "@/lib/integrations/facturations/env";
import { getDashboardLanguage } from "@/lib/dashboard/language";
import { requireAdminAccess } from "@/lib/security/guard";

export const dynamic = "force-dynamic";

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "workspace";
}

/**
 * Platform staff: why each workspace can or cannot use Social, where Food Hub
 * is activated, and what still blocks Facturations. Read-only and secret-free:
 * it shows UUIDs and variable NAMES, never values.
 */
export default async function WorkspaceAccessPage() {
  const access = await requireAdminAccess();
  const fr = (await getDashboardLanguage(access.profileId)) === "fr";
  const prisma = getPrisma();
  const clients = prisma
    ? await prisma.client.findMany({
        orderBy: { name: "asc" },
        take: 200,
        select: { id: true, name: true, status: true, subscription: { select: { status: true, planCode: true, planName: true, currentPeriodEnd: true, cancelAtPeriodEnd: true } } },
      })
    : [];
  const rows = clients.map((c) => {
    const exempt = isBillingExemptWorkspace(c.id);
    const lifecycle = resolveSocialSubscriptionLifecycle({
      status: c.subscription?.status,
      cancelAtPeriodEnd: c.subscription?.cancelAtPeriodEnd,
      currentPeriodEnd: c.subscription?.currentPeriodEnd,
    });
    return { ...c, exempt, lifecycle, open: exempt || lifecycle.access === "paid" };
  });
  const locked = rows.filter((r) => !r.open);
  const tenant = await getFoodHubTenant().catch(() => null);
  const facturations = getFacturationsEnvStatus();

  return (
    <div className="space-y-5">
      <AdminHeader
        title={fr ? "Accès des espaces de travail" : "Workspace access"}
        subtitle={
          fr
            ? "Pourquoi Social est verrouillé, où Food Hub est activé et ce qui bloque Facturations, avec les noms exacts à régler."
            : "Why Social is locked, where Food Hub is activated and what blocks Facturations, with the exact names to set."
        }
      />
      <AdminAccessBanner enforced={access.enforced} role={access.role} />

      <Card>
        <CardHeader
          title={fr ? "Social : cause du verrou" : "Social: cause of the lock"}
          subtitle={
            fr
              ? "Social s’ouvre pour un espace seulement s’il a un abonnement payé valide, ou si son UUID figure dans SOCIAL_CONNECTION_SETUP_CLIENT_IDS (espaces internes exemptés de facturation)."
              : "Social opens for a workspace only with a valid paid subscription, or when its UUID is listed in SOCIAL_CONNECTION_SETUP_CLIENT_IDS (internal, billing-exempt workspaces)."
          }
        />
        <CardBody className="space-y-3">
          <p className="text-sm text-slate-700">
            {fr ? `${locked.length} espace(s) sur ${rows.length} sont verrouillés.` : `${locked.length} of ${rows.length} workspaces are locked.`}{" "}
            {fr ? "Paiement requis pour un espace client : au minimum « Social Essential », 20 $ CA par mois (1 marque, 20 publications), avant taxes ; le prix mensuel facturé annuellement est 10 % moins cher." : "A paid client workspace needs at least “Social Essential”, CAD 20 per month (1 brand, 20 posts) before tax; annual billing is 10% cheaper. Nothing is charged by this page."}
          </p>
          <p className="text-sm text-slate-700">
            {fr ? "Pour exempter vos propres espaces sans paiement, ajoutez dans Coolify (production) puis redéployez :" : "To exempt your own workspaces without any payment, set in Coolify (production) and redeploy:"}
          </p>
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">
            {`SOCIAL_CONNECTION_SETUP_CLIENT_IDS=${rows.filter((r) => !r.exempt).map((r) => `${slug(r.name)}:${r.id}`).join(",") || "(none)"}`}
          </pre>
          <p className="text-xs text-slate-500">
            {fr ? "Retirez de cette ligne tout espace appartenant à un vrai client : l’exemption donne l’accès sans abonnement." : "Remove any workspace that belongs to a real customer: the exemption grants access without a subscription."}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500">
                <tr><th className="py-1 pr-3">{fr ? "Espace" : "Workspace"}</th><th className="pr-3">UUID</th><th className="pr-3">{fr ? "Abonnement Social" : "Social subscription"}</th><th>{fr ? "État" : "State"}</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="py-1 pr-3 font-medium text-slate-800">{r.name}</td>
                    <td className="pr-3 font-mono text-[10px] text-slate-500">{r.id}</td>
                    <td className="pr-3 text-slate-600">{r.subscription?.planName ?? (fr ? "Non assigné" : "Not assigned")} · {r.lifecycle.label}</td>
                    <td>{r.exempt ? <Badge tone="success">{fr ? "Exempté" : "Exempt"}</Badge> : r.open ? <Badge tone="success">{fr ? "Payé" : "Paid"}</Badge> : <Badge tone="warning">{fr ? "Verrouillé" : "Locked"}</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Food Hub" subtitle={fr ? "Food Hub est natif au tableau de bord (schéma foodhub de la base), pour un seul espace à la fois." : "Food Hub is native to the dashboard (the database’s foodhub schema), for one workspace at a time."} />
        <CardBody className="space-y-2 text-sm text-slate-700">
          {tenant ? (
            <p>
              {fr ? "Activé pour l’espace " : "Activated for workspace "}
              <span className="font-mono text-xs">{tenant.clientId}</span> ({tenant.source}) : {rows.find((r) => r.id === tenant.clientId)?.name ?? "?"}.
            </p>
          ) : (
            <p>
              {fr
                ? "Pas encore activé. Ouvrez l’espace des restaurants (sélection d’espace), puis /dashboard/food-hub : un propriétaire de la plateforme qui est propriétaire ou administrateur de cet espace voit le bouton « Activate ». Alternative : définir FOOD_HUB_CLIENT_ID avec l’UUID de cet espace."
                : "Not activated yet. Select the restaurants’ workspace, then open /dashboard/food-hub: a platform owner who is owner or admin of that workspace sees the “Activate” button. Alternative: set FOOD_HUB_CLIENT_ID to that workspace’s UUID."}
            </p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Facturations" subtitle={fr ? "Liaison avec l’application Facturations." : "Link to the Facturations app."} />
        <CardBody className="space-y-2 text-sm text-slate-700">
          <p>
            {fr ? "Activée : " : "Enabled: "}<strong>{facturations.enabled ? (fr ? "oui" : "yes") : (fr ? "non (FACTURATIONS_INTEGRATION_ENABLED doit valoir 1)" : "no (FACTURATIONS_INTEGRATION_ENABLED must be 1)")}</strong>
          </p>
          <p>
            {fr ? "Variables manquantes ou invalides (noms seulement) : " : "Missing or invalid variables (names only): "}
            <span className="font-mono text-xs">{facturations.missing.length ? facturations.missing.join(", ") : fr ? "aucune" : "none"}</span>
          </p>
          <p className="text-xs text-slate-500">
            {fr ? "Le secret HMAC partagé (32 caractères minimum) est créé par le propriétaire des deux applications ; aucun agent ne le génère ni ne le lit." : "The shared HMAC secret (32 characters minimum) is created by the owner of both apps; no agent generates or reads it."}
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
