import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getPrisma } from "@/lib/db/prisma";
import { membershipGrantsPermission } from "@/lib/experiences/sc4nner-inventory-permissions";
import type { Permission, RoleKey } from "@/lib/security/roles";
import { ServiceError } from "@/lib/services/service-error";

const PRODUCT = "emploidirect";
const ENTITLEMENT = "emploidirect";
const LAUNCH_TTL_MS = 90_000;
const SESSION_TTL_MS = 10 * 60_000;
const MAX_WORKSPACES = 25;

export interface EmploiDirectWorkspace {
  clientId: string;
  clientName: string;
  role: RoleKey;
}

function codeHash(raw: string): string {
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

function constantTimeMatch(actual: string, expected: string): boolean {
  const left = Buffer.from(actual);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function authorizeEmploiDirectExchange(request: Request): boolean {
  const secret = process.env.TAKATAK_EMPLOIDIRECT_SERVICE_TOKEN?.trim() || "";
  const auth = request.headers.get("authorization") || "";
  return (
    secret.length >= 32 &&
    auth.startsWith("Bearer ") &&
    constantTimeMatch(auth.slice(7).trim(), secret)
  );
}

function emploiDirectCallback(): URL {
  const configured = process.env.EMPLOIDIRECT_EXPERIENCE_CALLBACK_URL || "";
  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new ServiceError(
      "unavailable",
      "EMPLOIDIRECT experience callback not configured.",
    );
  }

  const localAllowed =
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.hash ||
    url.search ||
    (url.protocol !== "https:" && !localAllowed) ||
    (process.env.NODE_ENV === "production" && url.origin !== "https://emploidirect.ca")
  ) {
    throw new ServiceError(
      "unavailable",
      "EMPLOIDIRECT experience callback must be the exact approved HTTPS origin.",
    );
  }
  if (url.pathname !== "/auth/callback") {
    throw new ServiceError(
      "unavailable",
      "EMPLOIDIRECT callback path is invalid.",
    );
  }
  return url;
}

function requireState(state: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(state)) {
    throw new ServiceError("forbidden", "Invalid EMPLOIDIRECT launch state.");
  }
}

