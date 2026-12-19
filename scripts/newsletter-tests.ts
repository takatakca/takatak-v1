import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import {
  CONSENT_VERSION,
  buildNewsletterTokenKeyring,
  confirmLinkValid,
  confirmationEmail,
  confirmed,
  consentText,
  maySend,
  messageFooter,
  needsConfirmation,
  readState,
  signToken,
  unsubscribed,
  validateSignup,
  verifyToken,
  withConsent,
  type ConsentProof,
  type TokenPurpose,
} from "../src/lib/newsletter/consent";
import { readNewsletterConfig, readNewsletterLinkConfig } from "../src/lib/newsletter/config";
import { applyLink, recordSignup, type NewsletterDb } from "../src/lib/newsletter/store";

const sender = { name: "Groupe TAKATAK", address: "123 rue Exemple, Montréal QC H0H 0H0", email: "support@takatak.ca", web: "takatak.ca" };

for (const lang of ["fr", "en"] as const) {
  const text = consentText(lang, sender);
  for (const part of [sender.name, sender.address, sender.email, sender.web]) assert.ok(text.includes(part), `${lang}: ${part}`);
  assert.ok(/retirer|withdraw/.test(text));
  const footer = messageFooter(lang, sender, "https://takatak.ca/infolettre/desabonnement?t=x");
  assert.ok(footer.includes("desabonnement?t=x") && footer.includes(sender.address));
}

const good = { email: " Marie@Exemple.CA ", consent: true, consentVersion: CONSENT_VERSION, language: "fr", topics: ["tips", "nope"], sourcePage: "/" };
const ok = validateSignup(good);
assert.ok(ok.ok);
if (ok.ok) {
  assert.equal(ok.value.email, "marie@exemple.ca");
  assert.deepEqual(ok.value.topics, ["tips"]);
  assert.equal(ok.honeypot, false);
}
for (const consent of [undefined, false, "true", "on", 1]) {
  const r = validateSignup({ ...good, consent });
  assert.ok(!r.ok && r.fieldErrors.consent === "required", `consent=${String(consent)} refused`);
}
assert.ok(!validateSignup({ ...good, consentVersion: "old" }).ok);
assert.ok(!validateSignup({ ...good, email: "pas-un-courriel" }).ok);
const all = validateSignup({ ...good, topics: undefined });
assert.ok(all.ok && all.value.topics.length === 3, "no topic picked = all topics");
const bot = validateSignup({ ...good, website: "http://spam" });
assert.ok(bot.ok && bot.honeypot);
const page = validateSignup({ ...good, sourcePage: "https://evil.example/x" });
assert.ok(page.ok && page.value.sourcePage === null);

const secret = "s".repeat(40);
const oldSecret = "o".repeat(40);
const ring = buildNewsletterTokenKeyring(secret);
const rotatedRing = buildNewsletterTokenKeyring(secret, [oldSecret]);
const oldRing = buildNewsletterTokenKeyring(oldSecret);
const id = "3f2b8c1e-0a4d-4e7f-9b21-6c5d8e9f0a1b";
const unsub = signToken("unsubscribe", id, ring);
assert.ok(unsub.startsWith("v2."), "new links are versioned");
assert.deepEqual(verifyToken(unsub, "unsubscribe", ring), { id, stamp: "" });
assert.equal(verifyToken(unsub, "confirm", ring), null);
assert.equal(verifyToken(unsub, "unsubscribe", buildNewsletterTokenKeyring("t".repeat(40))), null);
assert.equal(verifyToken(unsub.slice(0, -1) + (unsub.endsWith("A") ? "B" : "A"), "unsubscribe", ring), null);

const oldV2 = signToken("unsubscribe", id, oldRing);
assert.deepEqual(verifyToken(oldV2, "unsubscribe", rotatedRing), { id, stamp: "" }, "previous key verifies pre-rotation v2 link");

function legacyToken(purpose: TokenPurpose, targetId: string, stamp: string, legacySecret: string): string {
  const b64 = (value: string) => Buffer.from(value).toString("base64url");
  const signature = createHmac("sha256", legacySecret)
    .update(`takatak-newsletter:${purpose}:${targetId}:${stamp}`)
    .digest("base64url")
    .slice(0, 32);
  return `${b64(targetId)}.${b64(stamp)}.${signature}`;
}
const legacy = legacyToken("unsubscribe", id, "", oldSecret);
assert.deepEqual(verifyToken(legacy, "unsubscribe", rotatedRing), { id, stamp: "" }, "legacy 3-part link survives rotation");

