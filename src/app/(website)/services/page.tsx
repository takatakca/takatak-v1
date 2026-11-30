import type { Metadata } from "next";

import { ServicesIndexContent } from "@/components/website/pages/services-index-content";

export const metadata: Metadata = {
  title: "Tous les services · All services",
  description:
    "Tous les services TAKATAK : domaines, hébergement, sites web, applications, marketing, réseaux sociaux, visibilité locale, prospects, téléphonie, automatisation et pigistes.",
  alternates: { canonical: "/services" },
};

export default function ServicesIndexPage() {
  return <ServicesIndexContent />;
}
