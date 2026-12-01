import { CitationAuditWorkbench } from "@/components/local-listings/citation-audit-workbench";
import { AccountText } from "@/components/dashboard/account-text";
import { getCitationReferenceProfiles } from "@/lib/local-listings/citation-reference-profiles";
import { getSavedCitationEvidence } from "@/lib/local-listings/citation-evidence-data";
import { LocalListingsHeader } from "@/components/local-listings/local-listings-header";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function CitationAuditPage() {
  const say = await accountSay();
  const [profiles, savedEvidence] = await Promise.all([
    getCitationReferenceProfiles(), getSavedCitationEvidence(),
  ]);
  return (
    <div className="space-y-5">
      <LocalListingsHeader
        title={say("Audit des citations locales · Local Citation Audit")}
        subtitle={<AccountText text="Comparez les mentions des annuaires avec le nom, l’adresse, le téléphone et le site de votre entreprise. · Check directory citation evidence against your business name, address, phone, and website." />}
        badges={[{ label: say("Comparaison CSV privée · Private CSV comparison") }, { label: say("Aucune analyse par un fournisseur · No provider scans") }]}
      />
      <CitationAuditWorkbench profiles={profiles} savedEvidence={savedEvidence} />
    </div>
  );
}
