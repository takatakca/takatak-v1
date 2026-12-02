import Link from "next/link";
import { ModuleHeader } from "@/components/saas/module-header";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import {
  QUEBEC_REQUIREMENTS_REVIEWED_ON,
  quebecRequirements,
  quebecSources,
} from "@/lib/inventory/quebec-requirements";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";
export default async function QuebecHoneyRequirementsPage() {
  const say = await accountSay();
  await requireWorkspacePermission(
    "view_inventory",
    "/dashboard/inventory/quebec",
  );
  return (
    <div className="space-y-6">
      <ModuleHeader
        title={say("Vendre du miel au Québec · Selling honey in Québec")}
        description={`Dossier de préparation MIEL AISSA — sources officielles consultées le ${QUEBEC_REQUIREMENTS_REVIEWED_ON}.`}
      />
      <div className="flex flex-wrap gap-4 text-sm text-blue-700 underline">
        <Link href="/dashboard/inventory/labels">
          {say("Studio d’étiquettes et suivi des pièces · Label studio and document tracking")}
        </Link>
        <a href="/inventory/MIEL-AISSA-requis-Quebec.pdf" download>
          {say("Télécharger le dossier PDF · Download the PDF file")}
        </a>
        <a href="/inventory/MIEL-AISSA-registres-Quebec.zip" download>
          {say("Télécharger les modèles de registres · Download the record templates")}
        </a>
      </div>
      <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
        <h2 className="font-bold">
          {say("Dossier MIEL AISSA : informations encore à confirmer · MIEL AISSA file: information still to confirm")}
        </h2>
        <p>
          {say("La marque, le site et l’adresse ont été fournis. L’exploitant légal, l’adresse complète et le lieu de conditionnement restent à vérifier. La mention « Produit du Québec » nécessite la preuve d’origine du miel. Le pot illustré est annoncé à 288 mL; ni le poids net ni les dimensions utiles de l’étiquette n’en découlent. · The brand, website and address were provided. The legal operator, full address and packing site remain to be checked. The “Product of Québec” claim needs proof of the honey’s origin. The jar shown is listed at 288 mL; neither the net weight nor the usable label size follows from that.")}
        </p>
        <p>
          {say("Préciser qui récolte et met en pots, s’il y a des ingrédients ajoutés, et les territoires de vente. Ces réponses déterminent les obligations applicables. Référencer les décisions dans le studio; ce suivi ne constitue ni un permis, ni une approbation de l’étiquette par une autorité. · State who harvests and jars, whether ingredients are added, and where it is sold. These answers set the obligations that apply. Reference the decisions in the studio; this tracking is neither a permit nor a label approval by an authority.")}
        </p>
      </section>
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-700">
        <h2 className="font-bold text-[#0B1B3D]">
          {say("Deux décisions nutritionnelles distinctes · Two separate nutrition decisions")}
        </h2>
        <p>
          {say("Le miel bénéficie d’une exemption du symbole nutritionnel frontal. Le tableau de la valeur nutritive doit toutefois être fourni, sauf exemption réellement applicable et documentée. Une dispense liée à certaines ventes directes ne s’étend pas automatiquement aux pots distribués dans plusieurs épiceries. · Honey is exempt from the front-of-package nutrition symbol. The Nutrition Facts table must still be provided, unless an exemption truly applies and is documented. An exemption for some direct sales does not automatically extend to jars sold in several grocery stores.")}
        </p>
        <p>
          {say("Sur le pot hexagonal, vérifier le tableau et le code-barres sur leurs faces planes respectives. Le tableau doit rester sur un espace continu; la dimension approuvée ne doit pas être réduite pour franchir un coin. Examiner aussi la taille réelle des caractères et tous les emplacements obligatoires sur le tirage posé à 100 %. · On the hexagonal jar, check the table and barcode on their own flat faces. The table must stay on one continuous area; the approved size must not be reduced to wrap a corner. Also check the real type size and every mandatory location on a print applied at 100%.")}
        </p>
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        {quebecRequirements.map((item) => (
          <section
            key={item.key}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
          >
            <p className="text-xs font-medium text-blue-800">{item.kind}</p>
            <h2 className="font-bold text-[#0B1B3D]">{item.title}</h2>
            <p className="text-sm leading-6 text-slate-700">{item.detail}</p>
            <p className="text-sm leading-6 text-slate-600">
              <strong>{say("Pièces à réunir : · Documents to gather:")}</strong> {item.evidence}
            </p>
            <ul className="space-y-2 text-sm text-blue-700 underline">
              {item.sources.map((key) => (
                <li key={key}>
                  <a
                    href={quebecSources[key].url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {quebecSources[key].title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-700">
        <h2 className="font-bold text-[#0B1B3D]">
          {say("Tenir les registres de traçabilité · Keep traceability records")}
        </h2>
        <p>
          {say("Les modèles à compléter couvrent les réceptions, les lots fabriqués, les livraisons professionnelles, les contrôles de poids et les retraits. Conserver les documents requis selon votre rôle; les règles RSAC prévoient notamment deux ans et une transmission normalement sous 24 heures sur demande. Les documents électroniques peuvent être hébergés ailleurs tout en restant accessibles au Canada. · The templates cover receipts, batches made, business deliveries, weight checks and recalls. Keep the documents your role requires; the SFCR rules notably set two years and delivery normally within 24 hours on request. Electronic documents can be stored elsewhere as long as they stay accessible in Canada.")}
        </p>
        <p>
          {say("Le journal actuel de stock affiche les 100 derniers mouvements. Il ne conserve pas à lui seul les fournisseurs, les destinataires ou les liens de transformation entre lots. Utiliser et archiver le registre externe complet; référencer son emplacement dans le dossier produit. Le lieu d’hébergement des renseignements personnels doit aussi être examiné selon les exigences québécoises applicables. · The current stock log shows the last 100 movements. On its own it does not keep suppliers, recipients or the links between batches. Use and archive the complete external record; reference where it is in the product file. Where personal information is stored must also be reviewed under the Québec requirements that apply.")}
        </p>
      </section>
    </div>
  );
}
