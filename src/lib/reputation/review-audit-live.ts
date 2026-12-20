import type { UiLanguage } from "../website/i18n";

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
  photoName?: string | null;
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
export function parseGooglePlaces(payload: unknown, language: UiLanguage = "fr"): LiveAuditPlace[] {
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
        author:
          str(record(review.authorAttribution).displayName) ??
          { fr: "Client Google", en: "Google reviewer", es: "Usuario de Google" }[language],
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
        photoName: str(record(Array.isArray(place.photos)?place.photos[0]:null).name),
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
    const name = str(place.name) ?? displayName.split(",")[0]?.trim() ?? displayName;
    const city = str(address.city) ?? str(address.town) ?? str(address.village) ?? str(address.municipality);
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
    const address = [street || null, city, str(props.postcode)].filter(Boolean).join(", ") || city;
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

export function formatAuditRating(value: number, language: UiLanguage): string {
  return value.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Score /100 + problèmes + actions, calculés seulement depuis la fiche. */
export function scoreLiveAudit(place: LiveAuditPlace, language: UiLanguage = "fr"): LiveAuditResult {
  const tx = (copy: Record<UiLanguage, string>) => copy[language];
  const problems: string[] = [];
  const actions: string[] = [];

  const note = place.rating === null ? 0 : Math.round((place.rating / 5) * 40);
  const volume =
    place.reviewCount === null ? 0 : Math.min(25, Math.round((Math.log10(place.reviewCount + 1) / 3) * 25));

  const rated = place.reviews.filter((review) => review.rating !== null);
  const negative = rated.filter((review) => (review.rating ?? 5) <= 2);
  const avisRecents = rated.length === 0 ? 8 : Math.round(20 * (1 - negative.length / rated.length));

  const fiche = (place.website ? 5 : 0) + (place.phone ? 5 : 0) + (place.hasHours ? 5 : 0);

  const hasGoogleData = place.rating !== null;
  const unknownFiche = place.source === "google_search";
  const score = hasGoogleData
    ? note + volume + avisRecents + fiche
    : unknownFiche
      ? 50
      : Math.round(((fiche + avisRecents) / 35) * 100);

  if (place.businessStatus && place.businessStatus !== "OPERATIONAL") {
    problems.push(
      tx({
        fr: "Votre fiche Google n'est pas affichée comme ouverte et active.",
        en: "Your Google listing is not marked as open and active.",
        es: "Su ficha de Google no figura como abierta y activa.",
      }),
    );
    actions.push(
      tx({
        fr: "Réactivez la fiche et confirmez les heures d'ouverture dans Google.",
        en: "Reactivate the listing and confirm your opening hours on Google.",
        es: "Reactive la ficha y confirme su horario en Google.",
      }),
    );
  }
  if (place.rating !== null && place.rating < 4) {
    problems.push(
      tx({
        fr: `Votre note de ${formatAuditRating(place.rating, language)}/5 est sous le seuil de 4,0 où les clients comparent avec le concurrent d'à côté.`,
        en: `Your rating of ${formatAuditRating(place.rating, language)}/5 is below 4.0. Customers may compare it with nearby competitors.`,
        es: `Su calificación de ${formatAuditRating(place.rating, language)}/5 es inferior a 4,0. Sus clientes pueden compararla con la de negocios cercanos.`,
      }),
    );
    actions.push(
      tx({
        fr: "Faites travailler les avis négatifs contestables (faux avis, concurrent, spam) — vous payez seulement après un retrait confirmé.",
        en: "Check whether fake reviews, competitor reviews or spam can be challenged. Pay only after confirmed removal.",
        es: "Revise si puede impugnar reseñas falsas, de competidores o spam. Solo paga tras la eliminación confirmada.",
      }),
    );
  } else if (place.rating !== null && place.rating < 4.5) {
    problems.push(
      tx({
        fr: `Votre note de ${formatAuditRating(place.rating, language)}/5 est correcte, mais un concurrent à 4,6+ passe devant vous dans les résultats.`,
        en: `Your rating of ${formatAuditRating(place.rating, language)}/5 is solid, but competitors rated 4.6 or higher may stand out.`,
        es: `Su calificación de ${formatAuditRating(place.rating, language)}/5 es buena, pero pueden destacar los competidores con 4,6 o más.`,
      }),
    );
    actions.push(
      tx({
        fr: "Générez de vrais avis de vos vrais clients, en continu, pour passer devant.",
        en: "Keep asking real customers for genuine reviews.",
        es: "Siga pidiendo reseñas auténticas a sus clientes.",
      }),
    );
  }
  if (place.reviewCount !== null && place.reviewCount < 50) {
    problems.push(
      tx({
        fr: `Seulement ${place.reviewCount.toLocaleString(language)} avis : chaque avis négatif pèse très lourd sur votre note.`,
        en: `Google reviews: ${place.reviewCount.toLocaleString(language)}. With so few reviews, each negative one has a strong impact.`,
        es: `Reseñas de Google: ${place.reviewCount.toLocaleString(language)}. Con tan pocas reseñas, cada crítica negativa tiene mucho peso.`,
      }),
    );
    actions.push(
      tx({
        fr: "Demandez un avis à chaque client satisfait, au bon moment, avec un lien direct.",
        en: "Send customers a direct link to leave a review after their visit.",
        es: "Envíe a sus clientes un enlace directo para dejar una reseña después de su visita.",
      }),
    );
  } else if (place.reviewCount !== null && place.reviewCount < 200) {
    problems.push(
      tx({
        fr: `${place.reviewCount.toLocaleString(language)} avis, c'est un début — les fiches qui dominent votre secteur en ont souvent plusieurs centaines.`,
        en: `Google reviews: ${place.reviewCount.toLocaleString(language)}. Leading listings in your area often have several hundred.`,
        es: `Reseñas de Google: ${place.reviewCount.toLocaleString(language)}. Las fichas más destacadas suelen tener varios cientos.`,
      }),
    );
    actions.push(
      tx({
        fr: "Mettez la demande d'avis en automatique après chaque vente ou service.",
        en: "Automate review requests after each sale or service.",
        es: "Automatice las solicitudes de reseñas después de cada venta o servicio.",
      }),
    );
  }
  if (negative.length > 0) {
    problems.push(
      tx({
        fr: `${negative.length} des ${rated.length} avis récents affichés sont négatifs (1–2 étoiles) : c'est ce que le prochain client lit en premier.`,
        en: `Negative ratings (1–2 stars) among the recent reviews shown: ${negative.length} of ${rated.length}. Customers see these first.`,
        es: `Calificaciones negativas (1–2 estrellas) entre las reseñas recientes mostradas: ${negative.length} de ${rated.length}. Es lo primero que ven los clientes.`,
      }),
    );
    actions.push(
      tx({
        fr: "Répondez publiquement à chaque avis négatif, calmement et vite — puis faites vérifier lesquels peuvent être travaillés pour un retrait.",
        en: "Reply promptly and calmly in public, then check which reviews might qualify for removal.",
        es: "Responda en público con calma y rapidez. Luego compruebe qué reseñas podrían eliminarse.",
      }),
    );
  }
  if (!unknownFiche && !place.website) {
    problems.push(
      place.source === "google_places"
        ? tx({
            fr: "Aucun site web sur votre fiche Google : le client qui veut vous choisir ne trouve pas où cliquer.",
            en: "Your listing has no website link for customers to follow.",
            es: "Su ficha no tiene un enlace a su sitio web.",
          })
        : tx({
            fr: "Site web introuvable dans l'annuaire public : si Google ne l'affiche pas non plus, le client ne trouve pas où cliquer.",
            en: "The directory has no website link. Check that your Google listing includes one.",
            es: "El directorio no muestra su sitio web. Compruebe que figure en Google.",
          }),
    );
    actions.push(
      tx({
        fr: "Ajoutez votre site web (ou une page de commande) directement sur la fiche Google.",
        en: "Add your website or order page to your Google listing.",
        es: "Añada su sitio web o su página de pedidos a la ficha de Google.",
      }),
    );
  }
  if (!unknownFiche && !place.phone) {
    problems.push(
      place.source === "google_places"
        ? tx({
            fr: "Aucun numéro de téléphone sur votre fiche Google : les appels partent chez le concurrent.",
            en: "Your listing has no phone number for customers to call.",
            es: "Su ficha no tiene un número de teléfono para los clientes.",
          })
        : tx({
            fr: "Téléphone introuvable dans l'annuaire public : vérifiez que le bon numéro est sur votre fiche Google.",
            en: "The directory has no phone number. Check the number on your Google listing.",
            es: "El directorio no muestra su teléfono. Verifique el número en su ficha de Google.",
          }),
    );
    actions.push(
      tx({
        fr: "Ajoutez le numéro que vous répondez vraiment, avec les heures.",
        en: "Add a number you answer and your hours.",
        es: "Añada un número que atienda y su horario.",
      }),
    );
  }
  if (!unknownFiche && !place.hasHours) {
    problems.push(
      place.source === "google_places"
        ? tx({
            fr: "Vos heures d'ouverture ne sont pas affichées sur votre fiche Google.",
            en: "Your opening hours are missing.",
            es: "No aparece su horario de atención.",
          })
        : tx({
            fr: "Heures d'ouverture introuvables dans l'annuaire public : vérifiez qu'elles sont publiées sur Google.",
            en: "No opening hours were found in the directory. Check your hours on Google.",
            es: "No encontramos el horario en el directorio. Verifique el horario en Google.",
          }),
    );
    actions.push(
      tx({
        fr: "Publiez vos heures, jours fériés inclus, pour ne pas perdre les clients du soir et du week-end.",
        en: "Publish your hours, including holidays and weekends.",
        es: "Publique su horario, incluidos los festivos y fines de semana.",
      }),
    );
  }
  if (unknownFiche) {
    actions.push(
      tx({
        fr: "Vérifiez sur votre fiche Google ci-dessous : site web, téléphone et heures doivent y être, sinon les clients partent chez le concurrent.",
        en: "Check that your website, phone number and opening hours appear on your Google listing below.",
        es: "Compruebe que su sitio web, teléfono y horario figuren en la ficha de Google que aparece a continuación.",
      }),
    );
  }
  if (!hasGoogleData) {
    problems.push(
      place.source === "google_search"
        ? tx({
            fr: "Votre fiche Google exacte s'ouvre ci-dessous, mais sa note et ses avis ne sont pas encore branchés à cet audit automatique.",
            en: "Open Google Maps below. Google ratings and reviews are unavailable for this automatic audit.",
            es: "Abra Google Maps abajo. La calificación y las reseñas de Google no están disponibles para esta auditoría automática.",
          })
        : tx({
            fr: "Votre entreprise est trouvée dans l'annuaire public, mais sa note et ses avis Google ne sont pas encore branchés à cet audit.",
            en: "We found your business in the public directory. Google ratings and reviews are unavailable for this audit.",
            es: "Encontramos su empresa en el directorio público. La calificación y las reseñas de Google no están disponibles para esta auditoría.",
          }),
    );
    actions.push(
      tx({
        fr: "Ouvrez votre fiche Google ci-dessous pour voir votre note exacte, puis demandez l'audit détaillé des avis négatifs.",
        en: "Check your rating on Google below, then request a detailed review audit.",
        es: "Consulte su calificación en Google a continuación y solicite una auditoría detallada.",
      }),
    );
  }
  if (problems.length === 0) {
    problems.push(
      tx({
        fr: "Aucun problème majeur détecté sur la fiche : note, volume et informations tiennent la route.",
        en: "No major issues detected in your rating, review count or listing information.",
        es: "No se detectaron problemas importantes en la calificación, el número de reseñas ni los datos de su ficha.",
      }),
    );
    actions.push(
      tx({
        fr: "Protégez l'avance : avis frais en continu et réponses publiques à chaque avis.",
        en: "Keep collecting recent reviews and replying publicly to each one.",
        es: "Siga obteniendo reseñas nuevas y responda públicamente a cada una.",
      }),
    );
  }

  const verdict = unknownFiche
    ? tx({
        fr: "Votre fiche Google en direct, ci-dessous — voici votre audit de départ, tout de suite.",
        en: "Starting assessment. Check your Google listing below.",
        es: "Evaluación inicial. Consulte su ficha de Google a continuación.",
      })
    : !hasGoogleData
      ? tx({
          fr: "Fiche trouvée — voici ce qui cloche déjà, tout de suite.",
          en: "Here is what we can check without Google ratings.",
          es: "Esto es lo que podemos comprobar sin la calificación de Google.",
        })
      : score >= 80
        ? tx({
            fr: "Fiche forte. Il reste à protéger l'avance.",
            en: "Strong listing. Keep it that way.",
            es: "Su ficha destaca. Mantenga esa ventaja.",
          })
        : score >= 60
          ? tx({
              fr: "Fiche correcte, mais des clients partent chez le concurrent.",
              en: "Your listing is fair, but competitors may attract your customers.",
              es: "Su ficha es aceptable, pero la competencia podría atraer a sus clientes.",
            })
          : score >= 40
            ? tx({
                fr: "Votre fiche vous coûte des clients chaque semaine.",
                en: "Your listing may be costing you customers.",
                es: "Su ficha podría estar costándole clientes.",
              })
            : tx({
                fr: "Urgence réputation : votre fiche repousse les clients.",
                en: "Your listing needs urgent attention.",
                es: "Su ficha requiere atención urgente.",
              });

  return {
    score,
    scoreLabel: hasGoogleData
      ? tx({ fr: "Score de réputation", en: "Reputation score", es: "Puntuación de reputación" })
      : unknownFiche
        ? tx({ fr: "Score de départ", en: "Starting score", es: "Puntuación inicial" })
        : tx({ fr: "Score de fiche", en: "Listing score", es: "Puntuación de la ficha" }),
    verdict,
    breakdown: { note, volume, avisRecents, fiche },
    problems,
    actions,
  };
}
