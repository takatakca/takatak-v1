"use client";

import type { ReactNode } from "react";
import { useLanguage } from "@/lib/website/use-language";
import { ShieldCheck, Star, Workflow } from "lucide-react";

import { BrandHeroBackdrop } from "@/components/brand/brand-hero-backdrop";
import { PremiumMediaBand } from "@/components/website/refonte/PremiumSections";

export function AuditLayout({ instant, detail }: { instant: ReactNode; detail: ReactNode }) {
  const { tx } = useLanguage();
  const steps = [
    {
      icon: Star,
      title: tx({
        fr: "1. Vous mettez votre compagnie",
        en: "1. Enter your business name",
        es: "1. Escriba el nombre de su empresa",
      }),
      body: tx({
        fr: "Nom de la compagnie et ville : on cherche votre fiche en direct, pendant que vous regardez.",
        en: "Tell us your business name and city so we can look up your listing.",
        es: "Indique el nombre de su empresa y la ciudad para buscar su ficha.",
      }),
    },
    {
      icon: ShieldCheck,
      title: tx({
        fr: "2. Vos résultats, tout de suite",
        en: "2. See your results right away",
        es: "2. Vea los resultados al instante",
      }),
      body: tx({
        fr: "Score, note, avis récents, problèmes détectés et actions à faire — à l’écran, sans courriel et sans attendre une réponse.",
        en: "See your score, rating, recent reviews, issues and next steps on screen. No email needed.",
        es: "Consulte su puntuación, calificación, reseñas recientes, problemas y acciones en pantalla. No necesita correo electrónico.",
      }),
    },
    {
      icon: Workflow,
      title: tx({
        fr: "3. On travaille, vous payez après",
        en: "3. Pay only after confirmed removal",
        es: "3. Pague solo si se confirma la eliminación",
      }),
      body: tx({
        fr: "Pour les avis pris en charge, vous payez seulement après le retrait confirmé. Ensuite, on génère de vrais avis de vos vrais clients, en continu.",
        en: "For reviews we handle, you pay only once removal is confirmed. We then help you collect genuine reviews from your customers.",
        es: "Solo paga por las reseñas que gestionamos una vez confirmada su eliminación. Después le ayudamos a obtener reseñas auténticas de sus clientes.",
      }),
    },
  ];

  return (
    <div className="bg-[#F5F8FC] text-[#060D1F]">
      <section className="brand-dark relative isolate overflow-hidden bg-[#060D1F] text-[#F5F8FC]">
        <BrandHeroBackdrop />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 md:pb-20 md:pt-20">
          <p className="text-[11px] font-semibold uppercase tracking-[.3em] text-[#29C3FF]">
            {tx({
              fr: "TAKATAK REVIEW · AUDIT GRATUIT",
              en: "TAKATAK REVIEW · FREE AUDIT",
              es: "TAKATAK REVIEW · AUDITORÍA GRATUITA",
            })}
          </p>
          <h1 className="mt-5 max-w-4xl text-balance text-4xl font-extrabold leading-[1.06] tracking-[-.035em] sm:text-6xl">
            {tx({
              fr: "Votre note Google, vos problèmes, vos actions. Tout de suite.",
              en: "Your Google rating and what to do about it, right now.",
              es: "Su calificación en Google y qué hacer para mejorarla, ahora mismo.",
            })}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[#B8C4D3]">
            {tx({
              fr: "Mettez le nom de votre compagnie : pop, vos résultats en direct. Score de réputation, note et avis Google, ce qui vous coûte des clients et quoi faire — maintenant, pas après un formulaire.",
              en: "Enter your business name to see your reputation score, Google rating and reviews. Find out what may be costing you customers and what you can do today.",
              es: "Escriba el nombre de su empresa para ver su puntuación de reputación, su calificación y sus reseñas de Google. Descubra qué le puede estar costando clientes y qué hacer hoy.",
            })}
          </p>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-5 text-xs text-[#D8E2EE]">
            <li>
              {tx({
                fr: "Résultats immédiats, sans courriel ni compte",
                en: "Instant results without an email address or account",
                es: "Resultados al instante sin correo electrónico ni cuenta",
              })}
            </li>
            <li>
              {tx({
                fr: "Vous payez seulement après un retrait confirmé",
                en: "Pay only after removal is confirmed",
                es: "Pague solo tras la eliminación confirmada",
              })}
            </li>
            <li>
              {tx({
                fr: "Aucun retrait garanti : Google décide",
                en: "Google decides. Removal is never guaranteed.",
                es: "Google decide. No se garantiza la eliminación.",
              })}
            </li>
          </ul>
          {instant}
        </div>
      </section>

      <div className="bg-[#060D1F] pb-14">
        <PremiumMediaBand
          photo="/media/product/shot-reviews.webp"
          alt={tx({
            fr: "Aperçu des avis TAKATAK",
            en: "TAKATAK reviews preview",
            es: "Vista previa de las reseñas en TAKATAK",
          })}
          videoKey="reviews"
          chip={tx({
            fr: "Résultats immédiats · sans courriel · aucun retrait garanti",
            en: "Instant results · No email needed · Removal is never guaranteed",
            es: "Resultados al instante · Sin correo electrónico · Sin garantía de eliminación",
          })}
        />
      </div>

      <section
        id="audit-detaille"
        className="mx-auto grid max-w-7xl scroll-mt-24 gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[.85fr_1.15fr] lg:gap-16"
      >
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">
            {tx({
              fr: "Vous voulez qu’on travaille vos avis négatifs?",
              en: "Need help with negative reviews?",
              es: "¿Necesita ayuda con las reseñas negativas?",
            })}
          </h2>
          <div className="mt-8 grid gap-6">
            {steps.map((step) => (
              <div key={step.title} className="flex gap-4">
                <span
                  aria-hidden
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#1565D8]"
                >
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
            {tx({
              fr: "Un avis d’expérience réelle, même dur, reste presque toujours en ligne : on vous le dira dans le rapport au lieu de vous vendre un retrait impossible. Pour ceux-là, la réponse publique soignée et plus de vrais avis de clients satisfaits font le travail.",
              en: "Reviews based on real experiences usually stay online, even when they are harsh. We’ll tell you when removal is unlikely. A thoughtful public reply and more genuine customer reviews can help.",
              es: "Las reseñas basadas en experiencias reales suelen permanecer en línea, aunque sean duras. Le diremos cuándo es poco probable que se eliminen. Una respuesta pública cuidadosa y más reseñas auténticas de clientes pueden ayudar.",
            })}
          </p>
        </div>
        {detail}
      </section>
    </div>
  );
}
