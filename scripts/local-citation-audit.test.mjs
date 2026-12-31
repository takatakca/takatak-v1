import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Node's type stripping requires explicit extensions for the app's bundler imports.
const auditModule = new URL("../src/lib/local-listings/citation-audit.ts", import.meta.url);
const hook = registerHooks({
  resolve(specifier, context, next) {
    const local = context.parentURL === auditModule.href &&
      ["./quality", "./citation-evidence"].includes(specifier);
    return next(local ? specifier + ".ts" : specifier, context);
  },
});
const {
  auditCitations, compareNapField, exportCitationAuditCsv, parseCitationCsv,
} = await import(auditModule.href).finally(() => hook.deregister());

const reference = {
  name: "Café Montréal", address: "123 Rue Saint-Paul, Montréal, QC",
  phone: "+1 (514) 555-0100", website: "https://www.example.ca/",
};
const row = {
  directory: "Example Directory", listingUrl: "https://directory.example/cafe",
  name: "Cafe Montreal", address: "123 Rue Saint Paul, Montreal, QC",
  phone: "514-555-0100", website: "example.ca",
};

test("normalizes accents, punctuation, North American phones and website scheme", () => {
  for (const field of ["name", "address", "phone", "website"]) {
    assert.equal(compareNapField(field, reference[field], row[field]), "match");
  }
});

test("marks a missing value as unverified, not a match", () => {
  assert.equal(compareNapField("phone", reference.phone, ""), "missing_in_citation");
  assert.equal(compareNapField("phone", "", row.phone), "reference_missing");
});

test("reads quoted CSV, escaped quotes, embedded line breaks and BOM", () => {
  const csv = '\uFEFFdirectory,name,address,phone,website,listing_url\r\n"Directory, Inc.","Cafe ""Montréal""","123 Rue Saint-Paul,\nMontréal, QC",514-555-0100,example.ca,https://example.ca/listing';
  const parsed = parseCitationCsv(csv);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].directory, "Directory, Inc.");
  assert.equal(parsed.rows[0].name, 'Cafe "Montréal"');
  assert.match(parsed.rows[0].address, /\nMontréal/);
});

test("rejects missing required headers and oversized inputs", () => {
  assert.throws(() => parseCitationCsv("value\nhello"), /directory column/);
  assert.throws(() => parseCitationCsv("a".repeat(250001)), /too large/);
  assert.throws(() => parseCitationCsv('directory,name\n"not closed'), /Unclosed quote/);
});

test("flags mismatch, missing evidence and duplicate supplied citation, never live verification", () => {
  const result = auditCitations(reference, [
    row,
    { ...row, phone: "514-555-9999", listingUrl: "https://directory.example/different" },
    { ...row, phone: "", listingUrl: "https://directory.example/missing" },
    row,
  ]);
  assert.deepEqual(result.summary, { total: 4, consistent: 2, needsUpdate: 1, needsVerification: 1, duplicates: 1 });
  assert.equal(result.findings[1].fields.phone, "mismatch");
  assert.equal(result.findings[2].fields.phone, "missing_in_citation");
  assert.equal(result.findings[3].duplicate, true);
});

test("ignores unsafe citation URL protocols", () => {
  const parsed = parseCitationCsv("directory,name,listing_url\nTest,Business,javascript:alert(1)");
  assert.equal(parsed.rows[0].listingUrl, "");
  assert.equal(parsed.warnings.length, 1);
});

test("CSV listing links with user information stay out of findings, warnings and exports", () => {
  const valid = "https://example.invalid/path?from=directory";
  const { rows, warnings } = parseCitationCsv([
    "directory,name,listing_url",
    "First,Sample,https://sample-user@example.invalid/",
    "Second,Sample,https://sample-user:sample-pass@example.invalid/",
    "Third,Sample," + valid,
  ].join("\n"));
  assert.deepEqual(rows.map(item => item.listingUrl), ["", "", valid]);
  assert.equal(warnings.length, 2);
  const findings = auditCitations(reference, rows).findings;
  assert.doesNotMatch(JSON.stringify({ findings, warnings }), /sample-user|sample-pass/);
  assert.doesNotMatch(exportCitationAuditCsv(findings), /sample-user|sample-pass/);
});

test("escapes spreadsheet-formula injection when exporting audit", () => {
  const findings = auditCitations(reference, [{ ...row, directory: "=HYPERLINK(1)", name: "+1+1" }]).findings;
  const exported = exportCitationAuditCsv(findings);
  assert.ok(exported.includes("\"'=HYPERLINK(1)\""));
  assert.ok(exported.includes("\"'+1+1\""));
  assert.ok(exported.startsWith("\uFEFF"));
});

const auditTime = new Date("2026-12-31T16:00:00Z");
const cafe = { ...reference, category: "Café" };
const csvHeader = "directory,name,address,phone,website";
const csvRow = 'Example,Cafe Montreal,"123 Rue Saint Paul, Montreal, QC",514-555-0100,example.ca';

