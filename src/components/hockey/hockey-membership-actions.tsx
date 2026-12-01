"use client";

import { useWord } from "@/components/dashboard/use-word";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CreditCard, Loader2 } from "lucide-react";

export function HockeyMembershipActions({
  paid,
  checkoutLive,
}: {
  paid: boolean;
  checkoutLive: boolean;
}) {
  const w = useWord();
  const [busy, setBusy] = useState<"checkout" | "portal" | null>(null);
  const [error, setError] = useState("");

  async function open(kind: "checkout" | "portal") {
    setBusy(kind);
    setError("");

    try {
      const response = await fetch(
        kind === "checkout"
          ? "/api/billing/hockey/checkout"
          : "/api/billing/hockey/portal",
        {
          method: "POST",
          headers:
            kind === "checkout"
              ? { "content-type": "application/json" }
              : undefined,
          body:
            kind === "checkout"
              ? JSON.stringify({ planCode: "hockey_member_weekly_10" })
              : undefined,
          credentials: "same-origin",
        },
      );

      const body = (await response.json()) as {
        ok?: boolean;
        url?: string;
        message?: string;
      };

      if (!response.ok || !body.url) {
        throw new Error(body.message || "Membership billing is unavailable.");
      }

      window.location.assign(body.url);
    } catch (value) {
      setError(
        value instanceof Error
          ? value.message
          : "Membership billing is unavailable.",
      );
      setBusy(null);
    }
  }

  if (paid) {
    return (
      <div>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void open("portal")}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60"
        >
          {busy === "portal" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <CreditCard className="h-4 w-4" aria-hidden="true" />
          )}
          {w("Manage membership")}
        </button>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      </div>
    );
  }

  if (!checkoutLive) {
    return (
      <div>
        <Link
          href="/dashboard/support?demande=hockey-membership"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          {w("S’inscrire par l’équipe · Join through the team")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <p className="mt-2 max-w-lg text-xs leading-5 text-slate-500">
          {w("Le paiement en ligne s’ouvre dès que le prix Stripe hebdomadaire et son webhook sont vérifiés ; d’ici là, l’équipe confirme votre inscription et vous envoie le lien de paiement · Online checkout opens once the weekly Stripe price and its webhook are verified; until then the team confirms your membership and sends the payment link.")}
        </p>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => void open("checkout")}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-wait disabled:opacity-60"
      >
        {busy === "checkout" ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        )}
        {w("Start at $10/week")}
      </button>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
