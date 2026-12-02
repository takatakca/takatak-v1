"use client";

import { useWord } from "@/components/dashboard/use-word";
import {
  Eye,
  MapPin,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { InstagramSubscribedDashboard } from "@/components/social/platforms/instagram-subscribed-dashboard";
import type { InstagramLiveStats } from "@/lib/social/instagram-live-stats";
import { ThreadsSubscribedDashboard } from "@/components/social/platforms/threads-subscribed-dashboard";
import { withSocialPreview } from "@/components/social/preview/social-preview-query";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

type StartAuthorizationResponse = {
  ok?: boolean;
  message?: string;
  authorization?: {
    authorizationUrl?: string;
  };
  selection?: {
    displayName?: string;
    profileImageUrl?: string | null;
  };
};

async function readJson(
  response: Response,
): Promise<StartAuthorizationResponse> {
  try {
    return (await response.json()) as StartAuthorizationResponse;
  } catch {
    return {};
  }
}

function EducationColumn({
  title,
  description,
  icon: Icon,
  image,
  imageAlt,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  image: string;
  imageAlt: string;
}) {
  const w = useWord();
  return (
    <article className="flex min-h-[420px] flex-col overflow-hidden bg-white px-7 pt-8">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[18px] font-medium leading-7 text-[#30343a]">
            {w(title)}
          </h2>
          <p className="mt-2 max-w-[280px] text-[14px] leading-6 text-[#68717a]">
            {w(description)}
          </p>
        </div>

        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#efeeff] text-[#292531]">
          <Icon className="h-6 w-6" strokeWidth={1.7} />
        </span>
      </div>

      <div className="relative mt-auto h-[250px] w-full">
        <Image
          src={image}
          alt={imageAlt}
          fill
          sizes="(min-width: 1024px) 30vw, 100vw"
          className="object-contain object-bottom"
        />
      </div>
    </article>
  );
}

export function InstagramConnectPage({
  activeBrandId,
  canManage,
  isConnected,
  hasSocialHistory,
  connectedLabel,
  profileImageUrl = null,
  resolutionIssue = null,
  connectedVia = null,
  facebookConnectionId = null,
  facebookPageSelected = false,
  facebookNeedsPage = false,
  liveStats = null,
}: {
  activeBrandId: string | null;
  canManage: boolean;
  isConnected: boolean;
  hasSocialHistory: boolean;
  connectedLabel: string | null;
  profileImageUrl?: string | null;
  resolutionIssue?: "ambiguous" | "missing" | null;
  connectedVia?: "instagram_login" | "facebook_page" | null;
  facebookConnectionId?: string | null;
  facebookPageSelected?: boolean;
  facebookNeedsPage?: boolean;
  liveStats?: InstagramLiveStats | null;
}) {
  return (
    <DirectLoginConnectPage
      network="instagram"
      liveStats={liveStats}
      activeBrandId={activeBrandId}
      canManage={canManage}
      isConnected={isConnected}
      hasSocialHistory={hasSocialHistory}
      connectedLabel={connectedLabel}
      profileImageUrl={profileImageUrl}
      resolutionIssue={resolutionIssue}
      connectedVia={connectedVia}
      facebookConnectionId={facebookConnectionId}
      facebookPageSelected={facebookPageSelected}
      facebookNeedsPage={facebookNeedsPage}
      instagramLinkedViaFacebook={false}
    />
  );
}

export function ThreadsConnectPage({
  activeBrandId,
  canManage,
  isConnected,
  hasSocialHistory,
  connectedLabel,
  profileImageUrl = null,
  resolutionIssue = null,
  connectedVia = null,
  facebookConnectionId = null,
  facebookPageSelected = false,
  facebookNeedsPage = false,
  instagramLinkedViaFacebook = false,
  liveStats = null,
}: {
  activeBrandId: string | null;
  canManage: boolean;
  isConnected: boolean;
  hasSocialHistory: boolean;
  connectedLabel: string | null;
  profileImageUrl?: string | null;
  resolutionIssue?: "ambiguous" | "missing" | null;
  connectedVia?: "threads_login" | "facebook_page" | null;
  facebookConnectionId?: string | null;
  facebookPageSelected?: boolean;
  facebookNeedsPage?: boolean;
  instagramLinkedViaFacebook?: boolean;
  liveStats?: InstagramLiveStats | null;
}) {
  return (
    <DirectLoginConnectPage
      network="threads"
      liveStats={liveStats}
      activeBrandId={activeBrandId}
      canManage={canManage}
      isConnected={isConnected}
      hasSocialHistory={hasSocialHistory}
      connectedLabel={connectedLabel}
      profileImageUrl={profileImageUrl}
      resolutionIssue={resolutionIssue}
      connectedVia={connectedVia}
      facebookConnectionId={facebookConnectionId}
      facebookPageSelected={facebookPageSelected}
      facebookNeedsPage={facebookNeedsPage}
      instagramLinkedViaFacebook={instagramLinkedViaFacebook}
    />
  );
}

function DirectLoginConnectPage({
  network,
  activeBrandId,
  canManage,
  isConnected,
  hasSocialHistory,
  connectedLabel,
  profileImageUrl = null,
  resolutionIssue = null,
  connectedVia = null,
  facebookConnectionId = null,
  facebookPageSelected = false,
  facebookNeedsPage = false,
  instagramLinkedViaFacebook = false,
  liveStats = null,
}: {
  network: "instagram" | "threads";
  activeBrandId: string | null;
  canManage: boolean;
  isConnected: boolean;
  hasSocialHistory: boolean;
  connectedLabel: string | null;
  profileImageUrl?: string | null;
  resolutionIssue?: "ambiguous" | "missing" | null;
  connectedVia?: "instagram_login" | "threads_login" | "facebook_page" | null;
  facebookConnectionId?: string | null;
  facebookPageSelected?: boolean;
  facebookNeedsPage?: boolean;
  instagramLinkedViaFacebook?: boolean;
  liveStats?: InstagramLiveStats | null;
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const router = useRouter();
  const searchParams = useSearchParams();
  const [busy, setBusy] = useState<"oauth" | "facebook" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const label = network === "instagram" ? "Instagram" : "Threads";
  const accent = network === "instagram" ? "#ff0064" : "#000000";
  const canAttachViaFacebook =
    Boolean(facebookConnectionId) &&
    facebookPageSelected &&
    (network === "instagram" || instagramLinkedViaFacebook);

  async function startOAuth() {
    if (busy) {
      return;
    }

    if (!canManage) {
      setError(
        w("You do not have permission to manage social connections."),
      );
      return;
    }

    if (!activeBrandId) {
      setError(w(`Choisissez une marque active avant de brancher ${label}. · Choose an active brand before connecting ${label}.`));
      return;
    }

    setBusy("oauth");
    setError(null);

    try {
      const response = await fetch("/api/social/connections/start", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider: network,
          businessBrandId: activeBrandId,
          returnPath: withSocialPreview(
            `/dashboard/social/${network}?connections=open`,
            searchParams,
          ),
        }),
      });

      const result = await readJson(response);
      const authorizationUrl = result.authorization?.authorizationUrl;

      if (!response.ok || !result.ok || !authorizationUrl) {
        setError(
          result.message ??
            w(`L’autorisation ${label} n’a pas pu démarrer. · ${label} authorization could not be started.`),
        );
        setBusy(null);
        return;
      }

      window.location.assign(authorizationUrl);
    } catch {
      setError(w(`L’autorisation ${label} n’a pas pu démarrer. · ${label} authorization could not be started.`));
      setBusy(null);
    }
  }

  async function connectViaFacebook() {
    if (busy) {
      return;
    }

    if (!canManage) {
      setError(
        w("You do not have permission to manage social connections."),
      );
      return;
    }

    if (!facebookConnectionId) {
      setError(
        w("Select a Facebook Page before connecting this way."),
      );
      return;
    }

    setBusy("facebook");
    setError(null);

    try {
      const response = await fetch(
        `/api/social/connections/${encodeURIComponent(
          facebookConnectionId,
        )}/${network}`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
          },
        },
      );
      const result = await readJson(response);

      if (!response.ok || !result.ok) {
        setError(
          result.message ??
            w(`${label} n’a pas pu être branché depuis Facebook. · ${label} could not be connected from Facebook.`),
        );
        setBusy(null);
        return;
      }

      // Threads linked to Facebook continues on the Threads authorization
      // page; Instagram does the same on Facebook when Meta needs more
      // permissions (as the connections window does).
      const authorizationUrl = result.authorization?.authorizationUrl;

      if (authorizationUrl) {
        window.location.assign(authorizationUrl);
        return;
      }

      router.refresh();
    } catch {
      setError(w(`${label} n’a pas pu être branché depuis Facebook. · ${label} could not be connected from Facebook.`));
      setBusy(null);
    }
  }

  if (resolutionIssue === "ambiguous") {
    return (
      <div className="rounded-[14px] border border-amber-200 bg-amber-50 px-5 py-6 text-sm text-amber-950">
        {w(`Plusieurs sélections ${label} demandent votre attention. Ouvrez Gérer les connexions et confirmez un seul compte ${label} pour cette marque. · Multiple ${label} selections need attention. Open Manage connections and confirm a single ${label} account for this brand.`)}
      </div>
    );
  }

  if (isConnected || hasSocialHistory) {
    return (
      <div className="space-y-7 px-1 pb-16 pt-2">
        {network === "threads" ? (
          <header className="flex items-center gap-4">
            {profileImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profileImageUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full object-cover"
              />
            ) : (
              <span
                className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-semibold text-white"
                style={{ backgroundColor: accent }}
              >
                {(connectedLabel ?? label).slice(0, 1).toUpperCase()}
              </span>
            )}
            <div>
              <p className="text-sm font-medium text-slate-500">
                {w(label)}
              </p>
              <h1 className="text-[28px] font-semibold leading-tight text-[#20242A]">
                {connectedLabel ?? w(`Compte ${label} · ${label} account`)}
              </h1>
            </div>
          </header>
        ) : null}

        {!isConnected ? (
          <section className="flex flex-col gap-4 rounded-[14px] border border-slate-200 bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[17px] font-semibold text-slate-950">
                {w(`Aucun compte ${label} branché · No ${label} account connected`)}
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {w(`L’historique ${label} enregistré est conservé. Rebranchez le même compte pour retrouver seulement ses statistiques. · Your saved ${label} history remains stored. Reconnect the same account to restore only that account’s analytics.`)}
              </p>
            </div>

            <Link
              href={withSocialPreview(
                `/dashboard/social/${network}?connections=open`,
                searchParams,
              )}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-[10px] bg-[#2c1929] px-6 text-sm font-semibold text-[#ddff35] transition hover:bg-[#3b2237]"
            >
              {w(`Rebrancher ${label} · Reconnect ${label}`)}
            </Link>
          </section>
        ) : null}

        {isConnected && !liveStats ? (
          <p className="rounded-[14px] border border-slate-200 bg-white px-5 py-4 text-sm leading-6 text-slate-600">
            {w(`Ce compte ${label} est branché à la marque. TAKATAK n’importe pas encore les statistiques ${label} : les chiffres ci-dessous restent vides. · This ${label} account is connected to the brand. TAKATAK does not import ${label} statistics yet, so the figures below stay empty.`)}
          </p>
        ) : null}

        {network === "instagram" ? (
          <InstagramSubscribedDashboard
            accountName={connectedLabel ?? w("Instagram account")}
            profileImageUrl={profileImageUrl}
            isConnected={isConnected}
            live={liveStats}
            canManage={canManage}
          />
        ) : (
          <div data-connected-via={connectedVia ?? undefined}>
            <ThreadsSubscribedDashboard
              accountName={connectedLabel ?? w("Threads account")}
              profileImageUrl={profileImageUrl}
              isConnected={isConnected}
              live={liveStats}
            />
          </div>
        )}
      </div>
    );
  }

  const connectDisabled = Boolean(busy) || !canManage || !activeBrandId;
  const metaThreadsNeedsInstagram =
    network === "threads" &&
    facebookPageSelected &&
    !instagramLinkedViaFacebook;
  const heading = canAttachViaFacebook
    ? w(`Choisissez comment brancher ${label} · Choose how to connect ${label}`)
    : w(`Branchez votre compte ${label} · Connect your ${label} account`);
  const description = canAttachViaFacebook
    ? w(`Utilisez le compte ${label} lié à votre page Facebook, ou connectez-vous séparément si ce compte ${label} n’est pas lié par Meta. · Use the ${label} account linked to your Facebook Page, or sign in independently if this ${label} account is not linked through Meta.`)
    : metaThreadsNeedsInstagram
      ? w("Connect Instagram from Facebook first to use Threads linked to that Meta account, or sign in with Threads independently.")
      : facebookNeedsPage
        ? w(`Terminez le choix de la page Facebook pour utiliser ${label} lié à cette page, ou connectez-vous à ${label} séparément. · Finish Facebook Page selection to use ${label} linked to that Page, or sign in with ${label} independently.`)
        : w(`Connectez-vous à ${label} séparément, ou branchez d’abord Facebook si ce compte ${label} est déjà lié à une page Facebook. · Sign in with ${label} independently, or connect Facebook first if this ${label} account is already linked to a Facebook Page.`);

  return (
    <div className="space-y-7 px-1 pb-16 pt-2">
      <header>
        <h1 className="text-[30px] font-semibold leading-tight text-[#20242A]">
          {w(label)}
        </h1>
      </header>

      <section className="flex flex-col gap-6 rounded-[18px] border border-[#a8b4ff] bg-[#ebeaff] px-7 py-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-[21px] font-semibold leading-7 text-[#292d34]">
              {w(heading)}
            </h2>
            <p className="mt-2 max-w-xl text-[15px] leading-6 text-[#505761]">
              {w(description)}
            </p>
            {error ? (
              <p className="mt-3 text-sm text-rose-700" role="alert">
                {w(error)}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-3 sm:items-end">
            {canAttachViaFacebook ? (
              <button
                type="button"
                disabled={connectDisabled}
                onClick={() => {
                  void connectViaFacebook();
                }}
                className="inline-flex h-[50px] items-center justify-center rounded-[10px] bg-[#2c1929] px-7 text-[15px] font-semibold text-[#ddff35] transition hover:bg-[#3b2237] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === "facebook"
                  ? w(`Branchement de ${label}… · Connecting ${label}…`)
                  : w(`Utiliser ${label} lié à Facebook · Use ${label} linked to Facebook`)}
              </button>
            ) : (
              <button
                type="button"
                disabled={connectDisabled}
                onClick={() => {
                  void startOAuth();
                }}
                className="inline-flex h-[50px] items-center justify-center rounded-[10px] bg-[#2c1929] px-7 text-[15px] font-semibold text-[#ddff35] transition hover:bg-[#3b2237] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === "oauth"
                  ? w(`Ouverture de ${label}… · Opening ${label}…`)
                  : w(`Brancher ${label} · Connect ${label}`)}
              </button>
            )}

            {canAttachViaFacebook ? (
              <button
                type="button"
                disabled={connectDisabled}
                onClick={() => {
                  void startOAuth();
                }}
                className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#493546] bg-white px-5 text-[14px] font-medium text-[#342431] transition hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === "oauth"
                  ? w(`Ouverture de ${label}… · Opening ${label}…`)
                  : w(`Ou connectez-vous à ${label} séparément · Or sign in with ${label} independently`)}
              </button>
            ) : (
              <Link
                href={withSocialPreview(
                  `/dashboard/social/${network}?connections=open`,
                  searchParams,
                )}
                className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#493546] bg-white px-5 text-[14px] font-medium text-[#342431] transition hover:bg-[#f8f8f8]"
              >
                {metaThreadsNeedsInstagram
                  ? w("Connect Instagram from Facebook first")
                  : facebookNeedsPage
                    ? w("Select Facebook Page")
                    : w("Or connect Facebook first")}
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[18px] border border-[#e1e4e7] bg-white">
        <div className="grid lg:grid-cols-3 lg:divide-x lg:divide-[#e1e4e7]">
          <EducationColumn
            title={w("Audience")}
            description={w(`TAKATAK n’importe pas encore les statistiques d’audience ${label}. · TAKATAK does not import ${label} audience statistics yet.`)}
            icon={MapPin}
            image="/social/summary/community-growth.webp"
            imageAlt={w("Audience growth preview")}
          />
          <EducationColumn
            title={
              network === "instagram"
                ? w("Posts and reels")
                : w("Posts and replies")
            }
            description={w(`TAKATAK n’importe pas encore les statistiques de publications ${label}. · TAKATAK does not import ${label} post statistics yet.`)}
            icon={Eye}
            image="/social/summary/post-reach-bg.webp"
            imageAlt={w("Post performance preview")}
          />
          <EducationColumn
            title={
              network === "instagram"
                ? w("Facebook-linked or independent")
                : w("Facebook-linked or independent")
            }
            description={w(`Utilisez ${label} lié à votre page Facebook, ou connectez-vous séparément s’il n’est pas lié par Meta. · Use ${label} linked to your Facebook Page, or sign in independently if it is not linked through Meta.`)}
            icon={RefreshCw}
            image="/social/summary/ad-campaigns.webp"
            imageAlt={w("Connected networks preview")}
          />
        </div>
      </section>

      <section className="relative min-h-[245px] overflow-hidden rounded-[18px] border border-[#e1e4e7] bg-white px-8 py-9">
        <div className="relative z-10 max-w-2xl">
          <h2 className="text-[21px] font-medium leading-7 text-[#30343a]">
            {w("Connect social networks")}
          </h2>
          <p className="mt-4 text-[15px] leading-6 text-[#68717a]">
            {fr ? "Branchez vos comptes une seule fois. TAKATAK affiche seulement les vraies données reçues de l’API officielle de chaque réseau." : "Connect your accounts once. TAKATAK shows only real data received from each network's official API."}
          </p>
          <Link
            href={withSocialPreview(
              `/dashboard/social/${network}?connections=open`,
              searchParams,
            )}
            className="mt-5 inline-flex h-12 items-center justify-center rounded-[10px] border border-[#493546] bg-white px-7 text-[15px] font-medium text-[#342431] transition hover:bg-[#f8f8f8]"
          >
            {w("Connect social networks")}
          </Link>
        </div>
      </section>
    </div>
  );
}
