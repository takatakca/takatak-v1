"use client";

import { useWord } from "@/components/dashboard/use-word";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Lock, X } from "lucide-react";
import { AccessibleDialog } from "@/components/ui/accessible-dialog";
import { APP_NAME, APP_NAME_BADGE, NAV_SECTIONS, STAFF_ONLY_ROUTES } from "@/lib/dashboard/dashboard-config";
import type { NavItem } from "@/lib/dashboard/types";
import type { SessionSnapshot } from "@/lib/auth/session-snapshot";
import { MODULE_ACCESS } from "@/lib/security/roles";
import { navLabel } from "@/lib/dashboard/nav-fr";
import { useDashboardLocale } from "@/components/layout/dashboard-language";

function collectHrefs(items: NavItem[]): string[] {
  return items.flatMap((item) => [item.href, ...(item.children ? collectHrefs(item.children) : [])]);
}

function itemIsActive(pathname: string, href: string, allHrefs: string[]): boolean {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }
  const moreSpecific = allHrefs.some(
    (other) => other !== href && other.startsWith(`${href}/`) && pathname.startsWith(other),
  );
  if (moreSpecific) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavRow({
  item,
  session,
  pathname,
  allHrefs,
  onNavigate,
  nested = false,
}: {
  item: NavItem;
  session: SessionSnapshot;
  pathname: string;
  allHrefs: string[];
  onNavigate?: () => void;
  nested?: boolean;
}) {
  const Icon = item.icon;
  const language = useDashboardLocale();
  const label = navLabel(item.label, language);
  const children = item.children ?? [];
  const hasChildren = children.length > 0 || item.hasDropdown;
  const childActive = children.some((child) => itemIsActive(pathname, child.href, allHrefs));
  const active = itemIsActive(pathname, item.href, allHrefs);
  const [open, setOpen] = useState(childActive || (hasChildren && active));

  useEffect(() => {
    if (childActive || (hasChildren && active)) setOpen(true);
  }, [childActive, hasChildren, active]);

  if (
    item.serviceModule &&
    !session.enabledServiceModules.includes(item.serviceModule)
  ) {
    return null;
  }

  const isPlatformAdminItem =
    item.href === "/dashboard/admin" || item.href.startsWith("/dashboard/admin/");
  const hasPlatformAdminAccess =
    session.platformRole === "owner" || session.platformRole === "admin";
  if (session.configured && !hasPlatformAdminAccess && STAFF_ONLY_ROUTES.has(item.href)) {
    return null;
  }
  const requiredPermission = isPlatformAdminItem ? undefined : MODULE_ACCESS[item.href];
  const allowed =
    !session.configured ||
    (isPlatformAdminItem
      ? hasPlatformAdminAccess
      : !requiredPermission || session.effectivePermissions.includes(requiredPermission));

  if (!allowed) {
    return (
      <div className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-white/35">
        <Icon className="h-4 w-4 shrink-0" />
        <span className="truncate" title={label}>{label}</span>
        <Lock className="ml-auto h-3 w-3" />
      </div>
    );
  }

  if (nested) {
    return (
      <Link
        href={item.href}
        prefetch={false}
        onClick={onNavigate}
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition hover:text-white"
      >
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? "bg-[#29C3FF]" : "bg-transparent"}`}
        />
        <span className={active ? "font-medium text-white" : "text-white/60"} title={label}>{label}</span>
      </Link>
    );
  }

  const hostingModuleActive =
    item.href === "/dashboard/hosting" &&
    (pathname === "/dashboard/hosting" || pathname.startsWith("/dashboard/hosting/"));

  return (
    <div>
      <div
        className={`flex items-center rounded-lg ${
          hostingModuleActive
            ? "border-l-2 border-[#29C3FF] bg-[#1565D8]/90"
            : (active || childActive) && hasChildren
              ? "bg-white/10"
              : ""
        } ${!hostingModuleActive && active && !hasChildren ? "bg-white/10" : ""}`}
      >
        <Link
          href={item.href}
          prefetch={false}
          onClick={onNavigate}
          className={`group flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-[13px] font-medium transition ${
            active || childActive ? "text-white" : "text-white/70 hover:text-white"
          }`}
        >
          <Icon className={`h-4 w-4 shrink-0 ${active || childActive ? "text-white" : "text-white/55"}`} />
          <span className="truncate" title={label}>{label}</span>
        </Link>
        {hasChildren ? (
          <button
            type="button"
            aria-expanded={open}
            aria-label={language === "es" ? (open ? `Contraer ${label}` : `Expandir ${label}`) : language === "fr" ? (open ? `Replier ${label}` : `Déplier ${label}`) : open ? `Collapse ${label}` : `Expand ${label}`}
            onClick={() => setOpen((current) => !current)}
            className="px-2 py-2 text-white/45 hover:text-white"
          >
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : null}
      </div>
      {hasChildren && open ? (
        <div className="ml-8 mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
          {children.map((child) => (
            <NavRow
              key={`${child.label}-${child.href}`}
              item={child}
              session={session}
              pathname={pathname}
              allHrefs={allHrefs}
              onNavigate={onNavigate}
              nested
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function NavLinks({ session, onNavigate }: { session: SessionSnapshot; onNavigate?: () => void }) {
  const pathname = usePathname();
  const language = useDashboardLocale();
  const allHrefs = collectHrefs(NAV_SECTIONS.flatMap((section) => section.items));

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV_SECTIONS.map((section, si) => (
        <div key={section.title ?? si}>
          {section.title ? (
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
              {navLabel(section.title, language)}
            </p>
          ) : null}
          <div className="space-y-0.5">
            {section.items.map((item) => (
              <NavRow
                key={`${item.label}-${item.href}`}
                item={item}
                session={session}
                pathname={pathname}
                allHrefs={allHrefs}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function BrandMark() {
  return (
    // Official TAKATAK mark (same file as the app icon), never the retired orange or gold marks.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/icons/icon-192.png"
      alt=""
      width={36}
      height={36}
      className="h-9 w-9 shrink-0 rounded-full shadow-[0_0_18px_rgba(31,139,255,0.35)]"
    />
  );
}

function SidebarFrame({ session, onNavigate }: { session: SessionSnapshot; onNavigate?: () => void }) {
  return (
    <div className="dash-sidebar-frame flex h-full flex-col bg-gradient-to-b from-[#0B1B3D] to-[#060D1F] text-white">
      <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
        <BrandMark />
        <div className="leading-tight">
          <p className="text-[15px] font-extrabold tracking-[0.06em] text-white">{APP_NAME}</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#29C3FF]/80">
            {APP_NAME_BADGE}
          </p>
        </div>
      </div>
      <NavLinks session={session} onNavigate={onNavigate} />
    </div>
  );
}

export function DesktopSidebar({ session }: { session: SessionSnapshot }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[var(--dash-sidebar)] lg:block">
      <SidebarFrame session={session} />
    </aside>
  );
}

export function MobileSidebar({
  open,
  onClose,
  session,
}: {
  open: boolean;
  onClose: () => void;
  session: SessionSnapshot;
}) {
  const w = useWord();
  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      ariaLabel={w("Menu · Menu")}
      overlayClassName="fixed inset-0 z-40 lg:hidden"
      backdropClassName="absolute inset-0 bg-slate-900/60"
      panelClassName="absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-xl"
    >
      <SidebarFrame session={session} onNavigate={onClose} />
      <button
        type="button"
        data-no-pending
        data-dialog-initial-focus
        onClick={onClose}
        aria-label={w("Close sidebar")}
        className="absolute right-3 top-4 rounded-md p-1.5 text-white/70 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <X className="h-5 w-5" />
      </button>
    </AccessibleDialog>
  );
}