const otherId = "00000000-0000-4000-8000-000000000000";
const parts = unsub.split(".");
assert.equal(verifyToken([parts[0], parts[1], Buffer.from(otherId).toString("base64url"), parts[3], parts[4]].join("."), "unsubscribe", ring), null);
const conf = signToken("confirm", id, ring, "2026-10-31T14:00:00.000Z");
assert.equal(verifyToken(conf, "confirm", ring)?.stamp, "2026-10-31T14:00:00.000Z");
const cp = conf.split(".");
assert.equal(verifyToken([cp[0], cp[1], cp[2], Buffer.from("2026-11-01T00:00:00.000Z").toString("base64url"), cp[4]].join("."), "confirm", ring), null);
assert.equal(verifyToken(null, "unsubscribe", ring), null);

const proof = (givenAt: string): ConsentProof => ({
  version: CONSENT_VERSION, text: consentText("fr", sender), language: "fr", givenAt, sourcePage: "/", sourceHash: "h", method: "web_form_checkbox",
});
const now = new Date("2026-10-31T14:00:00Z");
let s = withConsent(null, proof(now.toISOString()), ["offers"]);
assert.equal(s.status, "pending");
assert.deepEqual(s.topics, []);
assert.deepEqual(s.pendingTopics, ["offers"]);
assert.ok(needsConfirmation(s));
assert.equal(maySend(s), false);
s = confirmed(s, now);
assert.equal(s.status, "confirmed");
assert.deepEqual(s.topics, ["offers"]);
assert.ok(maySend(s, "offers"));
s = unsubscribed(s, now);
assert.equal(s.status, "unsubscribed");
assert.equal(maySend(s), false);
assert.equal(confirmed(s, now).status, "unsubscribed");
assert.equal(s.consents.length, 1);

const again = withConsent(s, proof("2026-11-02T10:00:00Z"), ["tips"]);
assert.equal(again.status, "pending");
assert.deepEqual(again.pendingTopics, ["tips"]);
assert.equal(again.consents.length, 2);
assert.deepEqual(readState({ newsletter: again })?.status, "pending");
assert.equal(readState({ other: 1 }), null);

const offerOnly = confirmed(withConsent(null, proof(now.toISOString()), ["offers"]), now);
const escalation = withConsent(offerOnly, proof("2026-11-02T10:00:00.000Z"), ["offers", "tips"]);
assert.equal(escalation.status, "confirmed");
assert.deepEqual(escalation.topics, ["offers"]);
assert.deepEqual(escalation.pendingTopics, ["tips"]);
assert.ok(needsConfirmation(escalation));
assert.equal(maySend(escalation, "tips"), false);
const escalated = confirmed(escalation, new Date("2026-11-02T10:01:00Z"));
assert.deepEqual(escalated.topics, ["offers", "tips"]);
assert.deepEqual(escalated.pendingTopics, []);
assert.ok(maySend(escalated, "tips"));

const sameScope = withConsent(escalated, proof("2026-11-03T10:00:00.000Z"), ["offers"]);
assert.deepEqual(sameScope.topics, ["offers", "tips"]);
assert.deepEqual(sameScope.pendingTopics, []);
assert.equal(needsConfirmation(sameScope), false);

const pend = withConsent(null, proof("2026-10-31T14:00:00.000Z"), ["offers"]);
assert.ok(confirmLinkValid(pend, "2026-10-31T14:00:00.000Z", new Date("2026-11-10T00:00:00Z")));
assert.ok(!confirmLinkValid(pend, "2026-10-31T14:00:00.000Z", new Date("2026-11-20T00:00:00Z")));
assert.ok(!confirmLinkValid(withConsent(pend, proof("2026-11-02T10:00:00.000Z"), ["offers"]), "2026-10-31T14:00:00.000Z", new Date("2026-11-02T11:00:00Z")));

