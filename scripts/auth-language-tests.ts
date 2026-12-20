// Sign-in and sign-up pages speak the visitor's language (owner's approval of
// 2026-11-30): text only, the sign-in logic is unchanged.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AuthText } from "../src/components/auth/auth-text";
import { authMessageFr } from "../src/lib/auth/auth-messages-fr";
import { SignupPromoPanel } from "../src/components/website/promotions/SignupPromoPanel";
import { LanguageProvider } from "../src/lib/website/use-language";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok ${name}`);
}
const read = (path: string) => readFileSync(path, "utf8");
const render = (lang: "fr" | "en", child: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(createElement(LanguageProvider, { initialLanguage: lang, children: child }));

check("page text follows the site language", () => {
  assert.equal(render("fr", createElement(AuthText, { fr: "Bon retour", en: "Welcome back" })), "Bon retour");
  assert.equal(render("en", createElement(AuthText, { fr: "Bon retour", en: "Welcome back" })), "Welcome back");
});

check("the 10% panel is in French for French visitors", () => {
  const fr = render("fr", createElement(SignupPromoPanel));
  assert.match(fr, /10 % de rabais sur votre premier service TAKATAK/);
  assert.match(fr, /Code promo/);
  assert.doesNotMatch(fr, /Claim 10% off/);
  assert.match(render("en", createElement(SignupPromoPanel)), /Claim 10% off your first TAKATAK service/);
});

check("the sign-in, sign-up and code pages carry French text", () => {
  const login = read("src/app/(website)/login/page.tsx");
  assert.match(login, /<LocalText fr="Bon retour" en="Welcome back" \/>/);
  assert.match(login, /fr="Créer un compte"/);
  const register = read("src/app/(website)/register/page.tsx");
  assert.match(register, /<LocalText fr="Commencez avec TAKATAK" en="Start with TAKATAK" \/>/);
  assert.match(register, /fr="Se connecter"/);
  assert.match(read("src/app/(website)/otp/page.tsx"), /fr="Entrez votre code à usage unique"/);
});

check("the forms read the site language, not the dashboard's", () => {
  for (const path of ["src/components/auth/email-google-auth-form.tsx", "src/components/auth/otp-form.tsx"]) {
    const source = read(path);
    assert.doesNotMatch(source, /useDashboardLanguage/, path);
    assert.match(source, /const fr = useLanguage\(\)\.lang === "fr";/, path);
  }
  const form = read("src/components/auth/email-google-auth-form.tsx");
  for (const text of ["Recevoir un code par courriel", "Continuer avec Google", "J’accepte les ", "En continuant, vous acceptez les "]) {
    assert.ok(form.includes(text), text);
  }
});

check("with ?lang= in the address, the server writes only that language", () => {
  const local = read("src/components/auth/local-text.tsx");
  assert.match(local, /if \(lang === "fr"\) return <>\{fr\}<\/>;/);
  assert.match(local, /if \(lang === "en"\) return <>\{en\}<\/>;/);
  for (const path of ["src/app/(website)/login/page.tsx", "src/app/(website)/register/page.tsx", "src/app/(website)/otp/page.tsx"]) {
    assert.doesNotMatch(read(path), /<AuthText/, path);
  }
});

check("sign-in error messages are shown in French, with the support reference kept", () => {
  assert.equal(authMessageFr("Enter a valid email address."), "Entrez une adresse courriel valide.");
  assert.equal(authMessageFr("That code has expired. Request a new one."), "Ce code a expiré. Demandez-en un nouveau.");
  assert.equal(
    authMessageFr("The verification service is temporarily unavailable. (Reference: AUTH-1234)"),
    "Le service de vérification est temporairement indisponible. (Référence : AUTH-1234)",
  );
  assert.equal(authMessageFr("Something new"), "Something new", "unknown messages are shown as they are");
  assert.match(read("src/components/auth/email-google-auth-form.tsx"), /\{fr \? authMessageFr\(error\) : error\}/);
  assert.equal((read("src/components/auth/otp-form.tsx").match(/\{fr \? authMessageFr\(error\) : error\}/g) ?? []).length, 2);
});

check("the sign-in pages use the same language preference as the site", () => {
  assert.match(read("src/proxy.ts"), /serverUiLanguage\(\s*request\.nextUrl\.searchParams\.get\("lang"\),\s*request\.cookies\.get\(LANGUAGE_COOKIE\)\?\.value,\s*request\.headers\.get\("accept-language"\)/);
  assert.match(read("src/components/auth/local-text.tsx"), /homeLanguage\(locale\)/);
});

check("on phones the sign-up form comes before the 10 % panel (owner, 2026-11-30)", () => {
  const register = read("src/app/(website)/register/page.tsx");
  assert.match(register, /<div className="order-2 lg:order-1">\s*<SignupPromoPanel \/>/);
  assert.match(register, /className="order-1 rounded-2xl[^"]*lg:order-2"/);
});

check("a new account's dashboard opens in the site or browser language, French when neither is available", () => {
  const sync = read("src/lib/auth/profile-sync.ts");
  assert.match(sync, /language: await siteLanguageForNewProfile\(\),/);
  assert.match(sync, /return await requestDashboardLocale\('fr'\);/);
  assert.match(sync, /\/\/ Outside a web request \(scripts, jobs\): French first\.\s*return 'fr';/);
  // Only at creation: an existing account keeps the language chosen in Préférences.
  assert.equal((sync.match(/siteLanguageForNewProfile\(\)/g) ?? []).length, 2);
});

console.log(`\n${passed} sign-in language checks passed`);
