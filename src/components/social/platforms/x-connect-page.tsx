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
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { withSocialPreview } from "@/components/social/preview/social-preview-query";
import { XSubscribedDashboard } from "@/components/social/platforms/x-subscribed-dashboard";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";

type StartAuthorizationResponse = {
  ok?: boolean;
  message?: string;
  authorization?: {
    authorizationUrl?: string;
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

export function XConnectPage({
  activeBrandId,
  canManage,
  isConnected,
  hasSocialHistory,
  connectedLabel,
  profileImageUrl = null,
  resolutionIssue = null,
}: {
  activeBrandId: string | null;
  canManage: boolean;
  isConnected: boolean;
  hasSocialHistory: boolean;
  connectedLabel: string | null;
  profileImageUrl?: string | null;
  resolutionIssue?: "ambiguous" | "missing" | null;
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const searchParams = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startOAuth() {
    if (busy) {
      return;
    }

    if (!canManage) {
      setError("You do not have permission to manage social connections.");
      return;
    }

    if (!activeBrandId) {
      setError("Choose an active brand before connecting X.");
      return;
    }

    setBusy(true);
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
          provider: "x",
          businessBrandId: activeBrandId,
          returnPath: withSocialPreview(
            "/dashboard/social/x?connections=open",
            searchParams,
          ),
        }),
      });

      const result = await readJson(response);
      const authorizationUrl = result.authorization?.authorizationUrl;

      if (!response.ok || !result.ok || !authorizationUrl) {
        setError(result.message ?? "X authorization could not be started.");
        setBusy(false);
        return;
      }

      window.location.assign(authorizationUrl);
    } catch {
      setError("X authorization could not be started.");
      setBusy(false);
    }
  }

  if (resolutionIssue === "ambiguous") {
    return (
      <div className="rounded-[14px] border border-amber-200 bg-amber-50 px-5 py-6 text-sm text-amber-950">
        {fr ? "Plusieurs comptes X sont choisis. Ouvrez Gérer les connexions et confirmez un seul compte X pour cette marque." : "Multiple X selections need attention. Open Manage connections and confirm a single X account for this brand."}
      </div>
    );
  }

  if (isConnected || hasSocialHistory) {
    return (
      <div className="space-y-7 px-1 pb-16 pt-2">
        {!isConnected ? (
          <section className="flex flex-col gap-4 rounded-[14px] border border-slate-200 bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[17px] font-semibold text-slate-950">
                {fr ? "Aucun compte X branché" : "No X account connected"}
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {fr ? "Votre historique X reste enregistré. Reconnectez le même compte pour retrouver les statistiques de ce compte seulement." : "Your saved X history remains stored. Reconnect the same account to restore only that account's analytics."}
              </p>
            </div>
            <Link
              href={withSocialPreview(
                "/dashboard/social/x?connections=open",
                searchParams,
              )}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-[10px] bg-[#2c1929] px-6 text-sm font-semibold text-[#ddff35] transition hover:bg-[#3b2237]"
            >
              {fr ? "Reconnecter X" : "Reconnect X"}
            </Link>
          </section>
        ) : null}

        {isConnected ? (
          <p className="rounded-[14px] border border-slate-200 bg-white px-5 py-4 text-sm leading-6 text-slate-600">
            {fr ? "Ce compte X est branché à la marque. TAKATAK n’importe pas encore les statistiques X (API payante) : les chiffres ci-dessous restent vides." : "This X account is connected to the brand. TAKATAK does not import X statistics yet, so the figures below stay empty."}
          </p>
        ) : null}

        <XSubscribedDashboard
          accountName={connectedLabel ?? "X account"}
          profileImageUrl={profileImageUrl}
          isConnected={isConnected}
        />
      </div>
    );
  }

  const connectDisabled = busy || !canManage || !activeBrandId;

  return (
    <div className="space-y-7 px-1 pb-16 pt-2">
      <header>
        <h1 className="text-[30px] font-semibold leading-tight text-[#20242A]">
          X
        </h1>
      </header>

      <section className="flex flex-col gap-6 rounded-[18px] border border-[#a8b4ff] bg-[#ebeaff] px-7 py-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-[21px] font-semibold leading-7 text-[#292d34]">
              {fr ? "Branchez votre compte X" : "Connect your X account"}
            </h2>
            <p className="mt-2 max-w-xl text-[15px] leading-6 text-[#505761]">
              {fr ? "Connectez-vous avec X pour importer le compte de cette marque. X est un module payant et demande une place libre." : "Sign in with X to import this brand’s account. X is a paid add-on and needs an available slot."}
            </p>
            {error ? (
              <p className="mt-3 text-sm text-rose-700" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-3 sm:items-end">
            <button
              type="button"
              disabled={connectDisabled}
              onClick={() => {
                void startOAuth();
              }}
              className="inline-flex h-[50px] items-center justify-center rounded-[10px] bg-black px-7 text-[15px] font-semibold text-white transition hover:bg-[#181818] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? w("Opening X…") : w("Connect X")}
            </button>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[18px] border border-[#e1e4e7] bg-white">
        <div className="grid lg:grid-cols-3 lg:divide-x lg:divide-[#e1e4e7]">
          <EducationColumn
            title={w("Audience")}
            description={w("TAKATAK does not import X audience statistics yet.")}
            icon={MapPin}
            image="/social/summary/community-growth.webp"
            imageAlt="Audience growth preview"
          />
          <EducationColumn
            title={w("Posts")}
            description={w("TAKATAK does not import X post statistics yet.")}
            icon={Eye}
            image="/social/summary/post-reach-bg.webp"
            imageAlt="Post performance preview"
          />
          <EducationColumn
            title={w("Independent X login")}
            description={w("Connect an X account through OAuth 2.0. Facebook is not required.")}
            icon={RefreshCw}
            image="/social/summary/ad-campaigns.webp"
            imageAlt="Connected networks preview"
          />
        </div>
      </section>

      <section className="relative min-h-[245px] overflow-hidden rounded-[18px] border border-[#e1e4e7] bg-white px-8 py-9">
        <div className="relative z-10 max-w-2xl">
          <h2 className="text-[21px] font-medium leading-7 text-[#30343a]">
            {fr ? "Brancher les réseaux sociaux" : "Connect social networks"}
          </h2>
          <p className="mt-4 text-[15px] leading-6 text-[#68717a]">
            {fr ? "Branchez vos comptes une seule fois. TAKATAK affiche seulement les vraies données reçues de l’API officielle de chaque réseau." : "Connect your accounts once. TAKATAK shows only real data received from each network's official API."}
          </p>
          <Link
            href={withSocialPreview(
              "/dashboard/social/x?connections=open",
              searchParams,
            )}
            className="mt-5 inline-flex h-12 items-center justify-center rounded-[10px] border border-[#493546] bg-white px-5 text-[15px] font-medium text-[#342431] transition hover:bg-[#f8f8f8]"
          >
            {fr ? "Brancher les réseaux sociaux" : "Connect social networks"}
          </Link>
        </div>
      </section>
    </div>
  );
}