test("legacy CSV keeps the original status and export columns even with a reference category", () => {
  const { rows } = parseCitationCsv(csvHeader + "\n" + csvRow);
  const { findings } = auditCitations(cafe, rows, auditTime);
  assert.equal(findings[0].status, "consistent_in_supplied_data");
  assert.equal(findings[0].categoryCheck, null);
  assert.equal(findings[0].freshness, null);
  assert.equal(exportCitationAuditCsv(findings).split("\r\n")[0],
    '\uFEFF"directory","listing_url","status","duplicate","name","address","phone","website","name_check","address_check","phone_check","website_check"');
});

test("category uses shared groups without matching unrelated uncategorized businesses", () => {
  const check = (profile, category) => auditCitations(profile, [{ ...row, category }], auditTime).findings[0];
  assert.equal(check(cafe, "Coffee shop").categoryCheck, "match");
  assert.equal(check(cafe, "Restaurant").categoryCheck, "mismatch");
  assert.notEqual(check({ ...reference, category: "Museum" }, "Library").categoryCheck, "match");
  assert.equal(check(reference, "Coffee shop").categoryCheck, "reference_missing");
  assert.equal(check(reference, "Coffee shop").status, "needs_verification");
});

test("blank optional cells still request verification when the CSV includes their headers", () => {
  const { rows } = parseCitationCsv(csvHeader + ",category,last_checked_at\n" + csvRow + ",,");
  const { findings: [finding] } = auditCitations(cafe, rows, auditTime);
  assert.equal(finding.categoryCheck, "missing_in_citation");
  assert.equal(finding.freshness, "never");
  assert.equal(finding.status, "needs_verification");
});

test("date-only freshness uses inclusive UTC days and rejects invalid or future observations", () => {
  for (const [lastCheckedAt, expected] of [
    ["2026-12-01", "fresh"], ["2026-11-30", "aging"],
    ["2026-10-02", "aging"], ["2026-10-01", "stale"],
    ["", "never"], ["2026-02-29", "invalid"], ["2027-01-01", "invalid"],
    ["2026-12-31T16:00:00Z", "fresh"], ["2026-12-31T16:00:01Z", "invalid"],
  ]) {
    const { findings: [finding] } = auditCitations(reference, [{ ...row, lastCheckedAt }], auditTime);
    assert.equal(finding.freshness, expected, lastCheckedAt);
    assert.equal(finding.status, ["fresh", "aging"].includes(expected)
      ? "consistent_in_supplied_data" : "needs_verification", lastCheckedAt);
  }
});

test("CSV preserves observations and prioritizes a category mismatch over stale evidence", () => {
  const { rows } = parseCitationCsv(csvHeader + ",category,last_checked_at\n" + csvRow + ",Restaurant,2026-10-01");
  const { findings, summary } = auditCitations(cafe, rows, auditTime);
  assert.equal(summary.needsUpdate, 1);
  assert.equal(summary.needsVerification, 0);
  const [header, record] = exportCitationAuditCsv(findings).split("\r\n");
  assert.ok(header.endsWith(',"category","category_check","last_checked_at","freshness"'));
  assert.ok(record.endsWith(',"Restaurant","mismatch","2026-10-01","stale"'));
});

test("export quotes spreadsheet formulas in both optional columns", () => {
  const { findings } = auditCitations(cafe, [{ ...row, category: "=1+1", lastCheckedAt: "@today" }], auditTime);
  const exported = exportCitationAuditCsv(findings);
  assert.ok(exported.includes("\"'=1+1\""));
  assert.ok(exported.includes("\"'@today\""));
});


import {
  citationEvidenceMatchesProfile, readObservedCitationNap,
  readGoogleSnapshotAddress, readGoogleSnapshotPhone, rowsForSavedEvidence,
  safeCitationLink,
} from "../src/lib/local-listings/citation-evidence.ts";
import { getGoogleBusinessPrimaryPhone } from "../src/lib/social/providers/google-business-contact.ts";

const linkedProfile = {
  id: "local:location-a", label: "Business A", source: "local_listing",
  observedAt: null, businessBrandId: "brand-a", localListingId: "location-a",
  socialAccountId: null, nap: reference,
};

const linkedGoogle = {
  id: "google:google-a", source: "google_business_snapshot",
  sourceLabel: "Google snapshot", observedAt: null,
  businessBrandId: "brand-a", localListingId: null,
  socialAccountId: "google-a", row,
};

test("only explicit observedNap metadata counts as directory observation", () => {
  assert.deepEqual(readObservedCitationNap({ name: "Unverified company", phone: "99999" }), {
    name: "", address: "", phone: "", website: "",
  });
  assert.deepEqual(readObservedCitationNap({ observedNap: { name: "Recorded", phone: "+1 514 555 0100" } }), {
    name: "Recorded", address: "", phone: "+1 514 555 0100", website: "",
  });
  assert.deepEqual(readObservedCitationNap([]), { name: "", address: "", phone: "", website: "" });
});

