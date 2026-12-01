import assert from "node:assert/strict";

import {
  applyPackagePaymentEvent,
  buildCheckoutSessionParams,
  checkPayable,
  isPackagePaymentEnabled,
} from "../src/lib/website-leads/package-payment";

let checks = 0;
const ok = (fn: () => void) => { fn(); checks += 1; };

const lead = {
  id: "11111111-2222-4333-8444-555555555555",
  email: "a@b.ca",
  metadata: { kind: "package_order", authUserId: "u1", order: { title: "Logo", tierName: "Pro", totalCents: 12000 } },
};

ok(() => assert.equal(isPackagePaymentEnabled({}), false));
ok(() => assert.equal(isPackagePaymentEnabled({ WEBSITE_PACKAGE_PAYMENT_ENABLED: "1" }), false));
ok(() => assert.equal(isPackagePaymentEnabled({ WEBSITE_PACKAGE_PAYMENT_ENABLED: "1", STRIPE_SECRET_KEY: "x" }), true));
ok(() => assert.equal(checkPayable(lead, "u1").ok, true));
ok(() => assert.deepEqual(checkPayable(lead, "u2"), { ok: false, reason: "not_owner" }));
ok(() => assert.deepEqual(checkPayable({ ...lead, metadata: { ...lead.metadata, kind: "project_request" } }, "u1"), { ok: false, reason: "not_package_order" }));
ok(() => assert.deepEqual(checkPayable({ ...lead, metadata: { ...lead.metadata, payment: { status: "paid" } } }, "u1"), { ok: false, reason: "already_paid" }));
ok(() => assert.deepEqual(checkPayable({ ...lead, metadata: { ...lead.metadata, order: { totalCents: 0 } } }, "u1"), { ok: false, reason: "no_amount" }));

const params = buildCheckoutSessionParams({
  leadId: lead.id, reference: "11111111", email: lead.email,
  order: { title: "Logo", tierName: "Pro", totalCents: 12000 }, origin: "https://takatak.ca", lang: "fr",
});
ok(() => assert.equal(params.mode, "payment"));
ok(() => assert.equal(params.line_items?.[0].price_data?.currency, "cad"));
ok(() => assert.equal(params.line_items?.[0].price_data?.unit_amount, 12000));
ok(() => assert.equal(params.success_url, "https://takatak.ca/checkout?paid=11111111"));

function fakeDb(meta: Record<string, unknown>) {
  const state = { meta, updates: 0, notes: 0 };
  const db: any = {
    lead: {
      findUnique: async () => ({ id: lead.id, clientId: "c1", metadata: state.meta, message: "m" }),
      update: async (a: any) => { state.meta = a.data.metadata; state.updates += 1; },
    },
    auditLog: { create: async () => {} },
    notification: { create: async () => { state.notes += 1; } },
    $transaction: async (fn: any) => fn(db),
  };
  return { db, state };
}
const event = (over: Record<string, unknown> = {}) => ({
  type: "checkout.session.completed",
  data: { object: { id: "cs_1", payment_status: "paid", currency: "cad", amount_total: 12000, metadata: { purpose: "website_package_order", leadId: lead.id }, ...over } },
}) as any;

async function main() {
  const a = fakeDb(lead.metadata);
  assert.deepEqual(await applyPackagePaymentEvent(a.db, event()), { applied: true }); checks += 1;
  assert.equal(a.state.updates, 1); checks += 1;
  assert.deepEqual(await applyPackagePaymentEvent(a.db, event()), { applied: false, reason: "already_applied" }); checks += 1;
  assert.equal(a.state.updates, 1); checks += 1;
  const b = fakeDb(lead.metadata);
  assert.deepEqual(await applyPackagePaymentEvent(b.db, event({ amount_total: 100 })), { applied: false, reason: "amount_mismatch" }); checks += 1;
  assert.deepEqual(await applyPackagePaymentEvent(b.db, event({ payment_status: "unpaid" })), { applied: false, reason: "not_paid_yet" }); checks += 1;
  assert.deepEqual(await applyPackagePaymentEvent(b.db, event({ metadata: { purpose: "other" } })), { applied: false, reason: "not_package_payment" }); checks += 1;
  assert.equal(b.state.updates, 0); checks += 1;
  console.log(`website-package-payment: ${checks} checks passed`);
}
main();

import { cleanProjectDetails, findPaidLeadByReference } from "../src/lib/website-leads/project-details";
{
  const good = cleanProjectDetails({ reference: "11111111", business: "Café", goals: "Vendre", phone: "514 555 0100" });
  assert.equal(good.ok, true);
  assert.equal(cleanProjectDetails({ reference: "x", business: "", goals: "" }).ok, false);
  assert.equal(cleanProjectDetails({ reference: "11111111", business: "a", goals: "b", phone: "abc" }).ok, false);
  const leads = [{ id: "11111111-2222-4333-8444-555555555555", metadata: { payment: { status: "paid" } } }];
  assert.ok(findPaidLeadByReference(leads, "11111111"));
  assert.equal(findPaidLeadByReference(leads, "99999999"), null);
  assert.equal(findPaidLeadByReference([{ id: leads[0].id, metadata: {} }], "11111111"), null);
  console.log("project-details: 6 checks passed");
}
