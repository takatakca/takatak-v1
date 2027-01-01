import Link from "next/link";
import { CitationCard } from "@/components/local-listings/citation-card";
import { LocalListingsEmptyState } from "@/components/local-listings/local-listings-empty-state";
import { LocalListingsHeader } from "@/components/local-listings/local-listings-header";
import { LocalSourceBanner } from "@/components/local-listings/source-banner";
import { getListingCitationsData } from "@/lib/local-listings/local-listings-data";
import { citationPriority } from "@/lib/local-listings/quality";
import { exportCitationFixesCsv } from "@/lib/local-listings/quality-export";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function CitationsPage() {
  const say = await accountSay();
  const data = await getListingCitationsData();
  const citations = [...data.citations].sort((a, b) => citationPriority(b) - citationPriority(a));
  const toFix = citations.filter((c) => citationPriority(c) > 0).length;
  return (
    <div className="space-y-5">
      <LocalListingsHeader
        title={say("Citations")}
        subtitle={say("Le nom, l’adresse et le téléphone de votre entreprise dans chaque annuaire, vérifiés par l’équipe TAKATAK. · Your business name, address and phone on each directory, checked by the TAKATAK team.")}
      />
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-4" aria-label={say("Outil d’audit des citations · Citation audit tool")}>
        <h2 className="text-base font-semibold text-slate-900">{say("Audit des citations locales · Local Citation Audit")}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {say("Comparez vos informations d’entreprise à votre propre CSV de citations d’annuaires. Repérez les téléphones, adresses et sites qui ne concordent pas ; téléchargez un rapport de correction. Les annuaires externes ne sont ni parcourus ni modifiés. · Compare business details against your own CSV of directory citations. Identify mismatched phone numbers, addresses and websites; download a correction report. This does not scan or modify external directories.")}
        </p>
        <Link href="/dashboard/local-listings/citations/audit"
          className="mt-3 inline-flex rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
          {say("Auditer les citations fournies · Audit supplied citations")}
        </Link>
      </section>
      <LocalSourceBanner source={data.source} label={data.sourceLabel} />
      {toFix ? (
        <a
          className="inline-flex rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          href={`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + exportCitationFixesCsv(citations))}`}
          download="takatak-citations-to-fix.csv"
        >
          {say("Télécharger les citations à corriger (CSV) · Download citations to fix (CSV)")} ({toFix})
        </a>
      ) : null}
      {data.citations.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {citations.map((c) => <CitationCard key={c.id} citation={c} />)}
        </div>
      ) : (
        <LocalListingsEmptyState title={say("Aucune citation pour l’instant · No citations yet")} description={say("Les citations d’annuaires s’affichent ici. · Directory citations appear here.")} />
      )}
    </div>
  );
}
