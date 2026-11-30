// French for the words of the billing domain search on /checkout (Upmind
// `upm-dac`). The widget has no language option: its words are English in its
// code, and its prices are written the English way ("CA$227.88"). The amounts
// are the billing catalog's and never change here.

const WORDS: Record<string, string> = {
  Search: "Rechercher",
  Available: "Disponible",
  Taken: "Déjà pris",
  "Taken – but can be transferred if you're the owner": "Déjà pris : vous pouvez le transférer si vous en êtes le propriétaire",
  "Register domain": "Enregistrer ce domaine",
  "Transfer domain": "Transférer ce domaine",
  "/ Year": "/ an",
  "Load more": "Voir plus de domaines",
  "No available domains!": "Aucun domaine disponible.",
  "Your search returned 0 results. Please try again.": "Aucun résultat. Essayez un autre nom.",
  "Oops, something went wrong!": "Oups, une erreur est survenue.",
  "An error occurred while fetching the domain availability.": "La disponibilité du domaine n’a pas pu être vérifiée. Réessayez.",
  "Try again": "Réessayer",
  Cancel: "Annuler",
};

/** The search box hint, in French. */
export const DAC_PLACEHOLDERS_FR: Record<string, string> = {
  "Search...": "Votre nom de domaine, ex. monresto",
};

/** "CA$1,234.56" → "1 234,56 $" (same amount, written the Québec way). */
export function frenchCadPrice(price: string): string | null {
  const match = /^CA\$(\d{1,3}(?:,\d{3})*|\d+)\.(\d{2})$/.exec(price.trim());
  if (!match) return null;
  return `${match[1].replace(/,/g, " ")},${match[2]} $`;
}

/** French for one text of the domain search, or null when it is not a widget word. */
export function frenchDacText(text: string): string | null {
  const trimmed = text.trim();
  if (WORDS[trimmed]) return WORDS[trimmed];
  const price = frenchCadPrice(trimmed);
  if (price) return price;
  const years = /^\/ (\d+) years$/.exec(trimmed);
  if (years) return `/ ${years[1]} ans`;
  const renews = /^\(Renews at (.+)\)$/.exec(trimmed);
  if (renews) return `(Renouvellement : ${frenchCadPrice(renews[1]) ?? renews[1]})`;
  return null;
}
