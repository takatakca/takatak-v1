import type { Metadata } from "next";
import { ShieldCheck, Star, Workflow } from "lucide-react";

import { BrandHeroBackdrop } from "@/components/brand/brand-hero-backdrop";
import { ReviewAuditForm } from "@/components/reputation/website/review-audit-form";
import { ReviewAuditInstant } from "@/components/reputation/website/review-audit-instant";
import { PremiumMediaBand } from "@/components/website/refonte/PremiumSections";

export const metadata: Metadata = {
  title: "Audit gratuit de vos avis Google",
  description:
    "Mettez le nom de votre compagnie, voyez vos résultats tout de suite : score de réputation, note et avis Google en direct, problèmes détectés et actions à faire. Aucun courriel, aucun compte, aucune attente.",
  alternates: { canonical: "/audit" },
};

const STEPS = [
  {
    icon: Star,
    title: "1. Vous mettez votre compagnie",
    body: "Nom de la compagnie et ville : on cherche votre fiche en direct, pendant que vous regardez.",
  },
  {
    icon: ShieldCheck,
    title: "2. Vos résultats, tout de suite",
    body: "Score, note, avis récents, problèmes détectés et actions à faire — à l’écran, sans courriel et sans attendre une réponse.",
  },
  {
    icon: Workflow,
    title: "3. On travaille, vous payez après",
    body: "Pour les avis pris en charge, vous payez seulement après le retrait confirmé. Ensuite, on génère de vrais avis de vos vrais clients, en continu.",
  },
];

export default function ReviewAuditPage() {
  return (
    <div className="bg-[#F5F8FC] text-[#060D1F]">
      <section className="brand-dark relative isolate overflow-hidden bg-[#060D1F] text-[#F5F8FC]">
        <BrandHeroBackdrop />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 md:pb-20 md:pt-20">
          <p className="text-[11px] font-semibold uppercase tracking-[.3em] text-[#29C3FF]">
            TAKATAK REVIEW · AUDIT GRATUIT
          </p>
          <h1 className="mt-5 max-w-4xl text-balance text-4xl font-extrabold leading-[1.06] tracking-[-.035em] sm:text-6xl">
            Votre note Google, vos problèmes, vos actions. Tout de suite.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[#B8C4D3]">
            Mettez le nom de votre compagnie : pop, vos résultats en direct.
            Score de réputation, note et avis Google, ce qui vous coûte des
            clients et quoi faire — maintenant, pas après un formulaire.
          </p>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-5 text-xs text-[#D8E2EE]">
            <li>Résultats immédiats, sans courriel ni compte</li>
            <li>Vous payez seulement après un retrait confirmé</li>
            <li>Aucun retrait garanti : Google décide</li>
          </ul>
          <ReviewAuditInstant />
        </div>
      </section>

      <div className="bg-[#060D1F] pb-14"><PremiumMediaBand photo="/media/product/shot-reviews.webp" alt="Aperçu des avis TAKATAK" videoKey="reviews" chip="Résultats immédiats · sans courriel · aucun retrait garanti" /></div>

      <section id="audit-detaille" className="mx-auto grid max-w-7xl scroll-mt-24 gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Vous voulez qu’on travaille vos avis négatifs?
          </h2>
          <div className="mt-8 grid gap-6">
            {STEPS.map((step) => (
              <div key={step.title} className="flex gap-4">
                <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#1565D8]">
                  <step.icon size={21} />
                </span>
                <div>
                  <h3 className="font-bold text-[#0B1B3D]">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-7 text-slate-600">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-7 text-slate-600">
            Un avis d’expérience réelle, même dur, reste presque toujours en
            ligne : on vous le dira dans le rapport au lieu de vous vendre un
            retrait impossible. Pour ceux-là, la réponse publique soignée et
            plus de vrais avis de clients satisfaits font le travail.
          </p>
        </div>
        <ReviewAuditForm />
      </section>
    </div>
  );
}
