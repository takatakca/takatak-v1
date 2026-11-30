// Sign-in and sign-up pages speak the visitor's language (owner's approval of
// 2026-11-30): text only, the sign-in logic is unchanged.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AuthText } from "../src/components/auth/auth-text";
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

check("an explicit ?lang= sets the server language on the sign-in pages", () => {
  assert.match(read("src/proxy.ts"), /const LANGUAGE_FROM_ADDRESS = new Set\(\["\/", "\/login", "\/register", "\/otp"\]\)/);
});

console.log(`\n${passed} sign-in language checks passed`);
