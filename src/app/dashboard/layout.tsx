// Phase 3/14/15A — Dashboard layout.
// Phase 15A: access resolution is Profile + ClientMembership based via
// getServerAccessContext. Denied states render safe screens — never demo
// data, never another client's data, never owner defaults.
import { getDashboardLanguage } from "@/lib/dashboard/language";
import { accountSay } from "@/lib/dashboard/account-language";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AccessDenied } from "@/components/security/access-denied";
import { MembershipRequired } from "@/components/security/membership-required";
import { CheckNetworkScreen } from "@/components/network/check-network-screen";
import { PlanHandoff } from "@/components/dashboard/plan-handoff";
import { SecurityPrompts } from "@/components/security/security-prompts";
import type { SessionSnapshot } from "@/lib/auth/session-snapshot";
import { AUTH_STATUS_HEADER, SUPPORT_RETURN_PATH_HEADER } from "@/lib/auth/session-user";
import { getServerAccessContext } from "@/lib/security/access-context";
import { ensureProfileForAuthenticatedUser } from "@/lib/auth/profile-sync";
import { Building2 } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { setActiveClient } from "@/app/dashboard/select-client/actions";
import { getEffectivePermissions } from "@/lib/security/effective-permissions";
import { getEnabledServiceModules } from "@/lib/services/service-access";
import { getAlkaoServiceModules } from "@/lib/ticketing/alkao-access";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Pages without a title of their own show "Tableau de bord" in the account's language.
export async function generateMetadata() {
  const say = await accountSay().catch(() => (text: string) => text.split(" · ")[0]);
  return { title: say("Tableau de bord — TAKATAK · Dashboard — TAKATAK"), robots: { index: false, follow: false } };
}

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const requestHeaders = await headers();
  const authStatus = requestHeaders.get(AUTH_STATUS_HEADER);
  const supportReturnPath = requestHeaders.get(SUPPORT_RETURN_PATH_HEADER);
  if (authStatus === "network") {
    return <CheckNetworkScreen />;
  }

  // Profile create/update already runs on login, register, and callback.
  // Doing it on every dashboard render adds a remote Postgres round-trip.
  if (authStatus !== "authenticated") {
    await ensureProfileForAuthenticatedUser();
  }

  const { runtime, access, displayEmail, profileDetails, activeClientName } =
    await getServerAccessContext();

  // Production runtime without auth env: safe setup-required state (Phase 14).
  if (access.mode === "denied" && access.reason === "production_foundation_blocked") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-500">Configuration requise · Setup required</p>
          <h1 className="mt-2 text-xl font-semibold text-slate-900">Tableau de bord injoignable · Dashboard unavailable</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            L’authentification n’est pas configurée pour ce déploiement : le tableau de bord est désactivé. Un administrateur doit définir les variables d’environnement Supabase pour ouvrir l’accès. · Authentication is not configured for this deployment, so the dashboard is disabled. An administrator must set the Supabase environment variables before access is possible.
          </p>
        </div>
      </main>
    );
  }

  if (access.mode === "denied") {
    switch (access.reason) {
      case "not_authenticated":
        redirect(
          supportReturnPath ? `/login?next=${encodeURIComponent(supportReturnPath)}` : "/login",
        );
        break;
      case "membership_suspended":
        return (
          <AccessDenied
            title="Accès à l’espace suspendu · Workspace access suspended"
            message="Votre accès à cet espace a été suspendu. Écrivez à un administrateur de l’espace si c’est une erreur. · Your access to this workspace has been suspended. Contact a workspace administrator if you believe this is a mistake."
          />
        );

      case "client_inactive":
        return (
          <AccessDenied
            title="Espace indisponible · Workspace unavailable"
            message="Cet espace est en pause ou archivé. Écrivez à l’équipe TAKATAK si l’accès doit être rétabli. · This workspace is paused or archived. Contact a Platform Admin if access should be restored."
          />
        );
      
      case "client_not_allowed":
      case "membership_missing":
        // A new client without a workspace yet: the plan they built on takatak.ca still reaches the team.
        return (
          <>
            <MembershipRequired email={displayEmail} />
            <PlanHandoff />
            <SecurityPrompts />
          </>
        );
      case "profile_disabled":
        return <AccessDenied title="Compte désactivé · Account disabled" message="Ce compte est désactivé. Écrivez à votre administrateur TAKATAK. · This account is disabled. Contact your TAKATAK administrator." />;
      case "profile_missing":
        return <AccessDenied title="Profil introuvable · Profile not found" message="Le profil de votre compte est introuvable. Écrivez à votre administrateur TAKATAK. · Your account profile could not be resolved. Contact your TAKATAK administrator." />;
      case "identity_mismatch":
        redirect(
          supportReturnPath
            ? `/login?error=session_expired&next=${encodeURIComponent(supportReturnPath)}`
            : "/login?error=session_expired",
        );
        break;
      default:
        return <AccessDenied title="Temporairement indisponible · Temporarily unavailable" message="L’accès aux données n’a pas pu être vérifié en toute sécurité. Réessayez sous peu. · Data access could not be resolved safely. Try again shortly." />;
    }
  }

  if (access.mode === "selection_required") {
    const prisma = getPrisma();

    const clients = prisma
      ? await prisma.client.findMany({
          where: {
            id: {
              in: access.allowedClientIds,
            },
          },
          select: {
            id: true,
            name: true,
            status: true,
          },
          orderBy: {
            name: "asc",
          },
        })
      : [];

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">
            Choisir un espace · Select a workspace
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Choisissez l’espace où entrer. · Choose the workspace you want to access.
          </p>

          <div className="mt-5 space-y-2">
            {clients.map((client) => (
              <form key={client.id} action={setActiveClient}>
                <input
                  type="hidden"
                  name="clientId"
                  value={client.id}
                />
                {supportReturnPath && <input type="hidden" name="next" value={supportReturnPath} />}

                <button
                  type="submit"
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <Building2
                    className="h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />

                  <span>{client.name}</span>
                </button>
              </form>
            ))}

            {clients.length === 0 ? (
              <p className="text-sm text-slate-500">
                Aucun espace accessible n’a pu être chargé. · No accessible workspace could be loaded.
              </p>
            ) : null}
          </div>
        </div>
      </main>
    );
  }

  let unreadNotificationCount = 0;
  
  if (
    access.mode === "platform_admin" ||
    access.mode === "client_scoped"
  ) {
    const prisma = getPrisma();
  
    if (prisma) {
      unreadNotificationCount = await prisma.notification
        .count({
          where: {
            status: "unread",
            ...(access.mode === "client_scoped"
              ? { clientId: access.activeClientId }
              : {}),
          },
        })
        .catch(() => 0);
    }
  }

  const enabledServiceModules = [
    ...(await getEnabledServiceModules(access)),
    ...getAlkaoServiceModules(access),
  ];

  const session: SessionSnapshot = {
    configured:
      runtime.mode !== "development_foundation" ||
      !runtime.foundationAllowed,
  
    profileId: profileDetails?.id ?? null,
  
    email:
      profileDetails?.email ??
      displayEmail,
  
    firstName:
      profileDetails?.firstName ?? null,
  
    lastName:
      profileDetails?.lastName ?? null,
  
    displayName:
      profileDetails?.displayName ?? null,
  
    role:
      access.mode === "foundation_demo"
        ? "owner"
        : access.mode === "client_scoped"
          ? access.role
          : null,
    
    effectivePermissions:
      getEffectivePermissions(access),
    
    platformRole:
      profileDetails?.role ?? null,
    
    accessMode:
      access.mode === "foundation_demo"
        ? "foundation_demo"
        : access.mode === "platform_admin"
          ? "platform_admin"
          : "client_scoped",

    activeClientId:
      access.mode === "client_scoped"
        ? access.activeClientId
        : null,
  
    activeClientName,

    enabledServiceModules,
  };
  // Foundation mode keeps configured=false so the existing warning renders.
  if (access.mode === "foundation_demo") session.configured = false;

  // The account's dashboard language (Account settings › Preferences); English by default.
  const language = await getDashboardLanguage(profileDetails?.id);

  return (
    <DashboardShell
      language={language}
      session={session}
      unreadNotificationCount={unreadNotificationCount}
    >
      {children}
      {access.mode === "client_scoped" ? <PlanHandoff /> : null}
      {/* Security screens: support identity checks and new-device sign-ins (not in the foundation demo). */}
      {access.mode !== "foundation_demo" ? <SecurityPrompts /> : null}
    </DashboardShell>
  );
}
