import type { Metadata } from "next";

import { CategorySalesPage } from "@/components/website/premium/CategorySalesPage";

export const metadata: Metadata = {
  title: "Hébergement web · Web hosting",
  description: "Hébergement géré avec SSL gratuit, sauvegardes quotidiennes, courriel d’entreprise et cPanel, soutenu par une équipe au Canada.",
  alternates: { canonical: "/hosting" },
};

// Core category 02 sales page (src/lib/website/core-categories.ts). "Choose my
// plan" goes to /checkout, which sends visitors to sign in first.
export default function HostingPage() {
  return <CategorySalesPage categoryKey="hosting" />;
}
