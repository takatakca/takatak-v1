// Phase 15A — TWO-TENANT ISOLATION TEST against a real Postgres database.
// Creates two clients with REAL rows in every module, two client-scoped
// profiles, then calls the REAL data-layer functions with explicit access
// contexts and asserts zero cross-tenant leakage. Exits nonzero on ANY leak.
//
// Run with DATABASE_URL/DIRECT_URL pointing at a DISPOSABLE database:
//   DATABASE_URL=... DIRECT_URL=... npx tsx --require ./scripts/register-server-only.cjs scripts/check-tenant-isolation.ts
import { randomUUID } from "node:crypto";

import { getPrisma } from "../src/lib/db/prisma";
import { getSocialOverviewData, getSocialPostsData } from "../src/lib/social/social-data";
import { getWebHostingOverviewData } from "../src/lib/web-hosting/web-hosting-data";
import { getAiStudioOverviewData } from "../src/lib/ai/ai-data";
import { getReportsOverviewData, getReportPreviewData } from "../src/lib/reports/reporting-data";
import { getLocalListingsOverviewData } from "../src/lib/local-listings/local-listings-data";
import { getLeadsOverviewData, getLeadContactsData } from "../src/lib/leads/leads-data";
import { getDashboardOverviewData } from "../src/lib/db/dashboard-data";
import {
  getCustomerDatabasePage,
  getCustomerDetailData,
} from "../src/lib/customers/customer-data";
import { getAdminClientsData } from "../src/lib/admin/admin-data";
import {
  computeTenantAccess,
  type TenantAccess,
  type TenantAccessInput,
} from "../src/lib/security/tenant-access";
import { ACTIVE_CLIENT_COOKIE } from "../src/lib/security/access-context";
import { bindActiveClientCookie } from "../src/lib/security/authenticated-identity";
import { getRuntimeInfo } from "../src/lib/security/runtime-mode";
import { reportWorkspaceSelection } from "../src/lib/security/workspace-selection";
import { applyWorkspaceCookieClear } from "../src/lib/security/workspace-cookie-mutation";
import { assertProfileCanManageSocialAccounts } from "../src/lib/social/connections/social-connection-auth";
import { resolveBrandSessionContext } from "../src/lib/security/brand-context";

const prismaOrNull = getPrisma();
if (!prismaOrNull) {
  console.error("[tenant-isolation] DATABASE_URL is required");
  process.exit(1);
}
const prisma = prismaOrNull;
let failures = 0;
function assert(name: string, ok: boolean, detail = "") {
  if (ok) console.log(`  PASS ${name}`);
  else { failures++; console.error(`  FAIL ${name} ${detail}`); }
}

const scopedAccess = (clientId: string, profileId: string): Extract<TenantAccess, { mode: "client_scoped" }> => ({
  mode: "client_scoped",
  profileId,
  role: "manager",
  allowedClientIds: [clientId],
  activeClientId: clientId,
  customPermissions: [],
  deniedPermissions: [],
});
const adminAccess: TenantAccess = {
  mode: "platform_admin",
  profileId: "test",
  role: "owner",
  allowedClientIds: "all",
  customPermissions: [],
  deniedPermissions: [],
};
const deniedAccess: TenantAccess = { mode: "denied", reason: "membership_missing" };

const runtime = getRuntimeInfo();

function accessInput(
  partial: Partial<TenantAccessInput>,
): TenantAccessInput {
  return {
    runtime,
    authenticated: true,
    databaseAvailable: true,
    profile: null,
    memberships: [],
    requestedClientId: null,
    ...partial,
  };
}

async function makeTenant(tag: string) {
  const client = await prisma.client.create({ data: { name: `Isolation ${tag}`, status: "active" } });
  const brand = await prisma.businessBrand.create({ data: { clientId: client.id, name: `Brand ${tag}`, status: "active" } });
  await prisma.socialPost.create({ data: { clientId: client.id, businessBrandId: brand.id, platform: "linkedin", caption: `SECRET-${tag}-POST`, status: "draft" } });
  await prisma.domainAsset.create({ data: { clientId: client.id, businessBrandId: brand.id, domainName: `secret-${tag.toLowerCase()}.demo`, registrar: "internal_demo", status: "planned" } });
  await prisma.brandVoice.create({ data: { clientId: client.id, businessBrandId: brand.id, name: `SECRET-${tag}-VOICE`, tone: `secret ${tag}` } });
  await prisma.report.create({ data: { clientId: client.id, businessBrandId: brand.id, type: "client_summary", title: `SECRET-${tag}-REPORT`, status: "draft", summary: `secret ${tag}` } });
  await prisma.localListing.create({ data: { clientId: client.id, businessBrandId: brand.id, provider: "internal_demo", name: `SECRET-${tag}-LISTING`, platformName: "Internal", status: "draft" } });
  await prisma.lead.create({ data: { clientId: client.id, businessBrandId: brand.id, name: `SECRET-${tag}-LEAD`, email: `${tag.toLowerCase()}@example.test`, status: "new_internal" } });
  return { client, brand };
}

