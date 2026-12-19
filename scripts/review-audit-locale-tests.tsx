// Offline regression coverage. Render the real page and exercise the same
// FormData builder and validation as the detailed audit, without submitting it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import ReviewAuditPage from "../src/app/(website)/audit/page";
import { reviewAuditPayload } from "../src/components/reputation/website/review-audit-form";
import { LanguageProvider } from "../src/lib/website/use-language";
import { parseGooglePlaces, parseOsmPlaces, scoreLiveAudit } from "../src/lib/reputation/review-audit-live";
import {
  buildReviewAuditReport,
  reviewAuditCategories,
  REVIEW_AUDIT_CATEGORY_IDS,
} from "../src/lib/website-leads/review-audit";
import { validateWebsiteRequest } from "../src/lib/website-leads/validation";

const expected = {
  fr: [
    "Votre note Google",
    "Vérifier quels avis se qualifient",
    "Votre entreprise",
    "J’accepte que TAKATAK",
    "Recevoir mon rapport",
    "Rapport d'audit",
    "Bonjour",
    "Score de réputation",
    "3,8/5",
    "Score de fiche",
  ],
  en: [
    "Your Google rating",
    "Check which reviews qualify",
    "Your business",
    "I agree to receive",
    "Get my audit report",
    "Google review audit report",
    "Hello",
    "Reputation score",
    "3.8/5",
    "Listing score",
  ],
  es: [
    "Su calificación en Google",
    "Verificar qué reseñas califican",
    "Su empresa",
    "Acepto que TAKATAK",
    "Recibir mi informe",
    "Informe de auditoría",
    "Hola",
    "Puntuación de reputación",
    "3,8/5",
    "Puntuación de la ficha",
  ],
};

const form = new FormData();
form.set("company", "Example");
form.set("email", "audit@example.test");
form.set("googleProfileUrl", "https://www.google.com/maps/place/Example");
form.set("consent", "on");
for (const id of REVIEW_AUDIT_CATEGORY_IDS) form.append("categories", id);
const [place] = parseGooglePlaces({
  places: [{ displayName: { text: "Example" }, rating: 3.8, userRatingCount: 10, reviews: [{ rating: 1 }] }],
});
const [directory] = parseOsmPlaces([{ display_name: "Example" }]);
const baseline = scoreLiveAudit(place);

