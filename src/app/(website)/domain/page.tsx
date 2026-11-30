import type { Metadata } from "next";

import { CategorySalesPage } from "@/components/website/premium/CategorySalesPage";

export const metadata: Metadata = {
  title: "Noms de domaine · Domain names",
  description: "Enregistrez votre .ca, .com, .net ou .org : DNS, courriel d’entreprise et renouvellements pris en charge par l’équipe TAKATAK.",
  alternates: { canonical: "/domain" },
};

// Core category 01 sales page (src/lib/website/core-categories.ts).
export default function DomainPage() {
  return <CategorySalesPage categoryKey="domains" />;
}
