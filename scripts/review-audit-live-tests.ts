import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  parseGooglePlaces,
  parseOsmPlaces,
  parsePhotonPlaces,
  scoreLiveAudit,
} from "../src/lib/reputation/review-audit-live";

// Google Places : fiche complète avec avis négatif récent.
const google = parseGooglePlaces({
  places: [
    {
      displayName: { text: "Café Exemple" },
      formattedAddress: "123 rue Principale, Montréal, QC",
      rating: 3.8,
      userRatingCount: 42,
      googleMapsUri: "https://maps.google.com/?cid=1",
      websiteUri: "https://cafe-exemple.ca",
      nationalPhoneNumber: "514 555-0100",
      primaryTypeDisplayName: { text: "Café" },
      regularOpeningHours: { weekdayDescriptions: ["lundi: 8 h – 18 h"] },
      businessStatus: "OPERATIONAL",
      reviews: [
        {
          authorAttribution: { displayName: "Client A" },
          rating: 1,
          text: { text: "Jamais venu, faux avis." },
          relativePublishTimeDescription: "il y a 2 jours",
        },
        {
          authorAttribution: { displayName: "Cliente B" },
          rating: 5,
          text: { text: "Excellent." },
          relativePublishTimeDescription: "il y a une semaine",
        },
      ],
    },
  ],
});
assert.equal(google.length, 1);
assert.equal(google[0].source, "google_places");
assert.equal(google[0].rating, 3.8);
assert.equal(google[0].reviews.length, 2);

const audit = scoreLiveAudit(google[0]);
assert.ok(audit.score > 0 && audit.score < 80, `score plausible: ${audit.score}`);
assert.equal(audit.scoreLabel, "Score de réputation");
assert.ok(audit.problems.some((p) => p.includes("3,8/5")));
assert.ok(audit.problems.some((p) => p.includes("42 avis")));
assert.ok(audit.problems.some((p) => p.includes("négatifs")));
assert.ok(audit.actions.some((a) => a.includes("retrait confirmé")));

// Fiche forte : aucun problème majeur inventé.
const strong = scoreLiveAudit({
  ...google[0],
  rating: 4.9,
  reviewCount: 2400,
  reviews: [{ author: "C", rating: 5, text: "Parfait", relativeTime: null }],
});
assert.ok(strong.score >= 90, `fiche forte: ${strong.score}`);
assert.ok(strong.problems[0].includes("Aucun problème majeur"));

// OpenStreetMap : fiche réelle sans note Google, jamais de note inventée.
const osm = parseOsmPlaces([
  {
    name: "Boulangerie Exemple",
    display_name: "Boulangerie Exemple, 456 rue Saint-Denis, Montréal, Québec, Canada",
    type: "bakery",
    class: "shop",
    address: { house_number: "456", road: "rue Saint-Denis", city: "Montréal", postcode: "H2J 2L3" },
    extratags: { website: "https://boulangerie-exemple.ca", opening_hours: "Mo-Su 07:00-19:00" },
  },
]);
assert.equal(osm.length, 1);
assert.equal(osm[0].rating, null);
assert.equal(osm[0].reviewCount, null);
assert.ok(osm[0].googleMapsUri?.includes("google.com/maps/search"));
const osmAudit = scoreLiveAudit(osm[0]);
assert.equal(osmAudit.scoreLabel, "Score de fiche");
assert.ok(osmAudit.problems.some((p) => p.includes("pas encore branchés")));
assert.ok(osmAudit.problems.some((p) => p.includes("Téléphone introuvable")));

// Entrées vides / invalides : aucun plantage, aucune fiche inventée.
assert.deepEqual(parseGooglePlaces(null), []);
assert.deepEqual(parseGooglePlaces({ places: [{ rating: 5 }] }), []);
assert.deepEqual(parseOsmPlaces("nope"), []);

// Garde source : résultats avant tout courriel, clé serveur seulement.
const page = readFileSync("src/app/(website)/audit/page.tsx", "utf8");
assert.match(page, /ReviewAuditInstant/);
assert.ok(
  page.indexOf("<ReviewAuditInstant") < page.indexOf("<ReviewAuditForm"),
  "audit instantané avant le formulaire détaillé",
);
assert.doesNotMatch(page, /recevez par courriel le rapport/);
const route = readFileSync("src/app/api/public/review-audit/route.ts", "utf8");
assert.match(route, /GOOGLE_PLACES_API_KEY/);
assert.match(route, /places\.googleapis\.com/);
assert.match(route, /nominatim\.openstreetmap\.org/);
assert.match(route, /photon\.komoot\.io/);
assert.match(route, /Promise\.allSettled/);
assert.match(route, /no-store/);
const instant = readFileSync(
  "src/components/reputation/website/review-audit-instant.tsx",
  "utf8",
);
assert.match(instant, /\/api\/public\/review-audit/);
assert.match(instant, /Résultats immédiats/);
assert.doesNotMatch(instant, /GOOGLE_PLACES_API_KEY|apiKey/);


// Photon : fiche publique rapide, Canada seulement, aucune note inventée.
const photon = parsePhotonPlaces({
  features: [
    { properties: { name: "Café Exemple", housenumber: "124", street: "Rue Saint-Viateur Ouest", city: "Montréal", postcode: "H2T 2L1", countrycode: "CA", osm_value: "cafe" } },
    { properties: { name: "Café Étranger", city: "Paris", countrycode: "FR", osm_value: "cafe" } },
  ],
});
assert.equal(photon.length, 1);
assert.equal(photon[0].address, "124 Rue Saint-Viateur Ouest, Montréal, H2T 2L1");
assert.equal(photon[0].rating, null);

// Fiche Google seule : score de départ neutre, aucun manque inventé.
const unknown = scoreLiveAudit({
  source: "google_search", name: "X", address: "Montréal", category: null,
  rating: null, reviewCount: null, website: null, phone: null,
  googleMapsUri: "https://www.google.com/maps/search/?api=1&query=X",
  businessStatus: null, hasHours: false, reviews: [],
});
assert.equal(unknown.score, 50);
assert.equal(unknown.scoreLabel, "Score de départ");
assert.ok(!unknown.problems.some((p) => p.includes("Aucun site web")));
assert.ok(!unknown.problems.some((p) => p.includes("Aucun numéro")));

console.log("review-audit-live: OK");
