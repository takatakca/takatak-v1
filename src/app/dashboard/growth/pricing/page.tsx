import { GrowthHeader, HonestyNote } from "@/components/growth/growth-header";
import { ModulePlaceholder } from "@/components/dashboard/module-placeholder";
import { bi, growthFr } from "@/lib/growth/growth-fr";
import { growthReadsFrench } from "@/lib/growth/language";
import { isBillingExemptWorkspace } from "@/lib/billing/billing-exemption-policy";
import { Badge } from "@/components/ui/badge";
import { activeGrowthPlans, growthEntitlementsEnforced } from "@/lib/billing/growth/entitlements";
import { growthBillingEnabled, growthCheckoutEnabled } from "@/lib/billing/growth/stripe";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { openBillingPortalAction, subscribePlanAction } from "./actions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { requireGrowthAccess } from "@/lib/growth/access";
import { AI_CREDIT_PACKS } from "@/lib/growth/ai-engine";
import { ALL_IN_BUNDLE, GROWTH_STAGES, SERVICE_PLANS } from "@/lib/growth/plans";
import { accountSay } from "@/lib/dashboard/account-language";
import { AccountText } from "@/components/dashboard/account-text";

export const dynamic = "force-dynamic";


function PlanAction({ planKey, active, canBuy }: { planKey: string; active: string[]; canBuy: boolean }) {
  if (active.includes(planKey)) return <Badge tone="success"><AccountText text="Actif · Active" /></Badge>;
  if (!canBuy) return null;
  return (
    <form action={subscribePlanAction}>
      <input type="hidden" name="planKey" value={planKey} />
      <button className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"><AccountText text="S’abonner · Subscribe" /></button>
    </form>
  );
}

const BILLING_NOTICES: Record<string, { ok: boolean; text: string }> = {
  success: { ok: true, text: "Abonnement commencé. Il paraît comme actif ici dès que Stripe le confirme. · Subscription started. It shows as active here as soon as Stripe confirms it." },
  canceled: { ok: false, text: "Paiement annulé. Aucun montant n’a été prélevé. · Checkout was canceled. No charge was made." },
  error: { ok: false, text: "Le paiement n’a pas pu commencer. Réessayez. · Checkout could not start. Please try again." },
  unavailable: { ok: false, text: "L’abonnement en ligne n’est pas encore offert pour ce compte. · Online subscription is not available for this account yet." },
  no_customer: { ok: false, text: "Il n’y a pas encore de compte de facturation. Abonnez-vous d’abord à un forfait. · There is no billing account yet. Subscribe to a plan first." },
};