async function resolveIdentityContext(masterIdentityId: string) {
  const prisma = getPrisma();
  if (!prisma) {
    throw new ServiceError("unavailable", "TAKATAK identity is unavailable.");
  }

  const identity = await prisma.masterIdentity.findUnique({
    where: { id: masterIdentityId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      accountStatus: true,
      profileId: true,
    },
  });
  if (
    !identity ||
    (identity.accountStatus && identity.accountStatus !== "active") ||
    !identity.profileId
  ) {
    throw new ServiceError(
      "forbidden",
      "EMPLOIDIRECT is not available for this account.",
    );
  }

  const profile = await prisma.profile.findUnique({
    where: { id: identity.profileId },
    select: { id: true, status: true },
  });
  if (!profile || profile.status === "disabled") {
    throw new ServiceError(
      "forbidden",
      "EMPLOIDIRECT is not available for this account.",
    );
  }

  const memberships = await prisma.clientMembership.findMany({
    where: { profileId: profile.id, status: "active" },
    include: {
      client: {
        select: {
          id: true,
          name: true,
          status: true,
          rolePermissionOverrides: {
            select: { role: true, permissions: true },
          },
        },
      },
      customRole: { select: { permissions: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const workspaces: EmploiDirectWorkspace[] = [];
  for (const membership of memberships) {
    if (
      membership.client.status === "paused" ||
      membership.client.status === "archived"
    ) {
      continue;
    }
    const override =
      membership.client.rolePermissionOverrides.find(
        (entry) => entry.role === membership.role,
      ) ?? null;
    const allowed = membershipGrantsPermission({
      role: membership.role,
      customRolePermissions: membership.customRole
        ? (membership.customRole.permissions as Permission[])
        : null,
      roleOverridePermissions: override
        ? (override.permissions as Permission[])
        : null,
      customPermissions: membership.customPermissions as string[],
      deniedPermissions: membership.deniedPermissions as string[],
      permission: "manage_employment",
    });
    if (!allowed) continue;

    workspaces.push({
      clientId: membership.clientId,
      clientName: membership.client.name,
      role: membership.role,
    });
    if (workspaces.length >= MAX_WORKSPACES) break;
  }

  const displayName = [identity.firstName, identity.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return {
    masterIdentityId: identity.id,
    displayName: displayName || "Employer",
    workspaces,
  };
}

export async function listEmploiDirectWorkspaces(
  masterIdentityId: string,
): Promise<EmploiDirectWorkspace[]> {
  return (await resolveIdentityContext(masterIdentityId)).workspaces;
}

export async function createEmploiDirectExperienceLaunch(
  authUserId: string,
  state: string,
) {
  requireState(state);
  const callback = emploiDirectCallback();
  const prisma = getPrisma();
  if (!prisma) {
    throw new ServiceError("unavailable", "TAKATAK identity is unavailable.");
  }

  const identity = await prisma.masterIdentity.findUnique({
    where: { authUserId },
    select: { id: true, accountStatus: true },
  });
  if (
    !identity ||
    (identity.accountStatus && identity.accountStatus !== "active")
  ) {
    throw new ServiceError(
      "forbidden",
      "EMPLOIDIRECT is not available for this account.",
    );
  }

  const context = await resolveIdentityContext(identity.id);
  if (!context.workspaces.length) {
    throw new ServiceError(
      "forbidden",
      "No active workspace grants EMPLOIDIRECT employer access.",
    );
  }

  const rawCode = randomBytes(32).toString("base64url");
  await prisma.experienceLaunchCode.create({
    data: {
      codeHash: codeHash(rawCode),
      identityId: identity.id,
      productCode: PRODUCT,
      entitlementCode: ENTITLEMENT,
      expiresAt: new Date(Date.now() + LAUNCH_TTL_MS),
    },
  });

  callback.searchParams.set("code", rawCode);
  callback.searchParams.set("state", state);
  return callback.toString();
}

export async function exchangeEmploiDirectExperienceLaunch(rawCode: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(rawCode)) {
    throw new ServiceError("forbidden", "Invalid EMPLOIDIRECT launch code.");
  }
  const prisma = getPrisma();
  if (!prisma) {
    throw new ServiceError("unavailable", "TAKATAK identity is unavailable.");
  }

  const now = new Date();
  const launch = await prisma.experienceLaunchCode.findUnique({
    where: { codeHash: codeHash(rawCode) },
    select: {
      id: true,
      identityId: true,
      productCode: true,
      entitlementCode: true,
      expiresAt: true,
      usedAt: true,
      identity: { select: { accountStatus: true } },
    },
  });
  if (
    !launch ||
    launch.usedAt ||
    launch.expiresAt <= now ||
    launch.productCode !== PRODUCT ||
    launch.entitlementCode !== ENTITLEMENT ||
    (launch.identity.accountStatus &&
      launch.identity.accountStatus !== "active")
  ) {
    throw new ServiceError(
      "forbidden",
      "EMPLOIDIRECT launch code is expired or invalid.",
    );
  }

  const consumed = await prisma.experienceLaunchCode.updateMany({
    where: { id: launch.id, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (consumed.count !== 1) {
    throw new ServiceError(
      "forbidden",
      "EMPLOIDIRECT launch code was already used.",
    );
  }

  // Re-resolve memberships after consuming the one-time code. Suspended
  // memberships, paused/archived clients and explicit denials therefore take
  // effect before EMPLOIDIRECT receives a product session.
  const context = await resolveIdentityContext(launch.identityId);
  if (!context.workspaces.length) {
    throw new ServiceError(
      "forbidden",
      "EMPLOIDIRECT employer access is no longer available.",
    );
  }

  return {
    masterIdentityId: context.masterIdentityId,
    displayName: context.displayName,
    productCode: PRODUCT,
    entitlements: [ENTITLEMENT],
    workspaces: context.workspaces,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  };
}
