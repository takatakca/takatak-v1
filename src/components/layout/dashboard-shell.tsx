"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import type { SessionSnapshot } from "@/lib/auth/session-snapshot";

import {
  DesktopSidebar,
  MobileSidebar,
} from "./dashboard-sidebar";
import { DashboardTopbar } from "./dashboard-topbar";
import { isWebDomainWorkspace, WebDomainShell } from "@/components/web-hosting/web-domain-shell";
import { DashboardLanguageProvider } from "@/components/layout/dashboard-language";
import type { DashboardLocale } from "@/lib/dashboard/ui-language";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

/** Dashboard frame in the account's language (Account settings › Preferences). */
export function DashboardShell({
  language = "en",
  ...props
}: {
  children: ReactNode;
  session: SessionSnapshot;
  unreadNotificationCount?: number;
  language?: DashboardLocale;
}) {
  return (
    <DashboardLanguageProvider language={language}>
      <DashboardShellFrame {...props} />
    </DashboardLanguageProvider>
  );
}

function DashboardShellFrame({
  children,
  session,
  unreadNotificationCount = 0,
}: {
  children: ReactNode;
  session: SessionSnapshot;
  unreadNotificationCount?: number;
}) {
  const fr = useDashboardLanguage() === "fr";
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] =
    useState(false);

  const isSocialWorkspace =
    pathname === "/dashboard/social" ||
    pathname.startsWith(
      "/dashboard/social/",
    );

  /*
   * Social Media has its own application shell.
   * Authentication and workspace resolution remain
   * inside dashboard/layout.tsx.
   */
  if (isSocialWorkspace) {
    return <>{children}</>;
  }

  if (isWebDomainWorkspace(pathname)) {
    return <WebDomainShell>{children}</WebDomainShell>;
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7]">
      <a
        href="#main-content"
        className="sr-only z-[200] rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[#1565D8]"
      >
        {fr ? "Aller au contenu" : "Skip to content"}
      </a>
      <DesktopSidebar session={session} />

      <MobileSidebar
        open={mobileOpen}
        onClose={() =>
          setMobileOpen(false)
        }
        session={session}
      />

      <div className="lg:pl-[var(--dash-sidebar)]">
        <DashboardTopbar
          onOpenSidebar={() =>
            setMobileOpen(true)
          }
          session={session}
          unreadNotificationCount={unreadNotificationCount}
        />

        {!session.configured ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
            {fr ? "L’authentification n’est pas configurée. Ajoutez les variables d’environnement Supabase requises." : "Authentication is not configured. Add the required Supabase environment variables."}
          </div>
        ) : null}

        <main id="main-content" tabIndex={-1} className="dashboard-main mx-auto w-full max-w-[1280px] min-[1800px]:max-w-[1560px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
