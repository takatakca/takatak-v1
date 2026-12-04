import "server-only";

import type { Prisma, PrismaClient } from "@prisma/client";
import { ensurePersonalClientWorkspace } from "@/lib/auth/profile-sync";
import { getPrisma } from "@/lib/db/prisma";
import type { TenantAccess } from "@/lib/security/tenant-access";
import { getUpmindSessionCustomer } from "@/lib/web-hosting/upmind-session-customer";

const membershipSelect = {
  clientId: true,
  role: true,
  status: true,
  client: { select: { status: true } },
} as const;

type BillingMembership = Prisma.ClientMembershipGetPayload<{ select: typeof membershipSelect }>;

function billingClientId(profileId: string, memberships: BillingMembership[]): string | null {
  // Bootstrap gives personal workspaces the profile's ID. Preserve that
  // identity when the account's workspace access changes.
  const personal = memberships.find((membership) => membership.clientId === profileId);
  const owned = memberships.filter((membership) => membership.role === "owner");
  const workspace = personal ?? (owned.length === 1 ? owned[0] : null);
  return workspace?.role === "owner" &&
    workspace.status === "active" &&
    (workspace.client.status === "active" || workspace.client.status === "prospect")
    ? workspace.clientId
    : null;
}

export async function resolveUpmindBillingWorkspace(
  prisma: PrismaClient,
  upmindClientId: string,
): Promise<{ profileId: string; clientId: string } | null> {
  const profile = await prisma.profile.findUnique({
    where: { upmindClientId },
    select: {
      id: true,
      status: true,
      email: true,
      displayName: true,
      memberships: { select: membershipSelect },
    },
  });
  if (!profile || profile.status !== "active") return null;

  let memberships = profile.memberships;
  if (memberships.length === 0) {
    await ensurePersonalClientWorkspace(profile.id, profile.email, profile.displayName || profile.email || "TAKATAK user");
    memberships = await prisma.clientMembership.findMany({
      where: { profileId: profile.id },
      select: membershipSelect,
    });
  }

  const clientId = billingClientId(profile.id, memberships);
  return clientId ? { profileId: profile.id, clientId } : null;
}

export async function getUpmindBillingWorkspaceForSession(access: TenantAccess) {
  if (access.mode !== "client_scoped" || access.role !== "owner") return null;
  const prisma = getPrisma();
  if (!prisma) return null;
  const customer = await getUpmindSessionCustomer();
  if (!customer.clientId) return null;

  const workspace = await resolveUpmindBillingWorkspace(prisma, customer.clientId);
  if (workspace?.profileId !== access.profileId || workspace.clientId !== access.activeClientId) return null;
  return { prisma, upmindClientId: customer.clientId, clientId: workspace.clientId };
}
