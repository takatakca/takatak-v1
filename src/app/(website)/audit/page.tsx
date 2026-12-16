import type { Metadata } from "next";
import { ShieldCheck, Star, Workflow } from "lucide-react";

import { BrandHeroBackdrop } from "@/components/brand/brand-hero-backdrop";
import { ReviewAuditForm } from "@/components/reputation/website/review-audit-form";
import { PremiumMediaBand } from "@/components/website/refonte/PremiumSections";

export const metadata: Metadata = {
  title: "Audit gratuit de vos avis Google",
  description:
    "Sans compte : dites-nous quels avis négatifs vous nuisent, recevez par courriel le rapport TAKATAK — quels avis peuvent être travaillés, lesquels risquent de rester. Vous payez seulement après un retrait confirmé.",
  alternates: { canonical: "/audit" },
};

const STEPS = [
  {
    icon: Star,
    title: "1. Vous décrivez vos avis",
    body: "Votre fiche Google, les liens des avis négatifs, votre note et ce qui cloche : faux avis, concurrent, spam, expérience réelle…",
  },
  {
    icon: ShieldCheck,
    title: "2. Vous recevez le rapport",
    body: "Par courriel, tout de suite : catégorie par catégorie, ce qui peut être travaillé pour un retrait et ce qui risque de rester, sans promesse inventée.",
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
            Quels de vos avis négatifs peuvent partir?
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[#B8C4D3]">
            Avant de créer un compte, faites l’audit : en deux minutes, vous
            recevez par courriel le rapport de vos avis Google — lesquels
            peuvent être travaillés pour un retrait, lesquels sont
            probablement légitimes, et comment générer ensuite de vrais avis.
          </p>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-5 text-xs text-[#D8E2EE]">
            <li>Sans compte, sans paiement maintenant</li>
            <li>Vous payez seulement après un retrait confirmé</li>
            <li>Aucun retrait garanti : Google décide</li>
          </ul>
        </div>
      </section>

      <div className="bg-[#060D1F] pb-14"><PremiumMediaBand photo="/media/product/shot-reviews.webp" alt="Aperçu des avis TAKATAK" videoKey="reviews" chip="Sans compte · rapport par courriel · aucun retrait garanti" /></div>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Un audit honnête, pas une promesse.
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
