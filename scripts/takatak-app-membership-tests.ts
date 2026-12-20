import assert from "node:assert/strict";
import { selectTakatakAppMembership } from "../src/lib/integrations/master-api/takatak-app-membership";

const user = "11111111-1111-4111-8111-111111111111";
const client = "22222222-2222-4222-8222-222222222222";
const base = { id: "identity-1", accountStatus: "active", primaryEmailVerified: true,
  profile: { authUserId: user, status: "active", memberships: [{ id: "membership-1", clientId: client }] } };
assert.deepEqual(selectTakatakAppMembership(base, user, client), {
  subjectId: "identity-1", tenantId: client, membershipId: "membership-1",
});
assert.equal(selectTakatakAppMembership(null, user, client), null);
assert.equal(selectTakatakAppMembership({ ...base, accountStatus: "suspended" }, user, client), null);
assert.equal(selectTakatakAppMembership({ ...base, primaryEmailVerified: false }, user, client), null);
assert.equal(selectTakatakAppMembership({ ...base, profile: null }, user, client), null);
assert.equal(selectTakatakAppMembership({ ...base, profile: { ...base.profile, status: "disabled" } }, user, client), null);
assert.equal(selectTakatakAppMembership({ ...base, profile: { ...base.profile, authUserId: "33333333-3333-4333-8333-333333333333" } }, user, client), null);
assert.equal(selectTakatakAppMembership({ ...base, profile: { ...base.profile, memberships: [] } }, user, client), null);
assert.equal(selectTakatakAppMembership({ ...base, profile: { ...base.profile, memberships: [
  ...base.profile.memberships, { id: "membership-2", clientId: "44444444-4444-4444-8444-444444444444" },
] } }, user, client), null);
assert.equal(selectTakatakAppMembership({ ...base, profile: { ...base.profile, memberships: [{ id: "membership-other", clientId: "44444444-4444-4444-8444-444444444444" }] } }, user, client), null);
console.log("TAKATAK-APP membership policy tests: OK");
