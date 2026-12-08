import 'server-only';

import { isBillingExemptWorkspace } from '@/lib/billing/billing-exemption-policy';

import type { Prisma } from '@prisma/client';

import {
  effectiveBrandAllowance,
  isKeepSelectionValid,
  planBrandFreeze,
  planScheduledPostBlocks,
} from '@/lib/billing/social/brand-allowance-policy';
import { resolveEffectiveSocialEntitlements } from '@/lib/billing/social/subscription-lifecycle';
import { getPrisma } from '@/lib/db/prisma';
import { ServiceError } from '@/lib/services/service-error';
import { SOCIAL_LOCK_CAUSE } from '@/lib/billing/social/billing-banner-policy';

type DbClient =
  | Prisma.TransactionClient
  | {
      clientSubscription: Prisma.TransactionClient['clientSubscription'];
      businessBrand: Prisma.TransactionClient['businessBrand'];
      socialPost: Prisma.TransactionClient['socialPost'];
      auditLog: Prisma.TransactionClient['auditLog'];
    };

/**
 * Temporary live-testing capacity for explicitly allowlisted workspaces.
 * Does not modify subscriptions, Stripe, or a workspace's persisted plan.
 * Remove the environment variables to restore normal brand allowances.
 */
function testBrandAllowance(clientId: string): number | null {
  const ids = (process.env.SOCIAL_BRAND_TEST_CLIENT_IDS ?? "")
    .split(",")
    .map((id) => id.trim().toLowerCase())
    .filter(Boolean);
  if (!ids.includes(clientId.toLowerCase())) return null;

  const raw = (process.env.SOCIAL_BRAND_TEST_ALLOWANCE ?? "").trim();
  if (!/^[1-9][0-9]*$/.test(raw)) return null;
  const allowance = Number(raw);
  if (!Number.isSafeInteger(allowance) || allowance > 100) return null;
  return allowance;
}

