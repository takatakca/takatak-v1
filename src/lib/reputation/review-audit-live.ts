/**
 * Audit avis instantané — logique pure (aucun secret, aucun réseau ici).
 *
 * Le visiteur met le nom de sa compagnie et voit ses résultats tout de
 * suite à l'écran : score, note, avis récents, problèmes, actions.
 * La route serveur (src/app/api/public/review-audit/route.ts) récupère la
 * fiche en direct — Google Places quand une clé serveur est configurée,
 * sinon l'annuaire public OpenStreetMap — puis passe la fiche normalisée
 * ici pour le score. Aucun courriel n'est requis avant les résultats.
 */

export type LiveAuditReview = {
  author: string;
  rating: number | null;
  text: string;
  relativeTime: string | null;
};

export type LiveAuditPlace = {
  source: "google_places" | "openstreetmap" | "google_search";
  name: string;
  address: string | null;
  category: string | null;
  rating: number | null;
  reviewCount: number | null;
  website: string | null;
  phone: string | null;
  googleMapsUri: string | null;
  businessStatus: string | null;
  hasHours: boolean;
  reviews: LiveAuditReview[];
};

export type LiveAuditResult = {
  score: number;
  scoreLabel: string;
  verdict: string;
  breakdown: { note: number; volume: number; avisRecents: number; fiche: number };
  problems: string[];
  actions: string[];
};

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

/** Normalise une réponse Google Places API (New) places:searchText. */
export function parseGooglePlaces(payload: unknown): LiveAuditPlace[] {
  const places = record(payload).places;
  if (!Array.isArray(places)) return [];
  return places.flatMap((raw) => {
    const place = record(raw);
    const name = str(record(place.displayName).text);
    if (!name) return [];
    const reviewsRaw = Array.isArray(place.reviews) ? place.reviews : [];
    const reviews = reviewsRaw.slice(0, 5).map((rawReview) => {
      const review = record(rawReview);
      return {
        author: str(record(review.authorAttribution).displayName) ?? "Client Google",
        rating: num(review.rating),
        text: str(record(review.text).text) ?? str(record(review.originalText).text) ?? "",
        relativeTime: str(review.relativePublishTimeDescription),
      };
    });
    return [
      {
        source: "google_places" as const,
        name,
        address: str(place.formattedAddress),
        category: str(record(place.primaryTypeDisplayName).text),
        rating: num(place.rating),
        reviewCount: num(place.userRatingCount),
        website: str(place.websiteUri),
        phone: str(place.nationalPhoneNumber),
        googleMapsUri: str(place.googleMapsUri),
        businessStatus: str(place.businessStatus),
        hasHours: Boolean(record(place.regularOpeningHours).weekdayDescriptions),
        reviews,
      },
    ];
  });
}

/** Normalise une réponse Nominatim (OpenStreetMap), source publique sans clé. */
export function parseOsmPlaces(payload: unknown): LiveAuditPlace[] {
  if (!Array.isArray(payload)) return [];
  return payload.flatMap((raw) => {
    const place = record(raw);
    const displayName = str(place.display_name);
    if (!displayName) return [];
    const extra = record(place.extratags);
    const address = record(place.address);
    const name =
      str(place.name) ?? displayName.split(",")[0]?.trim() ?? displayName;
    const city =
      str(address.city) ?? str(address.town) ?? str(address.village) ?? str(address.municipality);
    const street = [str(address.house_number), str(address.road)].filter(Boolean).join(" ");
    const fullAddress =
      [street || null, city, str(address.postcode)].filter(Boolean).join(", ") || displayName;
    return [
      {
        source: "openstreetmap" as const,
        name,
        address: fullAddress,
        category: str(place.type)?.replaceAll("_", " ") ?? str(place.class),
        rating: null,
        reviewCount: null,
        website: str(extra.website) ?? str(extra["contact:website"]),
        phone: str(extra.phone) ?? str(extra["contact:phone"]),
        googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${name} ${city ?? ""}`.trim(),
        )}`,
        businessStatus: null,
        hasHours: Boolean(str(extra.opening_hours)),
        reviews: [],
      },
    ];
  });
}

/** Normalise une réponse Photon (annuaire public OpenStreetMap, rapide). */
export function parsePhotonPlaces(payload: unknown): LiveAuditPlace[] {
  const features = record(payload).features;
  if (!Array.isArray(features)) return [];
  return features.flatMap((raw) => {
    const props = record(record(raw).properties);
    const name = str(props.name);
    if (!name || str(props.countrycode) !== "CA") return [];
    const street = [str(props.housenumber), str(props.street)].filter(Boolean).join(" ");
    const city = str(props.city) ?? str(props.locality);
    const address =
      [street || null, city, str(props.postcode)].filter(Boolean).join(", ") || city;
    return [
      {
        source: "openstreetmap" as const,
        name,
        address,
        category: str(props.osm_value)?.replaceAll("_", " ") ?? null,
        rating: null,
        reviewCount: null,
        website: null,
        phone: null,
        googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${name} ${address ?? ""}`.trim(),
        )}`,
        businessStatus: null,
        hasHours: false,
        reviews: [],
      },
    ];
  });
}

function frNumber(value: number): string {
  return value.toLocaleString("fr-CA");
}