async function makeProfile(input: {
  email: string;
  status: "active" | "disabled";
  role: "user" | "owner";
  clientId?: string;
}) {
  const profile = await prisma.profile.create({
    data: {
      authUserId: randomUUID(),
      email: input.email,
      displayName: input.email,
      firstName: "Iso",
      lastName: input.email.split("@")[0] ?? "User",
      role: input.role,
      status: input.status,
    },
  });
  if (input.clientId) {
    await prisma.clientMembership.create({
      data: {
        profileId: profile.id,
        clientId: input.clientId,
        role: "owner",
        status: "active",
      },
    });
  }
  return profile;
}

async function main() {
  console.log("[tenant-isolation] preparing two tenants with real module rows…");
  const A = await makeTenant("AAA");
  const B = await makeTenant("BBB");
  const stamp = Date.now().toString(36);
  const profileA = await makeProfile({
    email: `iso-a-${stamp}@example.test`,
    status: "active",
    role: "user",
    clientId: A.client.id,
  });
  const profileB = await makeProfile({
    email: `iso-b-${stamp}@example.test`,
    status: "active",
    role: "user",
    clientId: B.client.id,
  });
  const profileC = await makeProfile({
    email: `iso-c-${stamp}@example.test`,
    status: "active",
    role: "user",
  });
  const profileDisabled = await makeProfile({
    email: `iso-disabled-${stamp}@example.test`,
    status: "disabled",
    role: "user",
    clientId: A.client.id,
  });
  const profileAdmin = await makeProfile({
    email: `iso-admin-${stamp}@example.test`,
    status: "active",
    role: "owner",
  });

  const asA = scopedAccess(A.client.id, profileA.id);
  const asB = scopedAccess(B.client.id, profileB.id);
  const membershipA: TenantAccessInput["memberships"] = [
    {
      clientId: A.client.id,
      clientStatus: "active",
      role: "owner",
      status: "active",
      customPermissions: [],
      deniedPermissions: [],
    },
  ];
  const membershipB: TenantAccessInput["memberships"] = [
    {
      clientId: B.client.id,
      clientStatus: "active",
      role: "owner",
      status: "active",
      customPermissions: [],
      deniedPermissions: [],
    },
  ];

  console.log("[tenant-isolation] request-independent tenant resolution");
  const resolvedA = computeTenantAccess(
    accessInput({
      profile: { id: profileA.id, role: "user", status: "active" },
      memberships: membershipA,
      requestedClientId: A.client.id,
    }),
  );
  const resolvedAasB = computeTenantAccess(
    accessInput({
      profile: { id: profileA.id, role: "user", status: "active" },
      memberships: membershipA,
      requestedClientId: B.client.id,
    }),
  );
  const resolvedB = computeTenantAccess(
    accessInput({
      profile: { id: profileB.id, role: "user", status: "active" },
      memberships: membershipB,
      requestedClientId: B.client.id,
    }),
  );
  const resolvedC = computeTenantAccess(
    accessInput({
      profile: { id: profileC.id, role: "user", status: "active" },
      memberships: [],
      requestedClientId: A.client.id,
    }),
  );
  const resolvedDisabled = computeTenantAccess(
    accessInput({
      profile: { id: profileDisabled.id, role: "user", status: "disabled" },
      memberships: membershipA,
      requestedClientId: A.client.id,
    }),
  );
  const resolvedAdmin = computeTenantAccess(
    accessInput({
      profile: { id: profileAdmin.id, role: "owner", status: "active" },
      memberships: [],
      requestedClientId: null,
    }),
  );

  assert(
    "tenant resolution works outside a Next.js request context",
    resolvedA.mode === "client_scoped" && resolvedA.activeClientId === A.client.id,
    JSON.stringify(resolvedA),
  );
  const aasBStayedOnA =
    resolvedAasB.mode === "client_scoped" &&
    resolvedAasB.activeClientId === A.client.id &&
    resolvedAasB.activeClientId !== B.client.id &&
    Array.isArray(resolvedAasB.allowedClientIds) &&
    resolvedAasB.allowedClientIds.includes(A.client.id) &&
    !resolvedAasB.allowedClientIds.includes(B.client.id);
  assert(
    "A requesting Workspace B stays only on A or is denied",
    resolvedAasB.mode === "denied" || aasBStayedOnA,
    JSON.stringify(resolvedAasB),
  );
  assert(
    "B never appears in A's allowedClientIds",
    resolvedA.mode === "client_scoped" &&
      !resolvedA.allowedClientIds.includes(B.client.id),
  );
  assert(
    "User B remains isolated from A",
    resolvedB.mode === "client_scoped" &&
      resolvedB.activeClientId === B.client.id &&
      !resolvedB.allowedClientIds.includes(A.client.id),
  );
  assert(
    "User C has no workspace",
    resolvedC.mode === "denied",
    JSON.stringify(resolvedC),
  );
  assert(
    "disabled profiles fail closed",
    resolvedDisabled.mode === "denied" &&
      resolvedDisabled.reason === "profile_disabled",
    JSON.stringify(resolvedDisabled),
  );
  assert(
    "platform-admin behavior remains explicit and labeled",
    resolvedAdmin.mode === "platform_admin" &&
      resolvedAdmin.allowedClientIds === "all" &&
      resolvedAdmin.role === "owner",
    JSON.stringify(resolvedAdmin),
  );

  const stolenCookie = bindActiveClientCookie(profileA.authUserId, B.client.id);
  const selection = reportWorkspaceSelection({
    access: resolvedAasB,
    rawClientCookie: stolenCookie,
    authUserId: profileA.authUserId,
  });
  assert(
    "invalid cookie state is reported to the request boundary",
    selection.shouldClearWorkspaceCookie === true &&
      selection.requestedClientId === B.client.id &&
      (selection.staleWorkspaceSelection || selection.invalidWorkspaceCookie),
    JSON.stringify(selection),
  );

  const deletedStandalone: string[] = [];
  const mutatedStandalone = applyWorkspaceCookieClear(
    selection.shouldClearWorkspaceCookie,
    ACTIVE_CLIENT_COOKIE,
    undefined,
  );
  assert(
    "no cookie mutation occurs in standalone/background execution",
    mutatedStandalone === false && deletedStandalone.length === 0,
  );

  const deletedAtBoundary: string[] = [];
  const mutatedAtBoundary = applyWorkspaceCookieClear(
    selection.shouldClearWorkspaceCookie,
    ACTIVE_CLIENT_COOKIE,
    {
      delete: (name) => {
        deletedAtBoundary.push(name);
      },
    },
  );
  assert(
    "request-boundary code clears the invalid cookie safely",
    mutatedAtBoundary === true &&
      deletedAtBoundary.length === 1 &&
      deletedAtBoundary[0] === ACTIVE_CLIENT_COOKIE,
  );

  const brandOutsideRequest = await resolveBrandSessionContext(
    {
      mode: "client_scoped",
      profileId: profileA.id,
      role: "owner",
      allowedClientIds: [A.client.id],
      activeClientId: A.client.id,
      customPermissions: [],
      deniedPermissions: [],
    },
    B.brand.id,
  );
  assert(
    "brand resolver reports a stale foreign brand without mutating cookies",
    brandOutsideRequest.staleBrandCookie === true &&
      brandOutsideRequest.activeBrandId !== B.brand.id,
  );

  await assertProfileCanManageSocialAccounts(prisma, {
    clientId: A.client.id,
    profileId: profileA.id,
  });
  assert("social authorization remains tenant-scoped for A", true);
  let stolenSocial = false;
  try {
    await assertProfileCanManageSocialAccounts(prisma, {
      clientId: B.client.id,
      profileId: profileA.id,
    });
    stolenSocial = true;
  } catch {
    stolenSocial = false;
  }
  assert("A cannot authorize social connections in Workspace B", stolenSocial === false);


  console.log("[tenant-isolation] Customer Database CRM relations:");
  const crmA = await prisma.customerProfile.create({
    data: {
      clientId: A.client.id,
      businessBrandId: B.brand.id,
      externalKey: `crm-a-${stamp}`,
      displayName: `SECRET-CRM-A-${stamp}`,
    },
  });
  const crmB = await prisma.customerProfile.create({
    data: {
      clientId: B.client.id,
      businessBrandId: A.brand.id,
      externalKey: `crm-b-${stamp}`,
      displayName: `SECRET-CRM-B-${stamp}`,
    },
  });
  const crmReservationA = await prisma.customerReservation.create({
    data: {
      clientId: A.client.id,
      businessBrandId: A.brand.id,
      customerProfileId: crmA.id,
      reservationNumber: `CRM-A-RES-${stamp}`,
      sourceSystem: "tenant-isolation-test",
    },
  });
  const crmReservationB = await prisma.customerReservation.create({
    data: {
      clientId: B.client.id,
      businessBrandId: B.brand.id,
      customerProfileId: crmB.id,
      reservationNumber: `CRM-B-RES-${stamp}`,
      sourceSystem: "tenant-isolation-test",
    },
  });
  await prisma.customerReservation.create({
    data: {
      clientId: B.client.id,
      businessBrandId: B.brand.id,
      customerProfileId: crmA.id,
      reservationNumber: `CRM-B-FOREIGN-RES-${stamp}`,
      sourceSystem: "tenant-isolation-test",
    },
  });
  await prisma.customerReservation.create({
    data: {
      clientId: A.client.id,
      businessBrandId: A.brand.id,
      customerProfileId: crmB.id,
      reservationNumber: `CRM-A-FOREIGN-RES-${stamp}`,
      sourceSystem: "tenant-isolation-test",
    },
  });
  await prisma.customerInteraction.createMany({
    data: [
      {
        clientId: A.client.id,
        customerProfileId: crmA.id,
        externalKey: `crm-a-interaction-${stamp}`,
        subject: `SECRET-CRM-A-INTERACTION-${stamp}`,
      },
      {
        clientId: B.client.id,
        customerProfileId: crmB.id,
        externalKey: `crm-b-interaction-${stamp}`,
        subject: `SECRET-CRM-B-INTERACTION-${stamp}`,
      },
      {
        clientId: B.client.id,
        customerProfileId: crmA.id,
        externalKey: `crm-b-foreign-interaction-${stamp}`,
        subject: `SECRET-CRM-B-FOREIGN-INTERACTION-${stamp}`,
      },
      {
        clientId: A.client.id,
        customerProfileId: crmB.id,
        externalKey: `crm-a-foreign-interaction-${stamp}`,
        subject: `SECRET-CRM-A-FOREIGN-INTERACTION-${stamp}`,
      },
    ],
  });
  await prisma.customerSourceEvidence.createMany({
    data: [
      {
        clientId: A.client.id,
        customerProfileId: crmA.id,
        customerReservationId: crmReservationA.id,
        externalKey: `crm-a-evidence-${stamp}`,
        sourceType: "test",
        sourceSystem: "tenant-isolation-test",
        subject: `SECRET-CRM-A-EVIDENCE-${stamp}`,
      },
      {
        clientId: B.client.id,
        customerProfileId: crmB.id,
        customerReservationId: crmReservationB.id,
        externalKey: `crm-b-evidence-${stamp}`,
        sourceType: "test",
        sourceSystem: "tenant-isolation-test",
        subject: `SECRET-CRM-B-EVIDENCE-${stamp}`,
      },
      {
        clientId: B.client.id,
        customerProfileId: crmA.id,
        customerReservationId: crmReservationB.id,
        externalKey: `crm-b-foreign-evidence-${stamp}`,
        sourceType: "test",
        sourceSystem: "tenant-isolation-test",
        subject: `SECRET-CRM-B-FOREIGN-EVIDENCE-${stamp}`,
      },
      {
        clientId: A.client.id,
        customerProfileId: crmB.id,
        customerReservationId: crmReservationA.id,
        externalKey: `crm-a-foreign-evidence-${stamp}`,
        sourceType: "test",
        sourceSystem: "tenant-isolation-test",
        subject: `SECRET-CRM-A-FOREIGN-EVIDENCE-${stamp}`,
      },
    ],
  });

  const crmPageA = await getCustomerDatabasePage(asA, `SECRET-CRM-A-${stamp}`);
  const crmPageB = await getCustomerDatabasePage(asB, `SECRET-CRM-B-${stamp}`);
  assert(
    "CRM list scopes brand names and related counts to Workspace A",
    crmPageA.source === "database" &&
      crmPageA.total === 1 &&
      crmPageA.customers[0]?.id === crmA.id &&
      crmPageA.customers[0]?.brandName === null &&
      crmPageA.customers[0]?.reservationCount === 1 &&
      crmPageA.customers[0]?.interactionCount === 1 &&
      crmPageA.customers[0]?.sourceCount === 1,
    JSON.stringify(crmPageA),
  );
  assert(
    "CRM list scopes brand names and related counts to Workspace B",
    crmPageB.source === "database" &&
      crmPageB.total === 1 &&
      crmPageB.customers[0]?.id === crmB.id &&
      crmPageB.customers[0]?.brandName === null &&
      crmPageB.customers[0]?.reservationCount === 1 &&
      crmPageB.customers[0]?.interactionCount === 1 &&
      crmPageB.customers[0]?.sourceCount === 1,
    JSON.stringify(crmPageB),
  );
  const foreignReservationSearch = await getCustomerDatabasePage(
    asA,
    `CRM-B-FOREIGN-RES-${stamp}`,
  );
  assert(
    "CRM reservation search does not match another workspace's related reservation",
    foreignReservationSearch.source === "database" && foreignReservationSearch.total === 0,
    JSON.stringify(foreignReservationSearch),
  );

  const crmDetailA = await getCustomerDetailData(asA, crmA.id);
  const crmDetailB = await getCustomerDetailData(asB, crmB.id);
  assert(
    "CRM detail excludes foreign reservations, interactions, evidence and brands for A",
    crmDetailA.source === "database" &&
      crmDetailA.customer.brandName === null &&
      crmDetailA.customer.reservationCount === 1 &&
      crmDetailA.customer.interactionCount === 1 &&
      crmDetailA.customer.sourceCount === 1 &&
      crmDetailA.customer.reservations.length === 1 &&
      crmDetailA.customer.interactions.length === 1 &&
      crmDetailA.customer.evidence.length === 1 &&
      !JSON.stringify(crmDetailA).includes("CRM-B-FOREIGN") &&
      !JSON.stringify(crmDetailA).includes("SECRET-CRM-B"),
    JSON.stringify(crmDetailA),
  );
  assert(
    "CRM detail excludes foreign reservations, interactions, evidence and brands for B",
    crmDetailB.source === "database" &&
      crmDetailB.customer.brandName === null &&
      crmDetailB.customer.reservationCount === 1 &&
      crmDetailB.customer.interactionCount === 1 &&
      crmDetailB.customer.sourceCount === 1 &&
      crmDetailB.customer.reservations.length === 1 &&
      crmDetailB.customer.interactions.length === 1 &&
      crmDetailB.customer.evidence.length === 1 &&
      !JSON.stringify(crmDetailB).includes("CRM-A-FOREIGN") &&
      !JSON.stringify(crmDetailB).includes("SECRET-CRM-A"),
    JSON.stringify(crmDetailB),
  );
  const adminCrm = await getCustomerDetailData(adminAccess, crmA.id);
  assert(
    "platform-admin CRM detail remains global and can inspect cross-tenant integrity",
    adminCrm.source === "database" &&
      adminCrm.customer.reservations.length === 2 &&
      adminCrm.customer.interactions.length === 2 &&
      adminCrm.customer.evidence.length === 2,
    JSON.stringify(adminCrm),
  );

  console.log("[tenant-isolation] CRM per-brand member restrictions:");
  const crmOtherBrand = await prisma.businessBrand.create({
    data: {
      clientId: A.client.id,
      name: `CRM restricted brand ${stamp}`,
      status: "active",
    },
  });
  const crmBrandAllowed = await prisma.customerProfile.create({
    data: {
      clientId: A.client.id,
      businessBrandId: A.brand.id,
      externalKey: `crm-brand-allowed-${stamp}`,
      displayName: `SECRET-CRM-BRAND-ALLOWED-${stamp}`,
    },
  });
  const crmBrandDenied = await prisma.customerProfile.create({
    data: {
      clientId: A.client.id,
      businessBrandId: crmOtherBrand.id,
      externalKey: `crm-brand-denied-${stamp}`,
      displayName: `SECRET-CRM-BRAND-DENIED-${stamp}`,
    },
  });
  const crmAllowedReservation = await prisma.customerReservation.create({
    data: {
      clientId: A.client.id,
      businessBrandId: A.brand.id,
      customerProfileId: crmBrandAllowed.id,
      reservationNumber: `CRM-BRAND-ALLOWED-RES-${stamp}`,
      sourceSystem: "tenant-isolation-test",
    },
  });
  const crmOtherBrandReservation = await prisma.customerReservation.create({
    data: {
      clientId: A.client.id,
      businessBrandId: crmOtherBrand.id,
      customerProfileId: crmBrandAllowed.id,
      reservationNumber: `CRM-BRAND-DENIED-RES-${stamp}`,
      sourceSystem: "tenant-isolation-test",
    },
  });
  await prisma.customerSourceEvidence.createMany({
    data: [
      {
        clientId: A.client.id,
        customerProfileId: crmBrandAllowed.id,
        customerReservationId: crmAllowedReservation.id,
        externalKey: `crm-brand-allowed-evidence-${stamp}`,
        sourceType: "test",
        sourceSystem: "tenant-isolation-test",
        subject: `CRM-BRAND-ALLOWED-EVIDENCE-${stamp}`,
      },
      {
        clientId: A.client.id,
        customerProfileId: crmBrandAllowed.id,
        customerReservationId: crmOtherBrandReservation.id,
        externalKey: `crm-brand-denied-evidence-${stamp}`,
        sourceType: "test",
        sourceSystem: "tenant-isolation-test",
        subject: `CRM-BRAND-DENIED-EVIDENCE-${stamp}`,
      },
    ],
  });
  const crmLimitedProfile = await makeProfile({
    email: `crm-brand-limited-${stamp}@example.test`,
    status: "active",
    role: "user",
    clientId: A.client.id,
  });
  const crmLimitedMembership = await prisma.clientMembership.findFirstOrThrow({
    where: { clientId: A.client.id, profileId: crmLimitedProfile.id },
  });
  await prisma.clientMembership.update({
    where: { id: crmLimitedMembership.id },
    data: { role: "manager" },
  });
  await prisma.clientMembershipBrandAccess.create({
    data: {
      membershipId: crmLimitedMembership.id,
      clientId: A.client.id,
      businessBrandId: A.brand.id,
    },
  });
  const crmBrandLimitedAccess = scopedAccess(A.client.id, crmLimitedProfile.id);
  const crmBrandList = await getCustomerDatabasePage(crmBrandLimitedAccess);
  assert(
    "CRM list applies assigned-brand visibility inside the workspace",
    crmBrandList.source === "database" &&
      crmBrandList.total === 1 &&
      crmBrandList.customers[0]?.id === crmBrandAllowed.id &&
      crmBrandList.customers[0]?.brandName === A.brand.name,
    JSON.stringify(crmBrandList),
  );
  const crmDeniedBrandSearch = await getCustomerDatabasePage(
    crmBrandLimitedAccess,
    `SECRET-CRM-BRAND-DENIED-${stamp}`,
  );
  assert(
    "CRM search cannot discover a customer belonging to an unassigned brand",
    crmDeniedBrandSearch.source === "database" && crmDeniedBrandSearch.total === 0,
    JSON.stringify(crmDeniedBrandSearch),
  );
  const crmDeniedBrandDetail = await getCustomerDetailData(
    crmBrandLimitedAccess,
    crmBrandDenied.id,
  );
  assert(
    "CRM direct-ID detail lookup cannot open a customer in an unassigned brand",
    crmDeniedBrandDetail.source === "not_found",
    JSON.stringify(crmDeniedBrandDetail),
  );
  const crmAllowedBrandDetail = await getCustomerDetailData(
    crmBrandLimitedAccess,
    crmBrandAllowed.id,
  );
  assert(
    "CRM detail, counts and evidence also respect assigned-brand visibility",
    crmAllowedBrandDetail.source === "database" &&
      crmAllowedBrandDetail.customer.brandName === A.brand.name &&
      crmAllowedBrandDetail.customer.reservations.length === 1 &&
      crmAllowedBrandDetail.customer.reservationCount === 1 &&
      crmAllowedBrandDetail.customer.evidence.length === 1 &&
      crmAllowedBrandDetail.customer.sourceCount === 1 &&
      !JSON.stringify(crmAllowedBrandDetail).includes("CRM-BRAND-DENIED"),
    JSON.stringify(crmAllowedBrandDetail),
  );
  const crmDeniedBrandReservationSearch = await getCustomerDatabasePage(
    crmBrandLimitedAccess,
    `CRM-BRAND-DENIED-RES-${stamp}`,
  );
  assert(
    "CRM reservation search excludes reservations on unassigned brands",
    crmDeniedBrandReservationSearch.source === "database" &&
      crmDeniedBrandReservationSearch.total === 0,
    JSON.stringify(crmDeniedBrandReservationSearch),
  );

  // The negative cases above intentionally cross tenant boundaries. Turn only
  // those eight synthetic links into positive cases before the read-only audit.
  const fixtures = [
    { tenant: A, foreign: B, own: crmA, other: crmB, tag: "a", receipt: crmReservationA, access: asA },
    { tenant: B, foreign: A, own: crmB, other: crmA, tag: "b", receipt: crmReservationB, access: asB },
  ];
  await prisma.$transaction(async (tx) => {
    for (const { tenant, foreign, own, other, tag, receipt } of fixtures) {
      const clientId = tenant.client.id;
      const crossed = { clientId, customerProfileId: other.id };
      const data = { customerProfileId: own.id };
      const updates = [
        await tx.customerProfile.updateMany({
          where: { id: own.id, clientId, businessBrandId: foreign.brand.id },
          data: { businessBrandId: tenant.brand.id },
        }),
        await tx.customerReservation.updateMany({
          where: {
            ...crossed,
            sourceSystem: "tenant-isolation-test",
            reservationNumber: `CRM-${tag.toUpperCase()}-FOREIGN-RES-${stamp}`,
          },
          data,
        }),
        await tx.customerInteraction.updateMany({
          where: { ...crossed, externalKey: `crm-${tag}-foreign-interaction-${stamp}` },
          data,
        }),
        await tx.customerSourceEvidence.updateMany({
          where: {
            ...crossed,
            customerReservationId: receipt.id,
            externalKey: `crm-${tag}-foreign-evidence-${stamp}`,
          },
          data,
        }),
      ];
      if (updates.some(({ count }) => count !== 1)) {
        throw new Error("Expected exactly one crossed CRM fixture per relation and tenant");
      }
    }
  });
  for (const { own, tenant, access } of fixtures) {
    const detail = await getCustomerDetailData(access, own.id);
    assert(
      "CRM detail shows both local rows per relation after the synthetic links become valid",
      detail.source === "database" &&
        detail.customer.brandName === tenant.brand.name &&
        detail.customer.reservations.length === 2 &&
        detail.customer.interactions.length === 2 &&
        detail.customer.evidence.length === 2,
    );
  }

  console.log("[tenant-isolation] Tenant A view:");
  const socialA = await getSocialPostsData(asA);
  assert("A sees own social post only", JSON.stringify(socialA).includes("SECRET-AAA") && !JSON.stringify(socialA).includes("SECRET-BBB"));
  const socialOvA = await getSocialOverviewData(asA);
  assert("A overview never contains B content", !JSON.stringify(socialOvA).includes("SECRET-BBB"));
  const webA = await getWebHostingOverviewData(asA);
  assert("A sees own domain only", JSON.stringify(webA).includes("secret-aaa.demo") && !JSON.stringify(webA).includes("secret-bbb.demo"));
  const aiA = await getAiStudioOverviewData(asA);
  assert("A sees own brand voice only", JSON.stringify(aiA).includes("SECRET-AAA-VOICE") && !JSON.stringify(aiA).includes("SECRET-BBB"));
  const repA = await getReportsOverviewData(asA);
  assert("A sees own report only", JSON.stringify(repA).includes("SECRET-AAA-REPORT") && !JSON.stringify(repA).includes("SECRET-BBB"));
  const locA = await getLocalListingsOverviewData(asA);
  assert("A sees own listing only", JSON.stringify(locA).includes("SECRET-AAA-LISTING") && !JSON.stringify(locA).includes("SECRET-BBB"));
  const leadA = await getLeadsOverviewData(asA);
  assert("A sees own lead only", JSON.stringify(leadA).includes("SECRET-AAA-LEAD") && !JSON.stringify(leadA).includes("SECRET-BBB"));
  const dashA = await getDashboardOverviewData(asA);
  assert("A dashboard counts exactly 1 client", dashA.kpis.clients === 1, `got ${dashA.kpis.clients}`);

  console.log("[tenant-isolation] Tenant B mirror:");
  const socialB = await getSocialPostsData(asB);
  assert("B sees own post only", JSON.stringify(socialB).includes("SECRET-BBB") && !JSON.stringify(socialB).includes("SECRET-AAA"));
  const leadB = await getLeadContactsData(asB);
  assert("B sees own lead only", JSON.stringify(leadB).includes("SECRET-BBB-LEAD") && !JSON.stringify(leadB).includes("SECRET-AAA"));

  console.log("[tenant-isolation] Report preview cross-tenant probe (direct id request):");
  const bReport = await prisma.report.findFirst({ where: { title: "SECRET-BBB-REPORT" }, select: { id: true } });
  const stolen = await getReportPreviewData(bReport!.id, asA);
  assert("A requesting B report id gets NOTHING", stolen.report === null && !JSON.stringify(stolen).includes("SECRET-BBB"));

  console.log("[tenant-isolation] Reports within a brand-restricted workspace:");
  const otherBrand = await prisma.businessBrand.create({
    data: { clientId: A.client.id, name: "Another brand", status: "active" },
  });
  const allowedReport = await prisma.report.findFirstOrThrow({ where: { clientId: A.client.id, businessBrandId: A.brand.id } });
  const otherReport = await prisma.report.create({
    data: { clientId: A.client.id, businessBrandId: otherBrand.id, type: "client_summary", title: "Other brand report" },
  });
  const workspaceReport = await prisma.report.create({
    data: { clientId: A.client.id, type: "monthly_business", title: "Whole workspace report" },
  });
  await prisma.reportMetric.createMany({ data: [allowedReport, otherReport, workspaceReport].map((report) => ({
    reportId: report.id, key: report.id, label: report.title, value: "1", source: "internal",
  })) });
  await prisma.reportSchedule.createMany({ data: [allowedReport, otherReport, workspaceReport].map((report) => ({
    clientId: A.client.id, businessBrandId: report.businessBrandId, name: report.title,
  })) });
  const membership = await prisma.clientMembership.findFirstOrThrow({ where: { clientId: A.client.id, profileId: profileA.id } });
  await prisma.clientMembership.update({ where: { id: membership.id }, data: { role: "manager" } });
  await prisma.clientMembershipBrandAccess.create({
    data: { membershipId: membership.id, clientId: A.client.id, businessBrandId: A.brand.id },
  });
  const brandReports = await getReportsOverviewData(asA);
  assert("A limited member sees only reports, metrics, and schedules for the assigned brand",
    brandReports.drafts.length === 1 && brandReports.drafts[0]?.id === allowedReport.id &&
    brandReports.metrics.length === 1 && brandReports.metrics[0]?.key === allowedReport.id &&
    brandReports.schedules.length === 1 && brandReports.schedules[0]?.brandName === A.brand.name);
  assert("Report preview follows the brand assignment",
    (await getReportPreviewData(allowedReport.id, asA)).report?.id === allowedReport.id &&
    (await getReportPreviewData(otherReport.id, asA)).report === null &&
    (await getReportPreviewData(workspaceReport.id, asA)).report === null);
  const unrestrictedReports = await getReportsOverviewData({ ...asA, role: "admin" });
  assert("An unrestricted workspace admin sees branded and workspace-wide reports",
    unrestrictedReports.drafts.length === 3 && unrestrictedReports.metrics.length === 3 && unrestrictedReports.schedules.length === 3);

  console.log("[tenant-isolation] Platform admin (global, labeled):");
  const dashAdmin = await getDashboardOverviewData(adminAccess);
  assert("admin sees both tenants (>=2 clients)", dashAdmin.kpis.clients >= 2, `got ${dashAdmin.kpis.clients}`);
  const adminClients = await getAdminClientsData(adminAccess);
  assert("admin-data works for platform_admin", adminClients.source === "database" && adminClients.clients.length >= 2);
  const adminAsScoped = await getAdminClientsData(asA);
  assert("client-scoped CANNOT read admin data", adminAsScoped.source === "unavailable" && adminAsScoped.clients.length === 0);

  console.log("[tenant-isolation] Denied / gated paths:");
  const deniedDash = await getDashboardOverviewData(deniedAccess);
  assert("denied gets unavailable + zero data", deniedDash.source === "unavailable" && deniedDash.kpis.clients === 0 && deniedDash.integrations.length === 0);
  const selReq: TenantAccess = {
    mode: "selection_required",
    profileId: "t",
    platformRole: "user",
    allowedClientIds: [
      A.client.id,
      B.client.id,
    ],
  };
  const selDash = await getDashboardOverviewData(selReq);
  assert("selection_required yields no data", selDash.source === "unavailable" && selDash.kpis.clients === 0);

  console.log(failures === 0 ? "\nTENANT ISOLATION: ALL CHECKS PASSED" : `\nTENANT ISOLATION: ${failures} FAILURE(S)`);
  process.exit(failures === 0 ? 0 : 1);
}

main()
  .catch((error) => {
    console.error(
      "[tenant-isolation] crashed:",
      error instanceof Error ? error.stack ?? error.message : error,
    );
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
