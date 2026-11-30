import type { Metadata } from "next";
import { MonitoringLanding } from "@/components/monitoring/landing";
import { monitoringBillingEnabled } from "@/lib/monitoring/billing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Surveillance de site web · Website monitoring",
  description: "Vérification de la disponibilité de votre site, alertes de panne confirmées et rapports mensuels. Un ajout TAKATAK : un seul compte, une seule facturation.",
  alternates: { canonical: "/monitoring" },
};
export default function MonitoringLandingPage() {
  return <MonitoringLanding enrollmentOpen={monitoringBillingEnabled()} />;
}