function frRating(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

/** Score /100 + problèmes + actions, calculés seulement depuis la fiche. */
export function scoreLiveAudit(place: LiveAuditPlace): LiveAuditResult {
  const problems: string[] = [];
  const actions: string[] = [];

  const note = place.rating === null ? 0 : Math.round((place.rating / 5) * 40);
  const volume =
    place.reviewCount === null
      ? 0
      : Math.min(25, Math.round((Math.log10(place.reviewCount + 1) / 3) * 25));

  const rated = place.reviews.filter((review) => review.rating !== null);
  const negative = rated.filter((review) => (review.rating ?? 5) <= 2);
  const avisRecents =
    rated.length === 0 ? 8 : Math.round(20 * (1 - negative.length / rated.length));

  const fiche =
    (place.website ? 5 : 0) + (place.phone ? 5 : 0) + (place.hasHours ? 5 : 0);

  const hasGoogleData = place.rating !== null;
  const unknownFiche = place.source === "google_search";
  const score = hasGoogleData
    ? note + volume + avisRecents + fiche
    : unknownFiche
      ? 50
      : Math.round(((fiche + avisRecents) / 35) * 100);

  if (place.businessStatus && place.businessStatus !== "OPERATIONAL") {
    problems.push("Votre fiche Google n'est pas affichée comme ouverte et active.");
    actions.push("Réactivez la fiche et confirmez les heures d'ouverture dans Google.");
  }
  if (place.rating !== null && place.rating < 4) {
    problems.push(
      `Votre note de ${frRating(place.rating)}/5 est sous le seuil de 4,0 où les clients comparent avec le concurrent d'à côté.`,
    );
    actions.push(
      "Faites travailler les avis négatifs contestables (faux avis, concurrent, spam) — vous payez seulement après un retrait confirmé.",
    );
  } else if (place.rating !== null && place.rating < 4.5) {
    problems.push(
      `Votre note de ${frRating(place.rating)}/5 est correcte, mais un concurrent à 4,6+ passe devant vous dans les résultats.`,
    );
    actions.push("Générez de vrais avis de vos vrais clients, en continu, pour passer devant.");
  }
  if (place.reviewCount !== null && place.reviewCount < 50) {
    problems.push(
      `Seulement ${frNumber(place.reviewCount)} avis : chaque avis négatif pèse très lourd sur votre note.`,
    );
    actions.push("Demandez un avis à chaque client satisfait, au bon moment, avec un lien direct.");
  } else if (place.reviewCount !== null && place.reviewCount < 200) {
    problems.push(
      `${frNumber(place.reviewCount)} avis, c'est un début — les fiches qui dominent votre secteur en ont souvent plusieurs centaines.`,
    );
    actions.push("Mettez la demande d'avis en automatique après chaque vente ou service.");
  }
  if (negative.length > 0) {
    problems.push(
      `${negative.length} des ${rated.length} avis récents affichés sont négatifs (1–2 étoiles) : c'est ce que le prochain client lit en premier.`,
    );
    actions.push(
      "Répondez publiquement à chaque avis négatif, calmement et vite — puis faites vérifier lesquels peuvent être travaillés pour un retrait.",
    );
  }
  if (!unknownFiche && !place.website) {
    problems.push(
      place.source === "google_places"
        ? "Aucun site web sur votre fiche Google : le client qui veut vous choisir ne trouve pas où cliquer."
        : "Site web introuvable dans l'annuaire public : si Google ne l'affiche pas non plus, le client ne trouve pas où cliquer.",
    );
    actions.push("Ajoutez votre site web (ou une page de commande) directement sur la fiche Google.");
  }
  if (!unknownFiche && !place.phone) {
    problems.push(
      place.source === "google_places"
        ? "Aucun numéro de téléphone sur votre fiche Google : les appels partent chez le concurrent."
        : "Téléphone introuvable dans l'annuaire public : vérifiez que le bon numéro est sur votre fiche Google.",
    );
    actions.push("Ajoutez le numéro que vous répondez vraiment, avec les heures.");
  }
  if (!unknownFiche && !place.hasHours) {
    problems.push(
      place.source === "google_places"
        ? "Vos heures d'ouverture ne sont pas affichées sur votre fiche Google."
        : "Heures d'ouverture introuvables dans l'annuaire public : vérifiez qu'elles sont publiées sur Google.",
    );
    actions.push("Publiez vos heures, jours fériés inclus, pour ne pas perdre les clients du soir et du week-end.");
  }
  if (unknownFiche) {
    actions.push(
      "Vérifiez sur votre fiche Google ci-dessous : site web, téléphone et heures doivent y être, sinon les clients partent chez le concurrent.",
    );
  }
  if (!hasGoogleData) {
    problems.push(
      place.source === "google_search"
        ? "Votre fiche Google exacte s'ouvre ci-dessous, mais sa note et ses avis ne sont pas encore branchés à cet audit automatique."
        : "Votre entreprise est trouvée dans l'annuaire public, mais sa note et ses avis Google ne sont pas encore branchés à cet audit.",
    );
    actions.push(
      "Ouvrez votre fiche Google ci-dessous pour voir votre note exacte, puis demandez l'audit détaillé des avis négatifs.",
    );
  }
  if (problems.length === 0) {
    problems.push("Aucun problème majeur détecté sur la fiche : note, volume et informations tiennent la route.");
    actions.push("Protégez l'avance : avis frais en continu et réponses publiques à chaque avis.");
  }

  const verdict = unknownFiche
    ? "Votre fiche Google en direct, ci-dessous — voici votre audit de départ, tout de suite."
    : !hasGoogleData
      ? "Fiche trouvée — voici ce qui cloche déjà, tout de suite."
    : score >= 80
      ? "Fiche forte. Il reste à protéger l'avance."
      : score >= 60
        ? "Fiche correcte, mais des clients partent chez le concurrent."
        : score >= 40
          ? "Votre fiche vous coûte des clients chaque semaine."
          : "Urgence réputation : votre fiche repousse les clients.";

  return {
    score,
    scoreLabel: hasGoogleData ? "Score de réputation" : unknownFiche ? "Score de départ" : "Score de fiche",
    verdict,
    breakdown: { note, volume, avisRecents, fiche },
    problems,
    actions,
  };
}
