"use client";

import { Check, Sparkles } from "lucide-react";
import { PROMO_CODE } from "@/lib/website/promotions";
import { useLanguage } from "@/lib/website/use-language";

const BENEFITS = [
  { fr: "Tableau de bord de vos projets", en: "Project dashboard" },
  { fr: "Suivi sécurisé des commandes", en: "Secure order tracking" },
  { fr: "Accès à la Marketplace de services", en: "Service marketplace access" },
  { fr: "Outils de domaine et d’hébergement", en: "Domain and hosting tools" },
  { fr: "Accès à QMAPS et FLEXS", en: "QMAPS and FLEXS access" },
  { fr: "Notifications et soutien", en: "Notifications and support" },
];

export function SignupPromoPanel() {
  const { lang } = useLanguage();
  const fr = lang === "fr";
  return (
    <aside className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 to-transparent p-6">
      <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase text-primary">
        <Sparkles size={14} /> {fr ? "Offre nouveau client" : "New client offer"}
      </div>
      <h2 className="mt-2 text-xl md:text-2xl font-bold text-foreground">
        {fr ? "10 % de rabais sur votre premier service TAKATAK" : "Claim 10% off your first TAKATAK service"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {fr
          ? "Créez votre compte, confirmez votre courriel ou votre téléphone : le rabais sur votre premier service vous attend dans votre tableau de bord."
          : "Create your account, verify your email or phone, and your first-service discount will be available in your dashboard."}
      </p>
      <div className="mt-4 rounded-lg border border-dashed border-primary/40 bg-card px-4 py-3 flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">{fr ? "Code promo" : "Promo code"}</span>
        <span className="font-mono font-semibold text-foreground">{PROMO_CODE}</span>
      </div>
      <ul className="mt-5 space-y-2">
        {BENEFITS.map((b) => (
          <li key={b.en} className="flex items-center gap-2 text-sm text-foreground/90">
            <Check size={15} className="text-primary shrink-0" />
            {fr ? b.fr : b.en}
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[11px] text-muted-foreground">
        {fr
          ? "Un rabais par nouveau client. S’applique à votre première commande de service TAKATAK admissible ; le total final est calculé au paiement."
          : "One discount per new client. Applies to your first eligible TAKATAK service order; final totals are calculated at checkout."}
      </p>
    </aside>
  );
}
