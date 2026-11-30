import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { clientBadges } from "@/lib/dashboard/client-labels";
import { growthFr } from "@/lib/growth/growth-fr";

/** With `fr` (the account's language), "FR · EN" pairs and data texts show in that language only. */
const say = (text: string, fr: boolean | undefined) => (fr === undefined ? text : growthFr(text, fr));

export function GrowthHeader({
  eyebrow = "Croissance TAKATAK · Growth Suite",
  title,
  description,
  badges = [],
  actions,
  fr,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  fr?: boolean;
  badges?: Array<{ label: string; tone?: "neutral" | "accent" | "warning" | "muted" | "success" | "danger" }>;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">{say(eyebrow, fr)}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-950">{say(title, fr)}</h1>
          {clientBadges(badges).map((b) => (
            <Badge key={b.label} tone={b.tone ?? "neutral"}>
              {b.label}
            </Badge>
          ))}
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600">{say(description, fr)}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function GrowthKpi({ label, value, hint, fr }: { label: string; value: string; hint?: string; fr?: boolean }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{say(label, fr)}</p>
      <p className="mt-1.5 text-xl font-bold text-slate-950">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-slate-400">{say(hint, fr)}</p> : null}
    </div>
  );
}

export function HonestyNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
      {children}
    </div>
  );
}
