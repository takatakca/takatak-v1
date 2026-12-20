import type { Metadata } from "next";
import { headers } from "next/headers";
import { HOME_LANGUAGE_HEADER, serverUiLanguage } from "@/lib/website/home-seo";
import { ReviewAuditForm } from "@/components/reputation/website/review-audit-form";
import { ReviewAuditInstant } from "@/components/reputation/website/review-audit-instant";
import { AuditLayout } from "./audit-layout";

export async function generateMetadata(): Promise<Metadata> {
  const language = serverUiLanguage((await headers()).get(HOME_LANGUAGE_HEADER));
  const copy = {
    fr: {
      title: "Audit gratuit de vos avis Google",
      description:
        "Mettez le nom de votre compagnie, voyez vos résultats tout de suite : score de réputation, note et avis Google en direct, problèmes détectés et actions à faire. Aucun courriel, aucun compte, aucune attente.",
    },
    en: {
      title: "Free Google review audit",
      description:
        "Enter your business name to see your reputation score, Google reviews and recommended actions. No email or account needed.",
    },
    es: {
      title: "Auditoría gratuita de reseñas de Google",
      description:
        "Escriba el nombre de su empresa para ver su puntuación de reputación, reseñas de Google y recomendaciones. No necesita correo electrónico ni cuenta.",
    },
  };
  return { ...copy[language], alternates: { canonical: "/audit" } };
}

export default function ReviewAuditPage() {
  return <AuditLayout instant={<ReviewAuditInstant />} detail={<ReviewAuditForm />} />;
}
