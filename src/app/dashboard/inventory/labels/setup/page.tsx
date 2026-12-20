import Link from "next/link";
import { ModuleHeader } from "@/components/saas/module-header";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay } from "@/lib/dashboard/account-language";
export const dynamic = "force-dynamic";
export default async function InventoryRetailSetupPage() {
  const say = await accountSay();
  await requireWorkspacePermission(
    "view_inventory",
    "/dashboard/inventory/labels/setup",
  );
  const steps = [
    [
      "1. List the products you will sell",
      "Each honey type and jar size needs its own product number. Start with the real sizes and recipes you intend to sell. Add them in Inventory; use stock adjustments for physical quantities.",
    ],
    [
      "2. Register MIEL AISSA with GS1 Canada",
      "Use the legal business details and choose enough licensed numbers for those variants. GS1 Canada lists one barcode at C$26.25/year (gross revenue below C$250,000) or ten at C$157.50/year (below C$500,000). Confirm eligibility, tax and renewal terms at signup. TAKATAK does not invent GS1 product numbers.",
    ],
    [
      "3. Assign the numbers to the products",
      "Enter each assigned UPC/EAN into its Inventory record. The label studio checks its check digit and prints the barcode. One jar variant keeps the same product number when sold through different merchants.",
    ],
    [
      "4. Finish and print the wrap label",
      "Measure the jar circumference and usable straight-sided height. Enter bilingual product information, business details, verified origin wording and any required grade, colour or Nutrition Facts panel. Download a sheet or roll PDF at the exact millimetre size. Print at Actual size / 100%, apply smoothly and keep the barcode off the seam.",
    ],
    [
      "5. Scan the applied label",
      "Set your scanner to USB keyboard mode with UPC-A, EAN-13 and Code 39 enabled. Scan in the label studio’s verification field. A matching number confirms decoding; professional barcode verification checks print quality on the finished jar.",
    ],
    [
      "6. Have each retailer list the product",
      "Give the buyer the assigned number, product data and a finished sample. The retailer must approve the supplier/product and load its own checkout catalog and price. Verify that the retailer can scan the barcode before first delivery. A scannable barcode alone does not create a retailer listing.",
    ],
  ];
  return (
    <div className="space-y-6">
      <ModuleHeader
        title={say("From jar to checkout")}
        description={say("Your own TAKATAK inventory and label system, with standard retail product identifiers.")}
      />
      <Link
        href="/dashboard/inventory/labels"
        className="text-sm font-medium text-blue-700 underline"
      >
        {say("Retour au studio d’étiquettes · Back to label studio")}
      </Link>
      <section className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-5">
        <h2 className="font-bold text-[#0B1B3D]">
          {say("Vendre au Québec : dossier des exigences · Selling in Québec: requirements file")}
        </h2>
        <p className="text-sm leading-6 text-slate-700">
          {say("Permis selon les activités, salubrité, étiquette en français, poids net, nutrition et traçabilité doivent être examinés avec les pièces de l’entreprise. Le code-barres et l’admission en magasin ont leur propre processus. Le studio permet de référencer ces vérifications par produit. · Permits by activity, food safety, French labelling, net weight, nutrition and traceability must be reviewed with the business’s documents. Barcodes and store listing have their own process. The studio lets you reference these checks per product.")}
        </p>
        <Link
          href="/dashboard/inventory/quebec"
          className="inline-block text-sm text-blue-700 underline"
        >
          {say("Ouvrir le dossier Québec et ses sources officielles · Open the Québec file and its official sources")}
        </Link>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        {steps.map(([title, text]) => (
          <section
            key={title}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="font-bold text-[#0B1B3D]">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">{text}</p>
          </section>
        ))}
      </div>
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-[#0B1B3D]">
          {say("Référence du pot hexagonal MIEL AISSA · MIEL AISSA hexagonal jar reference")}
        </h2>
        <p className="text-sm leading-6 text-slate-600">
          {say("La capture Alibaba fournie montre un pot hexagonal transparent annoncé à 288 mL, avec un couvercle doré. Elle ne donne aucune dimension d’étiquette utilisable. Mesurez le tour des six faces à la hauteur de l’étiquette, la largeur d’une face plane sans les coins arrondis et la hauteur droite entre l’épaule et la base. La capacité n’est pas le poids net du miel : pesez le vrai remplissage avant d’entrer la quantité de vente. · The supplied Alibaba screenshot shows a clear hexagonal jar advertised as 288 mL with a gold-coloured lid. It gives no usable label dimensions. Measure around all six sides at label height, the width of one flat glass face excluding rounded corners, and the straight-sided label height between shoulder and base. Capacity is not the honey’s net weight; weigh the actual fill before entering the retail quantity.")}
        </p>
        <p className="text-sm leading-6 text-slate-600">
          {say("Choisissez « Pot hexagonal » dans le studio d’étiquettes et entrez la face plane mesurée. Le studio refuse un code-barres plus large que cette face, marges blanches et jeu d’application compris. Centrez-le sur une face plane à la pose ; gardez barres et marges loin des coins et des joints. Vérifiez d’abord l’impression papier à 100 %, puis l’étiquette adhésive posée sur le pot fini. Ne calculez pas le périmètre à partir de six largeurs planes : les coins arrondis prennent aussi de la place. · Choose Hexagonal jar in the label studio and enter the measured flat face. The studio rejects a barcode wider than that face, including its white space and application allowance. Centre it on a flat face when applying; keep all bars and white space off corners and seams. First check a paper wrap printed at 100% size, then verify the adhesive label applied to the finished jar. Do not derive the perimeter from six flat widths: the rounded corners also take space.")}
        </p>
        <p className="text-sm leading-6 text-slate-600">
          {say("Demandez au fournisseur un dessin coté, la largeur utile de la face plane et la hauteur d’étiquette, si 288 mL est la capacité à ras bord ou utile, et une soumission pour pots et couvercles livrés à H1S 1M4. Le petit prix de la capture d’écran n’est pas une soumission livrée vérifiée. Choisissez le papier d’étiquette et l’applicateur une fois les mesures du pot confirmées. · Ask the supplier for a dimensioned drawing, usable flat-face width and label height, whether 288 mL is brimful or working capacity, and a quote for jars plus lids delivered to H1S 1M4. The screenshot’s small displayed price is not a verified delivered quote. Select label stock and any applicator after the jar measurements are confirmed.")}
        </p>
        <a
          className="inline-block text-sm text-blue-700 underline"
          href="https://gs1.se/en/guides/how-to-guides/position-the-barcode-correctly/"
          target="_blank"
          rel="noreferrer"
        >
          {say("Conseil GS1 : gardez les codes-barres loin des coins et des joints · GS1 guidance: keep barcodes off corners and seams")}
        </a>
      </section>
      <div className="flex flex-wrap gap-4 text-sm text-blue-700 underline">
        <a
          href="https://gs1ca.org/small-business/"
          target="_blank"
          rel="noreferrer"
        >
          {say("Inscription et frais GS1 Canada · GS1 Canada registration and fees")}
        </a>
        <a
          href="https://gs1ca.org/barcode-scan-verification/"
          target="_blank"
          rel="noreferrer"
        >
          {say("Vérification d’impression des codes-barres · Barcode print verification")}
        </a>
        <a
          href="https://inspection.canada.ca/en/food-labels/labelling/industry/honey"
          target="_blank"
          rel="noreferrer"
        >
          {say("Exigences canadiennes d’étiquetage du miel · Canadian honey label requirements")}
        </a>
      </div>
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold">{say("Liste d’équipement à petit prix · Low-cost equipment shortlist")}</h2>
        <p className="text-sm text-slate-600">
          {say("Prices checked October 20, 2026, in CAD before tax, shipping, labels and replacement ink/toner. Recheck price, stock, Québec delivery and return terms before buying. These options are based on product specifications. Confirm compatibility before buying.")}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {["Equipment", "Observed price", "Best use", "Tradeoff"].map(
                  (h) => (
                    <th className="border-b p-3" key={h}>
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-3">
                  <a
                    className="text-blue-700 underline"
                    href="https://www.walmart.ca/en/ip/Aofa-Wireless-Code-Scanner-Rechargeable-Long-Scanning-Distance-Automatic-Induction-Labor-saving-Grip-Comfortable-High-Precise-ABS-Wired-High-sensitiv/11V8A9KG86GR"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {say("Aofa USB plug-and-play scanner variant")}
                  </a>
                </td>
                <td className="whitespace-nowrap p-3">$24.99</td>
                <td className="p-3">{say("Plus bas prix vérifié d’un lecteur neuf · Lowest new scanner price verified")}</td>
                <td className="p-3">
                  {say("Select the USB variant; the default Bluetooth version costs more. Marketplace shipment from China; verify keyboard mode, barcode support, returns and Québec delivery.")}
                </td>
              </tr>
              <tr>
                <td className="p-3">
                  <a
                    className="text-blue-700 underline"
                    href="https://www.walmart.ca/en/ip/Barcode-Scanner-U20-2D-USB-Wired-Handheld-Reader-Image-Sensor-Supports-Paper-Screen-Codes-80-Meters-Connection-Easy-Set-Up-Supermarket-Inventory-Mana/3EU5LXKQFA3N"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {say("U20 USB/2.4 GHz 2D scanner")}
                  </a>
                </td>
                <td className="whitespace-nowrap p-3">$36.32</td>
                <td className="p-3">{say("Lecture à petit prix sur papier ou écran · Low-cost paper/screen scanning")}</td>
                <td className="p-3">
                  {say("Vendeur de place de marché ; confirmez le mode clavier USB et la prise en charge UPC/EAN. Aucun avis affiché lors de la vérification. · Marketplace seller; confirm USB keyboard mode and UPC/EAN support. No reviews shown when checked.")}
                </td>
              </tr>
              <tr>
                <td className="p-3">
                  <a
                    className="text-blue-700 underline"
                    href="https://www.staples.ca/products/24501714-en-canon-pixma-tr4720-wireless-all-in-one-printer-black"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {say("Canon PIXMA TR4720")}
                  </a>
                </td>
                <td className="whitespace-nowrap p-3">$79.99</td>
                <td className="p-3">{say("Peu de frais au départ, étiquettes couleur en feuilles · Low upfront cost, colour sheet labels")}</td>
                <td className="p-3">
                  {say("Les recharges d’encre et la résistance à l’eau comptent. Utilisez un papier d’étiquette compatible jet d’encre et vérifiez l’étiquette finie. · Ink refills and water resistance matter. Use compatible inkjet label stock and check the finished label.")}
                </td>
              </tr>
              <tr>
                <td className="p-3">
                  <a
                    className="text-blue-700 underline"
                    href="https://www.staples.ca/products/3082604-en-brother-hl-l2405w-home-office-ready-monochrome-laser-printer"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {say("Brother HL-L2405W")}
                  </a>
                </td>
                <td className="whitespace-nowrap p-3">$119.99</td>
                <td className="p-3">{say("Lots de feuilles adhésives noir et blanc · Black-and-white adhesive sheet batches")}</td>
                <td className="p-3">
                  {say("Utilisez un papier d’étiquette compatible laser. Coupez les feuilles complètes aux traits de coupe du PDF. · Use laser-compatible label stock. Cut full-sheet labels at the PDF crop marks.")}
                </td>
              </tr>
              <tr>
                <td className="p-3">
                  <a
                    className="text-blue-700 underline"
                    href="https://ca.munbyn.com/products/munbyn-rw403b-bluetooth-thermal-label-printer"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {say("MUNBYN RW403B")}
                  </a>
                </td>
                <td className="whitespace-nowrap p-3">$99.99</td>
                <td className="p-3">
                  {say("Étiquettes rapides noir et blanc en rouleau, 203 ppp · Quick black-and-white roll labels, 203 DPI")}
                </td>
                <td className="p-3">
                  {say("L’impression thermique directe peut pâlir à la chaleur et à la lumière. Confirmez une longueur d’étiquette et un support adaptés ; mieux pour des essais ou des étiquettes de courte durée que pour un emballage de longue conservation. · Direct thermal can fade with heat/light. Confirm a matching custom label length and media; better suited to trials/short-life labels than long shelf-life packaging.")}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="rounded-lg bg-blue-50 p-4 text-sm text-blue-900">
          {say("Coût supplémentaire le plus bas : réutilisez une imprimante adaptée que vous avez déjà. Le lecteur USB Aofa avec la Canon coûte 104,98 $ avant taxes et fournitures ; le lecteur USB Aofa avec la Brother coûte 144,98 $. Une imprimante à rouleau fait passer une longue étiquette dans le sens de la longueur : la hauteur de l’étiquette doit tenir sur la tête d’impression. Mesurez avant de commander le support. · Lowest additional cost: reuse a suitable printer you already own. The Aofa USB scanner plus Canon costs $104.98 before tax and supplies; Aofa USB scanner plus Brother costs $144.98. A roll printer feeds a long wrap lengthwise—the label height must fit across its printhead. Measure before ordering media.")}
        </p>
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600">
        <h2 className="font-bold text-slate-900">
          {say("Ce que vous pouvez faire sans service EDI mensuel · What you can do without a monthly EDI service")}
        </h2>
        <p className="mt-2">
          {say("Gérez vos produits et votre stock, créez et imprimez vos étiquettes, lisez vos numéros de produit et exportez une fiche produit pour le détaillant. Une connexion EDI n’est nécessaire que si le processus de commande ou d’expédition de l’acheteur l’exige ; ce n’est pas elle qui rend un code-barres UPC/EAN lisible. · Manage products and stock, generate and print your labels, scan your product numbers and export a retailer product sheet. An EDI connection is needed only if the buyer’s ordering/shipping process requires it; it is not what makes a UPC/EAN barcode readable.")}
        </p>
        <p className="mt-2">
          {say("Cette page n’a fait aucune inscription, aucun achat ni aucune soumission à un détaillant. L’inscription demande les vraies coordonnées de l’entreprise, l’admissibilité et l’accord aux conditions du fournisseur ; l’acceptation reste la décision du détaillant. · No registration, purchase or retailer submission has been made by this page. Registration requires the actual business contact details, eligibility and agreement to the provider’s terms; retailer acceptance remains the retailer’s decision.")}
        </p>
      </section>
    </div>
  );
}