export default async function GrowthPricingPage({ searchParams }: { searchParams: Promise<{ billing?: string }> }) {
  const say = await accountSay();
  const { access } = await requireGrowthAccess("/dashboard/growth/pricing");
  // The account's language (Account settings › Preferences): one language on the page.
  const fr = await growthReadsFrench(access);
  // Prices in the account's language: 1 234,00 $ in French, $1,234.00 in English.
  const cad = new Intl.NumberFormat(fr ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD" });
  const notice = BILLING_NOTICES[(await searchParams).billing ?? ""] ?? null;
  const exempt = access.mode === "client_scoped" && isBillingExemptWorkspace(access.activeClientId);
  const checkoutEnabled = growthCheckoutEnabled();
  const canManageBilling = !exempt && growthBillingEnabled() && access.mode === "client_scoped" && hasEffectivePermission(access, "manage_settings");
  const canBuy = canManageBilling && checkoutEnabled;
  const showPrices = checkoutEnabled || access.mode === "platform_admin";
  let active: string[] = [];
  if (access.mode === "client_scoped") {
    try {
      active = await activeGrowthPlans(access.activeClientId);
    } catch {
      console.error("[growth-billing] active plans unavailable");
    }
  }

  if (exempt) active = [ALL_IN_BUNDLE.key, ...SERVICE_PLANS.map((plan) => plan.key)];

  // Draft prices are never shown to a client (owner's orders, Nov 2026: no
  // prototype in front of a client, no invented prices). Until the owner
  // confirms them and turns online checkout on, clients without a plan get the
  // team instead; TAKATAK staff keep the full page.
  if (!exempt && !checkoutEnabled && access.mode !== "platform_admin" && active.length === 0) {
    return (
      <ModulePlaceholder
        def={{
          title: say("Forfaits et prix · Plans & pricing"),
          purpose:
            say("Les forfaits Growth de TAKATAK : l’équipe vous propose celui qui convient à votre entreprise · TAKATAK Growth plans: the team suggests the one that fits your business."),
          status: "foundation",
          functions: [],
        }}
      />
    );
  }

  const separateTotal = SERVICE_PLANS.reduce((sum, p) => sum + p.monthlyCad, 0);

  return (
    <div className="space-y-6">
      <GrowthHeader
        fr={fr}
        title={say("Forfaits et prix · Plans & Pricing")}
        description={say("TAKATAK is the one-stop shop: each tool below replaces a separate subscription, and the bundle covers everything.")}
        badges={exempt ? [{ label: say("Interne, non facturé · Internal, billing exempt"), tone: "success" }] : canBuy ? [{ label: say("Paiement en ligne · Online checkout"), tone: "success" }] : []}
        actions={
          canManageBilling && active.length ? (
            <form action={openBillingPortalAction}>
              <button className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-300">{bi("Gérer la facturation · Manage billing", fr)}</button>
            </form>
          ) : undefined
        }
      />

      {notice ? (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${notice.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}
        >
          {say(notice.text)}
        </div>
      ) : null}

      <div className="rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{bi("Forfait tout-en-un · All-in bundle", fr)}</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-3">
          <p className="text-xl font-bold text-indigo-950">{ALL_IN_BUNDLE.name}</p>
          {showPrices && <p className="text-lg font-semibold text-indigo-900">{cad.format(ALL_IN_BUNDLE.monthlyCad)}{fr ? "/mois" : "/mo"}</p>}
          {showPrices && <p className="text-xs text-indigo-700 line-through">{cad.format(separateTotal)}{fr ? "/mois séparément" : "/mo separately"}</p>}
        </div>
        <p className="mt-1 text-sm text-indigo-800">{growthFr(ALL_IN_BUNDLE.summary, fr)}</p>
        <p className="mt-1 text-xs text-indigo-700">
          {fr
            ? `Comprend ${ALL_IN_BUNDLE.includedCredits.toLocaleString("fr-CA")} crédits IA chaque mois.`
            : `Includes ${ALL_IN_BUNDLE.includedCredits.toLocaleString("en-CA")} AI credits every month.`}
        </p>
        <div className="mt-3">
          <PlanAction planKey={ALL_IN_BUNDLE.key} active={active} canBuy={canBuy} />
        </div>
      </div>

      {GROWTH_STAGES.map((stage) => {
        const plans = SERVICE_PLANS.filter((p) => p.stage === stage.key);
        if (plans.length === 0) return null;
        return (
          <section key={stage.key} className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {stage.step}. {growthFr(stage.title, fr)}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {plans.map((plan) => (
                <Card key={plan.key}>
                  <CardBody>
                    <p className="text-sm font-semibold text-slate-900">{plan.name}</p>
                    {showPrices && <p className="mt-1 text-xl font-bold text-slate-950">
                      {cad.format(plan.monthlyCad)}
                      <span className="text-xs font-medium text-slate-500">{fr ? "/mois" : "/mo"}</span>
                    </p>}
                    {plan.replaces ? <p className="text-[11px] text-slate-400">{fr ? "Remplace" : "Replaces"} {plan.replaces}</p> : null}
                    <ul className="mt-3 space-y-1 text-xs text-slate-600">
                      {plan.includes.map((item) => (
                        <li key={item}>✓ {growthFr(item, fr)}</li>
                      ))}
                    </ul>
                    <div className="mt-3">
                      <PlanAction planKey={plan.key} active={active} canBuy={canBuy} />
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          </section>
        );
      })}

      <Card>
        <CardHeader title={growthFr("AI credits", fr)} subtitle={growthFr("Pay as you go on top of any plan.", fr)} />
        <CardBody className="flex flex-wrap gap-3">
          {AI_CREDIT_PACKS.map((p) => (
            <div key={p.key} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">
              <span className="font-semibold text-slate-900">{p.credits.toLocaleString(fr ? "fr-CA" : "en-CA")} {fr ? "crédits" : "credits"}</span>{" "}
              {showPrices && <span className="text-slate-600">· {cad.format(p.priceCad)}</span>}
            </div>
          ))}
        </CardBody>
      </Card>

      <HonestyNote>
        {exempt
          ? say("Les fonctions d’abonnement Croissance sont incluses pour cet espace. Les services tiers suivent leurs propres règles de facturation. · Growth subscription features are included for this workspace. Third-party services follow their own billing policies.")
          : checkoutEnabled
          ? say("Stripe facture les abonnements chaque mois en dollars canadiens. · Stripe bills subscriptions monthly in Canadian dollars.")
          : say("Contactez TAKATAK pour les modalités d’abonnement de votre espace. · Contact TAKATAK for subscription options for your workspace.")}
        {!exempt && growthEntitlementsEnforced() && <> {say("Votre forfait détermine les fonctionnalités disponibles. · Your plan determines which features are available.")}</>}
      </HonestyNote>
    </div>
  );
}
