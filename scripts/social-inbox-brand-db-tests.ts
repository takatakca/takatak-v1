import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { disconnectPrisma, getPrisma } from "../src/lib/db/prisma";
import { getGoogleBusinessSnapshot, assignGoogleBusinessLocationReviewProfile } from "../src/lib/integrations/google-business/service";
import { getSocialInboxData } from "../src/lib/social/inbox/inbox-data";
import type { BrandSessionContext, BrandSessionOption } from "../src/lib/security/brand-context";
import type { ClientScopedAccess } from "../src/lib/security/workspace-guard";

function pass(label: string) {
  console.log("PASS  " + label);
}

function option(id: string, name: string): BrandSessionOption {
  return {
    id, name, status: "active", imageUrl: null, displayImageUrl: null,
    displayLabel: name, connectedPlatforms: ["google_business"], facebookSurface: null,
  };
}

function brandContext(activeBrandId: string | null, availableBrands: BrandSessionOption[]): BrandSessionContext {
  const active = availableBrands.find((brand) => brand.id === activeBrandId) ?? null;
  return {
    activeBrandId: active?.id ?? null,
    activeBrandName: active?.name ?? null,
    activeBrandDisplayLabel: active?.displayLabel ?? null,
    activeBrandDisplayImageUrl: null,
    availableBrands,
    staleBrandCookie: false,
  };
}

