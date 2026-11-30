import type { Metadata } from "next";

import { PricingPageContent } from "@/components/website/pages/pricing-page-content";

export const metadata: Metadata = {
  title: "Tarifs ($ CA) · Pricing (CAD)",
  description:
    "Tarifs clairs en dollars canadiens : domaines, hébergement, sites web, applications, image de marque, marketing, téléphonie, automatisation et design.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return <PricingPageContent />;
}