for (const language of ["fr", "en", "es"] as const) {
  const [heading, search, company, consent, submit, subject, greeting, score, decimal, listing] =
    expected[language];
  const html = renderToStaticMarkup(
    <LanguageProvider initialLanguage={language}>
      <ReviewAuditPage />
    </LanguageProvider>,
  );
  for (const text of [heading, search, company, consent, submit]) assert.ok(html.includes(text), text);
  assert.equal(html.match(/<form\b/g)?.length, 2);
  assert.equal(html.match(/type="checkbox"/g)?.length, 9);
  assert.match(html, /name="consent"[^>]*required|<input[^>]*required[^>]*name="consent"/);
  if (language !== "fr")
    assert.doesNotMatch(
      html,
      /Votre note Google|Ville —|Votre entreprise|J’accepte que TAKATAK|Recevoir mon rapport/,
    );

  const live = scoreLiveAudit(place, language);
  assert.equal(live.score, baseline.score);
  assert.deepEqual(live.breakdown, baseline.breakdown);
  assert.equal(live.scoreLabel, score);
  assert.ok(live.problems.some((text) => text.includes(decimal)));
  assert.equal(scoreLiveAudit(directory, language).scoreLabel, listing);
  if (language !== "fr") {
    for (const line of [...live.problems, ...live.actions, live.verdict]) {
      assert.ok(![...baseline.problems, ...baseline.actions, baseline.verdict].includes(line));
    }
  }

  const fallback = scoreLiveAudit({ ...directory, source: "google_search" }, language);
  assert.equal(fallback.score, 50);
  assert.equal(
    fallback.scoreLabel,
    { fr: "Score de départ", en: "Starting score", es: "Puntuación inicial" }[language],
  );
  assert.equal(fallback.problems.length, 1);
  const payload = reviewAuditPayload(form, language);
  assert.equal(payload.language, language);
  const result = validateWebsiteRequest(payload);
  assert.ok(result.ok && result.value.audit);
  const { value } = result;
  assert.equal(value.language, language);
  assert.deepEqual(result.value.audit.categories, REVIEW_AUDIT_CATEGORY_IDS);
  assert.equal(validateWebsiteRequest({ ...payload, consent: false }).ok, false);
  assert.equal(validateWebsiteRequest({ ...payload, categories: ["invalid"] }).ok, false);

  const input = {
    ...result.value.audit,
    business: "Example",
    contactName: null,
    reference: "TEST",
    details: null,
    origin: "https://example.test",
    language: value.language,
  };
  const report = buildReviewAuditReport(input);
  assert.ok(report.subject.includes(subject));
  assert.ok(report.text.startsWith(greeting));
  for (const category of reviewAuditCategories(language)) {
    assert.ok(html.replaceAll("&#x27;", "'").includes(category.label), category.id);
    assert.ok(report.text.includes(category.label) && report.text.includes(category.assessment));
  }
  if (language !== "fr") {
    for (const category of reviewAuditCategories("fr")) {
      assert.ok(!report.text.includes(category.label) && !report.text.includes(category.assessment));
    }
    assert.doesNotMatch(report.text, /Bonjour|LECTURE D'ENSEMBLE|PROCHAINE ÉTAPE/);
  }
}
for (const language of [undefined, "xx", "__proto__"]) {
  const fallback = validateWebsiteRequest({ ...reviewAuditPayload(form, "fr"), language });
  assert.ok(fallback.ok && fallback.value.language === "fr");
}
const domain = validateWebsiteRequest({
  kind: "domain_request",
  domain: "example.ca",
  tld: ".ca",
  email: "audit@example.test",
  language: "es",
  sourcePage: "/domain",
});
assert.ok(domain.ok && domain.value.language === "en");
assert.match(
  readFileSync("src/app/api/public/website-requests/route.ts", "utf8"),
  /sendReviewAuditReport\(\{[^}]*language: value\.language/,
);
console.log("review-audit-locale: FR/EN/ES OK");

// Exercise the handler entirely in memory. No provider traffic or credentials.
async function checkLocaleCache() {
  const { POST } = await import("../src/app/api/public/review-audit/route");
  const originalFetch = globalThis.fetch;
  const calls: string[] = [];
  const photon: string[] = [];
  const google: string[] = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("places.googleapis.com")) {
      google.push(JSON.parse(String(init?.body)).languageCode);
      return Response.json({
        places: [{ displayName: { text: "Example" }, rating: 3.8, userRatingCount: 10 }],
      });
    }
    if (String(url).includes("photon.komoot.io")) {
      photon.push(new URL(String(url)).searchParams.get("lang") ?? "");
      return Response.json({ features: [] });
    }
    calls.push(new Headers(init?.headers).get("Accept-Language")?.slice(0, 2) ?? "");
    return Response.json([{ display_name: "Example" }]);
  };
  try {
    for (const language of ["en", "es", "fr", "en", "es", "fr"] as const) {
      const response = await POST(
        new Request("https://example.test/", {
          method: "POST",
          body: JSON.stringify({ company: "Example", language }),
        }),
      );
      assert.equal(response.status, 200);
      const result = await response.json();
      const label = result.place.source === "google_places" ? expected[language][7] : expected[language][9];
      assert.equal(result.audit.scoreLabel, label);
    }
    assert.deepEqual(calls, ["en", "es", "fr"]);
    assert.deepEqual(photon, calls);
    if (google.length) assert.deepEqual(google, calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}
checkLocaleCache()
  .then(() => console.log("review-audit-cache: FR/EN/ES OK"))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
