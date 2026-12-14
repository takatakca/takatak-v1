import test from "node:test";
import assert from "node:assert/strict";
import { localeFor, resolveLanguage, translate } from "../src/lib/i18n.ts";

test("saved language takes precedence over device locale", () => {
  assert.equal(resolveLanguage("fr", "en-CA"), "fr");
  assert.equal(resolveLanguage("en", "fr-CA"), "en");
});

test("device locale defaults to English only for English devices and French otherwise", () => {
  assert.equal(resolveLanguage(null, "en-US"), "en");
  assert.equal(resolveLanguage(undefined, "en-CA"), "en");
  assert.equal(resolveLanguage(null, "fr-CA"), "fr");
  assert.equal(resolveLanguage(null, "es-MX"), "fr");
  assert.equal(resolveLanguage(null, null), "fr");
});

test("translation and formatting locales stay consistent", () => {
  assert.equal(translate("fr", "Bonjour", "Hello"), "Bonjour");
  assert.equal(translate("en", "Bonjour", "Hello"), "Hello");
  assert.equal(localeFor("fr"), "fr-CA");
  assert.equal(localeFor("en"), "en-CA");
});
