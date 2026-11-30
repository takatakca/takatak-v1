import type { Metadata } from "next";

import { PrivacyManagerView } from "@/components/website/privacy/PrivacyManagerView";

export const metadata: Metadata = {
  title: "Confidentialité · Privacy manager",
  description:
    "Consultez les données que TAKATAK recueille (domaines, hébergement, place de marché, QMAPS, FLEXS, outils IA, avis) et exercez vos droits sur vos renseignements personnels.",
  alternates: { canonical: "/privacy-manager" },
};

export default function PrivacyManagerPage() {
  return <PrivacyManagerView />;
}