async function loadAllowanceContext(db: DbClient, clientId: string) {
  const [subscription, brands] = await Promise.all([
    db.clientSubscription.findUnique({
      where: { clientId },
      select: {
        status: true,
        planCode: true,
        cancelAtPeriodEnd: true,
        currentPeriodEnd: true,
        xAccountAllowance: true,
        advancedAnalytics: true,
      },
    }),
    db.businessBrand.findMany({
      where: { clientId },
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const { lifecycle, entitlements } = resolveEffectiveSocialEntitlements({
    clientId,
    status: subscription?.status,
    planCode: subscription?.planCode,
    cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd,
    currentPeriodEnd: subscription?.currentPeriodEnd,
    addOns: {
      xAccountAllowance: subscription?.xAccountAllowance ?? 0,
      advancedAnalytics: subscription?.advancedAnalytics ?? false,
    },
  });

  const normalAllowance = effectiveBrandAllowance(
    lifecycle.access,
    entitlements.brandAllowance,
    lifecycle.displayKey,
  );
  const override = testBrandAllowance(clientId);
  // Protect explicitly exempt workspaces even if the persisted subscription is
  // missing, expired, or a legacy status. Never grant this to user/profile IDs.
  // This is platform feature capacity, not authorization for external purchases.
  const exemptAllowance = isBillingExemptWorkspace(clientId) ? 50 : 0;
  const allowance = Math.max(normalAllowance, exemptAllowance, override ?? 0);

  return {
    brands,
    allowance,
    monthlyPostAllowance: entitlements.monthlyPostAllowance,
    lifecycle,
    entitlements,
  };
}

export async function previewSocialBrandAllowance(clientId: string) {
  const prisma = getPrisma();

  if (!prisma) {
    throw new ServiceError('unavailable', 'Brand allowance is unavailable.');
  }

  const context = await loadAllowanceContext(prisma, clientId);
  const plan = planBrandFreeze(context.brands, context.allowance, null);

  return {
    ...plan,
    hasPaidPlan: context.lifecycle.access === 'paid',
    brands: context.brands.map((brand) => ({
      id: brand.id,
      name: brand.name,
      status: brand.status,
      createdAt: brand.createdAt.toISOString(),
    })),
  };
}

export async function assertClientCanAddBrand(clientId: string): Promise<void> {
  const prisma = getPrisma();

  if (!prisma) {
    throw new ServiceError('unavailable', 'The brand service is unavailable.');
  }

  const context = await loadAllowanceContext(prisma, clientId);
  const billable = context.brands.filter(
    (brand) =>
      brand.status === 'active' ||
      brand.status === 'draft' ||
      brand.status === 'paused',
  ).length;

  if (billable >= context.allowance) {
    throw new ServiceError(
      'forbidden',
      context.allowance === 0
        ? SOCIAL_LOCK_CAUSE
        : `This plan allows ${context.allowance} active brand${context.allowance === 1 ? '' : 's'}. Freeze another brand or upgrade to add more.`,
    );
  }
}

export async function applySocialBrandAllowance(options: {
  clientId: string;
  actorProfileId?: string | null;
  keepBrandIds?: string[] | null;
}): Promise<{
  frozenIds: string[];
  restoredIds: string[];
  blockedPostIds: string[];
  restoredPostIds: string[];
}> {
  const prisma = getPrisma();

  if (!prisma) {
    throw new ServiceError('unavailable', 'Brand allowance is unavailable.');
  }

  return prisma.$transaction(async (transaction) => {
    const context = await loadAllowanceContext(transaction, options.clientId);
    const keepIds = options.keepBrandIds ?? null;

    if (keepIds) {
      if (!isKeepSelectionValid(context.brands, context.allowance, keepIds)) {
        throw new ServiceError(
          'invalid_input',
          "Select which brands to keep, up to this plan's allowance.",
        );
      }
    } else {
      const preview = planBrandFreeze(context.brands, context.allowance, null);

      /*
       * A paid downgrade with remaining slots requires the owner to choose
       * which brands stay active.
       *
       * A blocked/unsubscribed workspace has an allowance of zero, so there
       * is no selection to make. Every live brand must freeze automatically.
       */
      if (preview.overAllowance && context.allowance > 0) {
        throw new ServiceError(
          'invalid_input',
          'This plan covers fewer brands than you have. Choose which brands stay active.',
        );
      }
    }

    const plan = planBrandFreeze(context.brands, context.allowance, keepIds);

    if (plan.freezeIds.length > 0) {
      await transaction.businessBrand.updateMany({
        where: {
          clientId: options.clientId,
          id: { in: plan.freezeIds },
        },
        data: { status: 'frozen' },
      });
    }

    if (plan.restoreIds.length > 0) {
      await transaction.businessBrand.updateMany({
        where: {
          clientId: options.clientId,
          id: { in: plan.restoreIds },
        },
        data: { status: 'active' },
      });
    }

    const frozenIds = [
      ...plan.freezeIds,
      ...context.brands
        .filter(
          (brand) =>
            brand.status === 'frozen' && !plan.restoreIds.includes(brand.id),
        )
        .map((brand) => brand.id),
    ];

    const posts = await transaction.socialPost.findMany({
      where: {
        clientId: options.clientId,
        status: {
          in: ['scheduled', 'blocked_by_plan'],
        },
      },
      select: {
        id: true,
        businessBrandId: true,
        status: true,
        scheduledAt: true,
      },
    });

    const now = new Date();

    /*
     * Scheduled posts are always evaluated.
     *
     * A blocked_by_plan post is eligible for automatic restoration only when
     * its scheduled time is still in the future. Missed posts remain blocked
     * so they cannot suddenly publish late after a subscription renewal.
     */
    const reconciliationCandidates = posts.filter((post) => {
      if (post.status === 'scheduled') {
        return true;
      }

      return Boolean(post.scheduledAt && post.scheduledAt > now);
    });

    const shouldRemainBlocked = new Set(
      planScheduledPostBlocks({
        posts: reconciliationCandidates.map((post) => ({
          id: post.id,
          brandId: post.businessBrandId,
          status: 'scheduled',
          scheduledAt: post.scheduledAt,
        })),
        frozenBrandIds: frozenIds,
        monthlyPostAllowance: context.monthlyPostAllowance,
      }),
    );

    const blockedPostIds = posts
      .filter(
        (post) =>
          post.status === 'scheduled' && shouldRemainBlocked.has(post.id),
      )
      .map((post) => post.id);

    const restoredPostIds = posts
      .filter(
        (post) =>
          post.status === 'blocked_by_plan' &&
          Boolean(post.scheduledAt && post.scheduledAt > now) &&
          !shouldRemainBlocked.has(post.id),
      )
      .map((post) => post.id);

    if (blockedPostIds.length > 0) {
      await transaction.socialPost.updateMany({
        where: {
          clientId: options.clientId,
          id: { in: blockedPostIds },
          status: 'scheduled',
        },
        data: { status: 'blocked_by_plan' },
      });
    }

    if (restoredPostIds.length > 0) {
      await transaction.socialPost.updateMany({
        where: {
          clientId: options.clientId,
          id: { in: restoredPostIds },
          status: 'blocked_by_plan',
        },
        data: { status: 'scheduled' },
      });
    }

    if (
      plan.freezeIds.length > 0 ||
      plan.restoreIds.length > 0 ||
      blockedPostIds.length > 0 ||
      restoredPostIds.length > 0
    ) {
      await transaction.auditLog.create({
        data: {
          profileId: options.actorProfileId ?? null,
          clientId: options.clientId,
          action: 'social_brand_allowance_applied',
          entityType: 'Client',
          entityId: options.clientId,
          metadata: {
            freezeIds: plan.freezeIds,
            restoreIds: plan.restoreIds,
            blockedPostCount: blockedPostIds.length,
            restoredPostCount: restoredPostIds.length,
            allowance: context.allowance,
          },
        },
      });
    }

    return {
      frozenIds: plan.freezeIds,
      restoredIds: plan.restoreIds,
      blockedPostIds,
      restoredPostIds,
    };
  });
}
