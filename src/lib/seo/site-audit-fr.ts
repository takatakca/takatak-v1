// French for the site audit (src/lib/seo/site-audit.ts), applied when the result is
// shown to a French account. The audit engine, its saved history and its PDF keep
// the English source text; this file only changes what the screen says.

/** Check names, by check id. */
export const AUDIT_CHECK_LABEL_FR: Record<string, string> = {
  status: "La page se charge",
  https: "Sécurisée (HTTPS)",
  speed: "Temps de réponse du serveur",
  title: "Balise de titre",
  description: "Méta-description",
  h1: "Un seul titre H1",
  h2: "Titres de section (H2)",
  indexable: "Indexable par Google",
  canonical: "Adresse canonique",
  viewport: "Affichage mobile (viewport)",
  lang: "Langue déclarée",
  alt: "Texte de remplacement des images",
  content: "Quantité de contenu",
  social: "Aperçu de partage social",
  schema: "Données structurées",
  favicon: "Icône du site (favicon)",
  robots: "robots.txt",
  sitemap: "Plan du site XML",
  size: "Poids de la page",
};

/** Status chips: pass / improve / fix. */
export const AUDIT_STATUS_FR = { pass: "Réussi", warn: "À améliorer", fail: "À corriger" } as const;

// Detail and error sentences: [English pattern, French replacement]. Numbers,
// hosts and paths are kept from the English text.
const PATTERNS: Array<[RegExp, string]> = [
  [/^Responded with HTTP (\d+)\.$/, "Réponse HTTP $1."],
  [/^Served over HTTPS\.$/, "Servie en HTTPS."],
  [/^Served over plain HTTP\. Install SSL and redirect to HTTPS\.$/, "Servie en HTTP simple. Installez un certificat SSL et redirigez vers HTTPS."],
  [/^(\d+) ms including redirects\. Aim for under 1\.5 s\.$/, "$1 ms, redirections comprises. Visez moins de 1,5 s."],
  [/^(\d+) ms including redirects\.$/, "$1 ms, redirections comprises."],
  [/^Missing <title>\. This is the headline shown on Google\.$/, "Balise <title> absente. C’est le titre affiché dans Google."],
  [/^(\d+) characters\. Aim for 20–65\.$/, "$1 caractères. Visez 20 à 65."],
  [/^(\d+) characters\. Aim for 70–160\.$/, "$1 caractères. Visez 70 à 160."],
  [/^(\d+) characters\.$/, "$1 caractères."],
  [/^Missing\. Google will improvise the snippet\.$/, "Absente. Google improvisera l’extrait."],
  [/^No H1 found\.$/, "Aucun titre H1 trouvé."],
  [/^(\d+) H1 tags found\. Use exactly one\.$/, "$1 titres H1 trouvés. N’en gardez qu’un."],
  [/^(\d+) H2 headings\.$/, "$1 titres H2."],
  [/^No H2 headings\. Structure content into sections\.$/, "Aucun titre H2. Divisez le contenu en sections."],
  [/^Page is marked noindex — it will not appear in search\.$/, "La page est marquée noindex : elle n’apparaîtra pas dans la recherche."],
  [/^No noindex directive\.$/, "Aucune directive noindex."],
  [/^No canonical link\. Add one to avoid duplicate-content issues\.$/, "Aucun lien canonique. Ajoutez-en un pour éviter le contenu en double."],
  [/^Viewport meta tag present\.$/, "Balise meta viewport présente."],
  [/^Missing viewport meta tag\. The page will not scale on phones\.$/, "Balise meta viewport absente. La page ne s’adaptera pas aux téléphones."],
  [/^No lang attribute on <html>\.$/, "Aucun attribut lang sur <html>."],
  [/^All (\d+) images have alt text\.$/, "Les $1 images ont un texte de remplacement."],
  [/^No images on the page\.$/, "Aucune image sur la page."],
  [/^(\d+) of (\d+) images have no alt attribute\.$/, "$1 image(s) sur $2 n’ont pas d’attribut alt."],
  [/^(\d+) words\. Thin pages rarely rank; aim for 300\+\.$/, "$1 mots. Les pages trop courtes se classent rarement ; visez plus de 300."],
  [/^(\d+) words\.$/, "$1 mots."],
  [/^Open Graph title and image set\.$/, "Titre et image Open Graph en place."],
  [/^Missing og:title or og:image\. Shares on Facebook\/LinkedIn look bare\.$/, "og:title ou og:image absent. Les partages sur Facebook ou LinkedIn paraissent vides."],
  [/^(\d+) JSON-LD block\(s\)\.$/, "$1 bloc(s) JSON-LD."],
  [/^No JSON-LD\. Add LocalBusiness schema for rich results\.$/, "Aucun JSON-LD. Ajoutez le schéma LocalBusiness pour les résultats enrichis."],
  [/^Icon link present\.$/, "Lien d’icône présent."],
  [/^No favicon link found\.$/, "Aucun lien d’icône trouvé."],
  [/^No robots\.txt found\.$/, "Aucun robots.txt trouvé."],
  [/^robots\.txt blocks all crawlers \(Disallow: \/\)\.$/, "robots.txt bloque tous les robots (Disallow: /)."],
  [/^robots\.txt found and allows crawling\.$/, "robots.txt trouvé ; il permet l’exploration."],
  [/^Found at (.+)\.$/, "Trouvé à $1."],
  [/^No valid XML sitemap found\. Submit one in Search Console\.$/, "Aucun plan du site XML valide. Soumettez-en un dans Search Console."],
  [/^HTML is over 1\.5 MB; only the first part was audited\.$/, "Le HTML dépasse 1,5 Mo ; seule la première partie a été analysée."],
  // Errors
  [/^Enter a website address\.$/, "Entrez l’adresse d’un site."],
  [/^That address is too long\.$/, "Cette adresse est trop longue."],
  [/^That does not look like a valid website address\.$/, "Cette adresse ne semble pas valide."],
  [/^Only http and https websites can be audited\.$/, "Seuls les sites http et https peuvent être analysés."],
  [/^Addresses with credentials are not allowed\.$/, "Les adresses contenant des identifiants ne sont pas permises."],
  [/^Only standard web ports \(80\/443\) can be audited\.$/, "Seuls les ports Web standards (80/443) peuvent être analysés."],
  [/^Enter a public website domain\.$/, "Entrez le domaine public d’un site."],
  [/^Private network addresses cannot be audited\.$/, "Les adresses de réseau privé ne peuvent pas être analysées."],
  [/^Could not resolve (.+)\. Check the domain and DNS\.$/, "Impossible de trouver $1. Vérifiez le domaine et le DNS."],
  [/^That domain resolves to a private network address and cannot be audited\.$/, "Ce domaine pointe vers une adresse de réseau privé et ne peut pas être analysé."],
  [/^(.+) did not respond within 10 seconds\.$/, "$1 n’a pas répondu en 10 secondes."],
  [/^Could not connect to (.+)\.$/, "Connexion impossible à $1."],
  [/^(.+) stopped responding while sending the page\.$/, "$1 a cessé de répondre pendant l’envoi de la page."],
  [/^Too many redirects\.$/, "Trop de redirections."],
  [/^The address returned (.+), not a web page\.$/, "L’adresse a renvoyé $1, pas une page Web."],
  [/^The audit could not be completed\. Try again in a moment\.$/, "L’analyse n’a pas pu se terminer. Réessayez dans un instant."],
  [/^Sign in to run a site audit\.$/, "Connectez-vous pour lancer l’analyse d’un site."],
];

/** An audit detail or error sentence in French; unknown text is kept as is. */
export function frenchAuditText(text: string): string {
  for (const [pattern, french] of PATTERNS) {
    if (pattern.test(text)) return text.replace(pattern, french);
  }
  return text;
}