function access(clientId: string): ClientScopedAccess {
  return { activeClientId: clientId } as unknown as ClientScopedAccess;
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to run Social Inbox tests against production.");
  if (!process.env.DATABASE_URL?.trim()) throw new Error("DATABASE_URL is required; this suite runs only against the ephemeral migrated database.");
  const prisma = getPrisma();
  if (!prisma) throw new Error("Prisma unavailable.");

  const tag = "social-inbox-qa-" + randomUUID().slice(0, 8);
  const clientIds: string[] = [];
  try {
    const clientA = await prisma.client.create({ data: { name: tag + "-workspace-a" }, select: { id: true } });
    const clientB = await prisma.client.create({ data: { name: tag + "-workspace-b" }, select: { id: true } });
    clientIds.push(clientA.id, clientB.id);

    const [brandA1, brandA2, brandA3, brandA4, brandB1] = await Promise.all([
      prisma.businessBrand.create({ data: { clientId: clientA.id, name: tag + "-a-brand-1" }, select: { id: true } }),
      prisma.businessBrand.create({ data: { clientId: clientA.id, name: tag + "-a-brand-2" }, select: { id: true } }),
      prisma.businessBrand.create({ data: { clientId: clientA.id, name: tag + "-a-brand-unmapped" }, select: { id: true } }),
      prisma.businessBrand.create({ data: { clientId: clientA.id, name: tag + "-a-brand-no-location" }, select: { id: true } }),
      prisma.businessBrand.create({ data: { clientId: clientB.id, name: tag + "-b-brand-1" }, select: { id: true } }),
    ]);

    const [profileA1, profileA2, profileA4, profileB1, inactiveA1] = await Promise.all([
      prisma.reviewProfile.create({ data: { clientId: clientA.id, businessBrandId: brandA1.id, name: "Brand A1 reviews", publicSlug: tag + "-a1" }, select: { id: true } }),
      prisma.reviewProfile.create({ data: { clientId: clientA.id, businessBrandId: brandA2.id, name: "Brand A2 reviews", publicSlug: tag + "-a2" }, select: { id: true } }),
      prisma.reviewProfile.create({ data: { clientId: clientA.id, businessBrandId: brandA4.id, name: "Brand A4 reviews", publicSlug: tag + "-a4" }, select: { id: true } }),
      prisma.reviewProfile.create({ data: { clientId: clientB.id, businessBrandId: brandB1.id, name: "Brand B1 reviews", publicSlug: tag + "-b1" }, select: { id: true } }),
      prisma.reviewProfile.create({ data: { clientId: clientA.id, businessBrandId: brandA1.id, name: "Inactive profile", publicSlug: tag + "-inactive", active: false }, select: { id: true } }),
    ]);

    const [connectionA, connectionB] = await Promise.all([
      prisma.googleBusinessConnection.create({ data: { clientId: clientA.id, tokenCiphertext: "qa", tokenIv: "qa", tokenAuthTag: "qa" }, select: { id: true } }),
      prisma.googleBusinessConnection.create({ data: { clientId: clientB.id, tokenCiphertext: "qa", tokenIv: "qa", tokenAuthTag: "qa" }, select: { id: true } }),
    ]);

    const makeLocation = (clientId: string, connectionId: string, suffix: string, reviewProfileId: string | null) =>
      prisma.googleBusinessLocation.create({
        data: { clientId, connectionId, resourceName: "accounts/1/locations/" + suffix, title: tag + "-" + suffix, reviewProfileId },
        select: { id: true },
      });
    const [locationA1, locationA2, locationAUnassigned, locationACrossTenant, locationAInactive, locationB1] = await Promise.all([
      makeLocation(clientA.id, connectionA.id, "101", profileA1.id),
      makeLocation(clientA.id, connectionA.id, "102", profileA2.id),
      makeLocation(clientA.id, connectionA.id, "103", null),
      makeLocation(clientA.id, connectionA.id, "104", profileB1.id),
      makeLocation(clientA.id, connectionA.id, "105", inactiveA1.id),
      makeLocation(clientB.id, connectionB.id, "201", profileB1.id),
    ]);

    const makeReview = (clientId: string, locationId: string, externalId: string, source = "google") =>
      prisma.externalReview.create({
        data: {
          clientId, locationId, source, externalId: tag + "-" + externalId, rating: 5,
          reviewerName: externalId, comment: "Review " + externalId,
          externalCreateAt: new Date("2026-12-01T12:00:00.000Z"),
          externalUpdateAt: new Date("2026-12-01T12:00:00.000Z"),
        },
        select: { id: true },
      });
    const [reviewA1, reviewA2, reviewAUnassigned, reviewACrossTenant, reviewAInactive, reviewB1] = await Promise.all([
      makeReview(clientA.id, locationA1.id, "a1"),
      makeReview(clientA.id, locationA2.id, "a2"),
      makeReview(clientA.id, locationAUnassigned.id, "a-unassigned"),
      makeReview(clientA.id, locationACrossTenant.id, "a-cross-tenant-profile"),
      makeReview(clientA.id, locationAInactive.id, "a-inactive-profile"),
      makeReview(clientB.id, locationB1.id, "b1"),
    ]);

    // The migrated schema permits only Google in external_reviews. A synthetic
    // non-Google row is a negative constraint test, not a valid Inbox fixture.
    // Perform it after the accepted inserts finish so failure cannot race cleanup.
    await assert.rejects(
      () => makeReview(clientA.id, locationA1.id, "manual-source", "manual"),
      /external_reviews_source_values/,
      "external_reviews refuses unsupported sources",
    );
    pass("database rejects unsupported external review sources");

    const a1 = option(brandA1.id, "Brand A1");
    const a2 = option(brandA2.id, "Brand A2");
    const a3 = option(brandA3.id, "Brand A3");
    const a4 = option(brandA4.id, "Brand A4");
    const b1 = option(brandB1.id, "Brand B1");

    const inboxA1 = await getSocialInboxData(access(clientA.id), brandContext(brandA1.id, [a1, a2, a3, a4]));
    assert.equal(inboxA1.state, "ready");
    assert.equal(inboxA1.mappingRequired, false);
    assert.deepEqual(inboxA1.threads.map((thread) => thread.id), ["review:" + reviewA1.id]);
    pass("brand A1 inbox sees only its own mapped Google review");

    const inboxA2 = await getSocialInboxData(access(clientA.id), brandContext(brandA2.id, [a1, a2, a3, a4]));
    assert.deepEqual(inboxA2.threads.map((thread) => thread.id), ["review:" + reviewA2.id]);
    pass("brand A2 inbox cannot see A1, unassigned, inactive or cross-tenant-profile reviews");

    const inboxB1 = await getSocialInboxData(access(clientB.id), brandContext(brandB1.id, [b1]));
    assert.deepEqual(inboxB1.threads.map((thread) => thread.id), ["review:" + reviewB1.id]);
    pass("workspace B cannot see workspace A reviews");

    const invalidSelection = await getSocialInboxData(access(clientA.id), brandContext(brandB1.id, [a1]));
    assert.equal(invalidSelection.state, "selection_required");
    assert.deepEqual(invalidSelection.threads, []);
    const noBrands = await getSocialInboxData(access(clientA.id), brandContext(null, []));
    assert.equal(noBrands.state, "brand_unresolved");
    assert.deepEqual(noBrands.threads, []);
    pass("unselected or unauthorized brands never fall back to workspace-wide reviews");

    const unmapped = await getSocialInboxData(access(clientA.id), brandContext(brandA3.id, [a3]));
    assert.equal(unmapped.state, "ready");
    assert.equal(unmapped.mappingRequired, true);
    assert.deepEqual(unmapped.threads, []);
    const noLocation = await getSocialInboxData(access(clientA.id), brandContext(brandA4.id, [a4]));
    assert.equal(noLocation.mappingRequired, true);
    assert.deepEqual(noLocation.threads, []);
    pass("missing ReviewProfile or location mapping is explicit, not a false empty inbox");

    const restrictedSnapshot = await getGoogleBusinessSnapshot(clientA.id, new Set([brandA1.id]));
    assert.deepEqual(restrictedSnapshot.reviewProfiles.map((profile) => profile.id), [profileA1.id]);
    assert.deepEqual(restrictedSnapshot.locations.map((location) => location.id), [locationA1.id]);
    assert.deepEqual(restrictedSnapshot.reviews.map((review) => review.id), [reviewA1.id]);
    assert.equal(restrictedSnapshot.stats.total, 1);
    pass("Google location management and reputation stats obey the same brand restriction");

    const unrestrictedSnapshot = await getGoogleBusinessSnapshot(clientA.id, null);
    assert.equal(unrestrictedSnapshot.locations.length, 5);
    assert.ok(unrestrictedSnapshot.locations.some((location) => location.id === locationAUnassigned.id && location.reviewProfileId === null));
    pass("workspace managers can see unassigned locations for explicit mapping without guessing");

    assert.equal(await assignGoogleBusinessLocationReviewProfile({
      clientId: clientA.id, locationId: locationAUnassigned.id, reviewProfileId: profileA1.id, restriction: new Set([brandA1.id]),
    }), false, "restricted member cannot claim an unassigned location of unknown brand");
    assert.equal(await assignGoogleBusinessLocationReviewProfile({
      clientId: clientA.id, locationId: locationAUnassigned.id, reviewProfileId: profileA1.id, restriction: null,
    }), true, "owner/admin can explicitly map an unassigned location");
    const afterAssign = await getSocialInboxData(access(clientA.id), brandContext(brandA1.id, [a1]));
    assert.deepEqual(afterAssign.threads.map((thread) => thread.id).sort(), ["review:" + reviewA1.id, "review:" + reviewAUnassigned.id].sort());
    assert.equal(await assignGoogleBusinessLocationReviewProfile({
      clientId: clientA.id, locationId: locationA2.id, reviewProfileId: profileA1.id, restriction: new Set([brandA1.id]),
    }), false, "restricted member cannot move another brand's location");
    assert.equal(await assignGoogleBusinessLocationReviewProfile({
      clientId: clientA.id, locationId: locationAUnassigned.id, reviewProfileId: profileB1.id, restriction: new Set([brandA1.id]),
    }), false, "restricted member cannot assign a profile from another workspace");
    assert.equal(await assignGoogleBusinessLocationReviewProfile({
      clientId: clientA.id, locationId: locationB1.id, reviewProfileId: profileA1.id, restriction: new Set([brandA1.id]),
    }), false, "a location from another workspace cannot be changed");
    pass("explicit location mapping is tenant- and brand-scoped with compare-and-set protection");
  } finally {
    if (clientIds.length) await prisma.client.deleteMany({ where: { id: { in: clientIds } } });
    await disconnectPrisma();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
