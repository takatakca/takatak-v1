import "server-only";

import { getPrisma } from "@/lib/db/prisma";
import type { BrandSessionContext } from "@/lib/security/brand-context";
import type { ClientScopedAccess } from "@/lib/security/workspace-guard";
import type { InboxPageData, InboxThread } from "@/lib/social/inbox/inbox-types";

export type {
  InboxKind,
  InboxPageData,
  InboxThread,
} from "@/lib/social/inbox/inbox-types";

const REVIEW_LIMIT = 100;

export async function getSocialInboxData(
  access: ClientScopedAccess,
  brand: BrandSessionContext,
): Promise<InboxPageData> {
  const active = brand.availableBrands.find((item) => item.id === brand.activeBrandId) ?? null;
  if (!active) {
    return {
      state: brand.availableBrands.length ? "selection_required" : "brand_unresolved",
      mappingRequired: false,
      connectedPlatforms: [],
      attentionPlatforms: [],
      threads: [],
    };
  }

  try {
    const result = await googleReviewThreads(access.activeClientId, active.id);
    const attentionPlatforms: string[] = [];
    if (active.facebookSurface?.attentionRequired) attentionPlatforms.push("facebook");
    return {
      state: "ready",
      mappingRequired: result.mappingRequired,
      connectedPlatforms: active.connectedPlatforms,
      attentionPlatforms,
      threads: result.threads,
    };
  } catch {
    console.error("[social-inbox] brand-scoped Google reviews unavailable");
    return {
      state: "unavailable",
      mappingRequired: false,
      connectedPlatforms: [],
      attentionPlatforms: [],
      threads: [],
    };
  }
}

/** Reviews are visible only through an active ReviewProfile explicitly mapped
 * to a Google location and the selected brand. Never infer a brand from names,
 * addresses, or the workspace-wide Google connection. */
async function googleReviewThreads(
  clientId: string,
  businessBrandId: string,
): Promise<{ threads: InboxThread[]; mappingRequired: boolean }> {
  const prisma = getPrisma();
  if (!prisma) throw new Error("database_unavailable");
  const profiles = await prisma.reviewProfile.findMany({
    where: { clientId, businessBrandId, active: true },
    select: { id: true },
  });
  const profileIds = profiles.map((profile) => profile.id);
  if (!profileIds.length) return { threads: [], mappingRequired: true };

  const locations = await prisma.googleBusinessLocation.findMany({
    where: { clientId, reviewProfileId: { in: profileIds } },
    select: { id: true },
  });
  const locationIds = locations.map((location) => location.id);
  if (!locationIds.length) return { threads: [], mappingRequired: true };

  const rows = await prisma.externalReview.findMany({
    where: { clientId, source: "google", locationId: { in: locationIds } },
    orderBy: { externalCreateAt: "desc" },
    take: REVIEW_LIMIT,
    select: {
      id: true,
      reviewerName: true,
      rating: true,
      comment: true,
      externalCreateAt: true,
      replyComment: true,
      location: { select: { title: true } },
    },
  });
  return {
    mappingRequired: false,
    threads: rows.map((row) => {
      const stars = Math.min(5, Math.max(1, row.rating));
      const comment = row.comment?.trim() ?? "";
      return {
        id: "review:" + row.id,
        senderName: row.reviewerName?.trim() || "Google",
        senderImageUrl: null,
        platform: "google_business",
        kind: "review" as const,
        preview: ("★".repeat(stars) + " " + comment).trim().slice(0, 160),
        body: comment,
        occurredAt: row.externalCreateAt.toISOString(),
        unread: false,
        unresolved: !row.replyComment?.trim(),
        rating: stars,
        reply: row.replyComment?.trim() || null,
        locationTitle: row.location.title,
        replyHref: "/dashboard/growth/reviews",
      };
    }),
  };
}