test("stored Google snapshots use readMask primary phone and saved address only", () => {
  assert.equal(getGoogleBusinessPrimaryPhone({ primaryPhone: " +1 514 555 0100 " }), "+1 514 555 0100");
  assert.equal(getGoogleBusinessPrimaryPhone({ additionalPhones: ["123"] }), null);
  assert.equal(getGoogleBusinessPrimaryPhone({ primaryPhone: 45 }), null);
  assert.equal(readGoogleSnapshotPhone({ primaryPhone: "514-555-0100" }), "514-555-0100");
  assert.equal(readGoogleSnapshotPhone({}), "");
  assert.equal(readGoogleSnapshotAddress({
    addressLines: ["123 Rue Saint-Paul"], locality: "Montréal",
    administrativeArea: "QC", postalCode: "H2Y 1G2",
  }), "123 Rue Saint-Paul, Montréal, QC, H2Y 1G2");
});

test("saved evidence never implicitly matches another location under same brand", () => {
  assert.equal(citationEvidenceMatchesProfile(linkedProfile, {
    ...linkedGoogle, localListingId: "location-b", socialAccountId: null,
  }), false);
  assert.equal(citationEvidenceMatchesProfile(linkedProfile, {
    ...linkedGoogle, localListingId: "location-a", socialAccountId: null,
  }), true);
  assert.equal(citationEvidenceMatchesProfile(linkedProfile, linkedGoogle), false);
  assert.equal(citationEvidenceMatchesProfile(linkedProfile, {
    ...linkedGoogle, businessBrandId: "brand-b", localListingId: null, socialAccountId: null,
  }), false);
  assert.equal(citationEvidenceMatchesProfile(linkedProfile, {
    ...linkedGoogle, businessBrandId: "brand-a", localListingId: null, socialAccountId: null,
  }), false);
  assert.deepEqual(rowsForSavedEvidence(linkedProfile, [linkedGoogle]), []);
  assert.deepEqual(rowsForSavedEvidence(undefined, [linkedGoogle]), []);
});

test("only valid remote listing URLs are rendered as links", () => {
  assert.equal(safeCitationLink("javascript:alert(1)"), "");
  assert.equal(safeCitationLink("https://user:pass@example.com/profile"), "");
  assert.equal(safeCitationLink("https://directory.example/profile"), "https://directory.example/profile");
});


import { buildCitationProfileChoices } from "../src/lib/local-listings/citation-profile-choices.ts";

test("same-name saved profiles remain distinct by source, address and stable record reference", () => {
  const profiles = [
    {
      id: "local:11111111-aaaa-aaaa-aaaa-000000000001",
      label: "Club Havana Camping — saved TAKATAK listing",
      source: "local_listing", nap: {
        name: "Club Havana Camping", address: "100 Rue A, Montréal",
        phone: "", website: "",
      },
    },
    {
      id: "google:22222222-bbbb-bbbb-bbbb-000000000002",
      label: "Club Havana Camping — connected Google snapshot",
      source: "google_business_connection", nap: {
        name: "club havana camping", address: "200 Rue B, Laval",
        phone: "", website: "",
      },
    },
  ];
  const snapshot = JSON.stringify(profiles);
  const choices = buildCitationProfileChoices(profiles);
  assert.equal(choices.length, 2);
  assert.ok(choices.every(choice => choice.sharesName));
  assert.notEqual(choices[0].id, choices[1].id);
  assert.notEqual(choices[0].label, choices[1].label);
  assert.match(choices[0].label, /TAKATAK listing.*Montréal.*000001/);
  assert.match(choices[1].label, /Google snapshot.*Laval.*000002/);
  assert.equal(JSON.stringify(profiles), snapshot, "must not edit source records");
});

test("accents and punctuation normalize when identifying ambiguous names", () => {
  const base = {
    id: "local:a", label: "Café Montréal",
    source: "local_listing", nap: {
      name: "Café-Montréal", address: "", phone: "", website: "",
    },
  };
  const profileList = [
    base, { ...base, id: "local:b", nap: { ...base.nap, name: "cafe montreal" } },
  ];
  const choices = buildCitationProfileChoices(profileList);
  assert.ok(choices.every(choice => choice.sharesName));
  assert.ok(choices[0].label.includes("address not stored"));
});

test("unique business names and empty names are not falsely flagged", () => {
  const base = { id: "local:a", label: "Business A",
    source: "local_listing", nap: {
      name: "Business A", address: "", phone: "", website: "",
    },
  };
  const items = [
    base, { ...base, id: "google:b", label: "Business B", nap: { ...base.nap, name: "Business B" } },
    { ...base, id: "local:c", label: "Unnamed 1", nap: { ...base.nap, name: "" } },
    { ...base, id: "local:d", label: "Unnamed 2", nap: { ...base.nap, name: "  " } },
  ];
  const choices = buildCitationProfileChoices(items);
  assert.ok(choices.every(choice => !choice.sharesName));
  assert.deepEqual(choices.map(choice => choice.label), items.map(item => item.label));
});