const legacyState = readState({ newsletter: { status: "pending", topics: ["news"], consents: [proof(now.toISOString())], confirmedAt: null, unsubscribedAt: null } });
assert.deepEqual(legacyState?.topics, [], "legacy pending topics are not exposed as confirmed");
assert.deepEqual(legacyState?.pendingTopics, ["news"]);
assert.deepEqual(confirmed(legacyState!, now).topics, ["news"]);

const mail = confirmationEmail("fr", sender, "https://takatak.ca/infolettre/confirmer?t=a", "https://takatak.ca/infolettre/desabonnement?t=b");
assert.ok(mail.text.includes("confirmer?t=a") && mail.text.includes("desabonnement?t=b") && mail.text.includes(sender.address));

const env = {
  WEBSITE_LEADS_ENABLED: "true",
  WEBSITE_LEADS_CLIENT_ID: "3f2b8c1e-0a4d-4e7f-9b21-6c5d8e9f0a1b",
  NEWSLETTER_TOKEN_SECRET: secret,
  NEWSLETTER_TOKEN_PREVIOUS_SECRETS: JSON.stringify([oldSecret]),
  NEWSLETTER_SENDER_ADDRESS: sender.address,
};
const cfg = readNewsletterConfig(env);
assert.ok(cfg.enabled && cfg.sender.name === "Groupe TAKATAK" && cfg.sender.address === sender.address);
assert.ok(cfg.enabled && cfg.keyring.previous.length === 1);
const noAddress = readNewsletterConfig({ ...env, NEWSLETTER_SENDER_ADDRESS: "" });
assert.ok(!noAddress.enabled && noAddress.missing.includes("NEWSLETTER_SENDER_ADDRESS"));
assert.ok(!readNewsletterConfig({ ...env, NEWSLETTER_TOKEN_SECRET: "short" }).enabled);

const linksWhileSignupOff = readNewsletterLinkConfig({ ...env, WEBSITE_LEADS_ENABLED: "false", NEWSLETTER_SENDER_ADDRESS: "" });
assert.ok(linksWhileSignupOff && linksWhileSignupOff.clientId === env.WEBSITE_LEADS_CLIENT_ID);
assert.equal(readNewsletterLinkConfig({ ...env, WEBSITE_LEADS_ENABLED: "false", WEBSITE_LEADS_CLIENT_ID: "" }), null);
assert.equal(readNewsletterLinkConfig({ ...env, NEWSLETTER_TOKEN_PREVIOUS_SECRETS: "not-json" }), null);

type Row = { id: string; clientId: string; leadSourceId: string; email: string; status: string; metadata: unknown; createdAt: Date };
const rows: Row[] = [];
const audits: string[] = [];
let sourceRow: { id: string; name: string } | null = null;
let n = 0;
let locks = 0;
let onLock: (() => void) | undefined;
const tx = {
  leadSource: {
    findFirst: async () => sourceRow,
    create: async ({ data }: { data: { name: string } }) => (sourceRow = { id: "src-1", name: data.name }),
  },
  lead: {
    findFirst: async ({ where }: { where: { email?: string; id?: string; leadSource?: { name: string } } }) =>
      rows.find((r) => (!where.email || r.email === where.email) && (!where.id || r.id === where.id) && (!where.leadSource || sourceRow?.name === where.leadSource.name)) ?? null,
    count: async () => rows.length,
    create: async ({ data }: { data: Omit<Row, "id" | "createdAt"> }) => {
      const row = { ...data, id: `00000000-0000-4000-8000-00000000000${++n}`, createdAt: new Date() } as Row;
      rows.push(row);
      return row;
    },
    update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => {
      const row = rows.find((r) => r.id === where.id)!;
      Object.assign(row, data);
      return row;
    },
  },
  auditLog: { create: async ({ data }: { data: { action: string } }) => void audits.push(data.action) },
  $executeRaw: async () => { locks += 1; const callback = onLock; onLock = undefined; callback?.(); return 0; },
};
const db = { $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx) } as unknown as NewsletterDb;
const clientId = env.WEBSITE_LEADS_CLIENT_ID;
const signup = { email: "a@b.ca", language: "fr" as const, topics: ["offers" as const], sourcePage: "/", consentVersion: CONSENT_VERSION };

