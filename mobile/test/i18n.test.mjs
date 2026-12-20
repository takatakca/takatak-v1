import test from "node:test";
import assert from "node:assert/strict";
import { localeFor, resolveLanguage, translate } from "../src/lib/i18n.ts";
import { formatDate, amount, invoiceStatus, leadStatus, statusOf } from "../src/lib/format.ts";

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


test("date, currency and business status helpers honor the selected language", () => {
  assert.match(formatDate("2026-12-13", "fr"), /2026/u);
  assert.match(formatDate("2026-12-13", "en"), /2026/u);
  assert.match(amount(12345, "CAD", "en"), /\$123\.45/u);
  assert.equal(invoiceStatus("paid", "en").label, "Paid");
  assert.equal(leadStatus("new_internal", "en").label, "New");
  assert.equal(statusOf("not_connected", "en").label, "Not connected");
});
