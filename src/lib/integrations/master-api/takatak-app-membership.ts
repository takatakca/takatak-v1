import "server-only";
import { getPrisma } from "@/lib/db/prisma";

type MembershipIdentity = {
  id: string;
  accountStatus: string | null;
  primaryEmailVerified: boolean;
  profile: null | {
    authUserId: string | null;
    status: string;
    memberships: Array<{ id: string; clientId: string }>;
  };
};

export function selectTakatakAppMembership(identity: MembershipIdentity | null, verifiedAuthUserId: string, requestedClientId: string) {
  if (!identity || identity.accountStatus !== "active" || !identity.primaryEmailVerified ||
      identity.profile?.status !== "active" || identity.profile.authUserId !== verifiedAuthUserId ||
      identity.profile.memberships.length !== 1 || identity.profile.memberships[0].clientId !== requestedClientId) return null;
  const membership = identity.profile.memberships[0];
  return { subjectId: identity.id, tenantId: membership.clientId, membershipId: membership.id };
}

// Internal service only. Caller must supply a server-verified auth user ID,
// never an identity asserted by the satellite or browser.
export async function resolveTakatakAppMembership(verifiedAuthUserId: string, clientId: string) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(verifiedAuthUserId) || !uuid.test(clientId)) return null;
  const prisma = getPrisma();
  if (!prisma) throw new Error("Membership verification unavailable");
  const identity = await prisma.masterIdentity.findUnique({
    where: { authUserId: verifiedAuthUserId },
    select: { id: true, accountStatus: true, primaryEmailVerified: true,
      profile: { select: { authUserId: true, status: true,
        memberships: { where: { clientId, status: "active", client: { status: "active" } },
          select: { id: true, clientId: true } } } } },
  });
  return selectTakatakAppMembership(identity, verifiedAuthUserId, clientId);
}
