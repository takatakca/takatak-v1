import "server-only";

import {
  ensurePersonalClientWorkspace,
  ensureProfileForAuthenticatedUser,
} from "@/lib/auth/profile-sync";
import { createAuthErrorId } from "@/lib/auth/auth-error-id";
import { getPrisma } from "@/lib/db/prisma";
import { findUpmindCustomerId } from "@/lib/integrations/upmind/upmind-customers";

export type UpmindSessionCustomer = {
  authenticated: boolean;
  clientId: string | null;
};

const UPMIND_AUTH_TIMEOUT_MS = 2_500;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function withTimeout<T>(
  work: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
): Promise<T | null> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work(controller.signal),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          controller.abort();
          resolve(null);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

/**
 * Link the billing customer the person registered (same email) to their
 * TAKATAK profile if none is stored yet. Never creates one. Safe to call on every request; no-ops when already linked.
 * Never throws. Never blocks TAKATAK authentication.
 */
export async function linkUpmindCustomerForProfile(
  profileId: string,
): Promise<string | null> {
  const prisma = getPrisma();
  if (!prisma) {
    return null;
  }

  const errorId = createAuthErrorId();

  try {
    const result = await withTimeout(
      async (signal) => {
        const profile = await prisma.profile.findUnique({
          where: { id: profileId, status: "active" },
          select: {
            id: true,
            email: true,
            displayName: true,
            upmindClientId: true,
            masterIdentity: {
              select: {
                primaryEmail: true,
                primaryEmailVerified: true,
              },
            },
          },
        });

        if (!profile || signal.aborted) {
          return null;
        }

        // Profile.email may exist before confirmation; only a verified
        // MasterIdentity email is safe for billing-account matching.
        const profileEmail = profile.email?.trim() ?? "";
        const verifiedEmail = profile.masterIdentity?.primaryEmail?.trim() ?? "";
        if (
          !profileEmail ||
          profile.masterIdentity?.primaryEmailVerified !== true ||
          verifiedEmail.toLowerCase() !== profileEmail.toLowerCase()
        ) {
          return null;
        }

        const normalizedEmail = profileEmail.toLowerCase();
        await ensurePersonalClientWorkspace(
          profile.id,
          profileEmail,
          profile.displayName || profileEmail || "TAKATAK user",
        );

        if (profile.upmindClientId) {
          return profile.upmindClientId;
        }

        const clientId = await findUpmindCustomerId(normalizedEmail, signal);

        if (!clientId || signal.aborted) {
          return null;
        }

        // The profile can change while the paginated billing lookup is in flight.
        // Let two simultaneous requests converge only on the very same link.
        const identity = { id: profile.id, email: profile.email, status: "active" } as const;
        try {
          const linked = await prisma.profile.updateMany({
            where: { ...identity, upmindClientId: null },
            data: { upmindClientId: clientId },
          });
          if (linked.count === 1) return clientId;
        } catch (error) {
          if (!isUniqueConstraintError(error)) throw error;
        }

        const existing = await prisma.profile.findFirst({
          where: { ...identity, upmindClientId: clientId },
          select: { upmindClientId: true },
        });
        return existing?.upmindClientId ?? null;
      },
      UPMIND_AUTH_TIMEOUT_MS,
    );

    return result;
  } catch {
    console.error(
      `[upmind-session] errorId=${errorId} stage=link_customer profileLinked=false`,
    );
    return null;
  }
}

/**
 * Fire-and-forget Upmind sync after a TAKATAK session already exists.
 * Passenger has no reliable job queue; a short in-process task is enough
 * and must never delay or fail login.
 */
export function scheduleUpmindCustomerLink(profileId: string): void {
  setTimeout(() => {
    void linkUpmindCustomerForProfile(profileId);
  }, 0);
}

/**
 * For a signed-in TAKATAK user, return the Upmind customer id that checkout
 * should attach as client-id, when the person already has a billing account.
 */
export async function getUpmindSessionCustomer(): Promise<UpmindSessionCustomer> {
  const sync = await ensureProfileForAuthenticatedUser();

  if (
    sync.outcome === "denied" ||
    sync.outcome === "unavailable" ||
    sync.outcome === "error"
  ) {
    return {
      authenticated: sync.outcome !== "denied",
      clientId: null,
    };
  }

  const clientId = await linkUpmindCustomerForProfile(sync.profileId);
  return { authenticated: true, clientId };
}