async function storeTests() {
  const t0 = new Date("2026-10-31T14:00:00Z");
  const first = await recordSignup(db, { clientId, signup, proof: proof(t0.toISOString()), now: t0 });
  assert.equal(first.status, "pending");
  assert.equal(first.sendConfirmation, true);
  assert.equal(first.stamp, t0.toISOString());
  assert.equal(locks, 1);
  assert.deepEqual(readState(rows[0].metadata)?.consents[0]?.topics, ["offers"], "stored proof carries exact topic scope");

  const t1 = new Date(t0.getTime() + 60_000);
  const repeat = await recordSignup(db, { clientId, signup, proof: proof(t1.toISOString()), now: t1 });
  assert.equal(repeat.sendConfirmation, false);
  assert.equal(rows.length, 1);
  assert.equal(await applyLink(db, { clientId, id: first.id, action: "confirm", stamp: "2026-01-01T00:00:00.000Z", now: t1 }), "expired_link");
  assert.equal(await applyLink(db, { clientId, id: first.id, action: "confirm", stamp: first.stamp, now: t1 }), "confirmed");
  assert.deepEqual(readState(rows[0].metadata)?.topics, ["offers"]);

  const t2 = new Date(t0.getTime() + 20 * 60_000);
  const more = await recordSignup(db, {
    clientId,
    signup: { ...signup, topics: ["offers", "tips"] },
    proof: proof(t2.toISOString()),
    now: t2,
  });
  assert.equal(more.status, "confirmed");
  assert.equal(more.sendConfirmation, true);
  assert.deepEqual(readState(rows[0].metadata)?.topics, ["offers"]);
  assert.deepEqual(readState(rows[0].metadata)?.pendingTopics, ["tips"]);
  assert.deepEqual(readState(rows[0].metadata)?.consents.at(-1)?.topics, ["offers", "tips"], "topic escalation proof records requested scope");

  const duplicateMore = await recordSignup(db, {
    clientId,
    signup: { ...signup, topics: ["offers", "tips"] },
    proof: proof(new Date(t2.getTime() + 60_000).toISOString()),
    now: new Date(t2.getTime() + 60_000),
  });
  assert.equal(duplicateMore.sendConfirmation, false);

  // Simulate a newer signup winning the lock just before an old link obtains it.
  // The link must read that committed state, not its pre-lock view.
  const beforeLock = rows[0].metadata;
  const newer = new Date(t2.getTime() + 90_000);
  const oldState = readState(beforeLock)!;
  onLock = () => {
    rows[0].metadata = { newsletter: withConsent(oldState, proof(newer.toISOString()), ["offers", "news"]) };
  };
  const locksBefore = locks;
  assert.equal(await applyLink(db, { clientId, id: first.id, action: "confirm", stamp: more.stamp, now: new Date(t2.getTime() + 100_000) }), "expired_link");
  assert.equal(locks, locksBefore + 1, "link action obtains the signup lock");
  assert.equal(maySend(readState(rows[0].metadata), "news"), false);
  // Restore the fixture to verify the original happy-path proof and audit.
  rows[0].metadata = beforeLock;
  assert.equal(await applyLink(db, { clientId, id: first.id, action: "confirm", stamp: more.stamp, now: new Date(t2.getTime() + 120_000) }), "confirmed");
  assert.deepEqual(readState(rows[0].metadata)?.topics, ["offers", "tips"]);
  assert.deepEqual(readState(rows[0].metadata)?.pendingTopics, []);

  assert.equal(await applyLink(db, { clientId, id: first.id, action: "unsubscribe", now: new Date(t2.getTime() + 180_000) }), "unsubscribed");
  assert.equal(rows[0].status, "archived");
  assert.equal(readState(rows[0].metadata)?.consents.length, 2);
  assert.equal(await applyLink(db, { clientId, id: "00000000-0000-4000-8000-000000000099", action: "unsubscribe" }), null);
  assert.deepEqual(audits, [
    "newsletter_consent_recorded",
    "newsletter_confirmed",
    "newsletter_consent_recorded",
    "newsletter_topics_confirmed",
    "newsletter_unsubscribed",
  ]);
}

storeTests().then(
  () => console.log("newsletter tests: OK"),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
