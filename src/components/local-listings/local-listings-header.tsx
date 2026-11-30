import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { localToneForStatus } from "@/lib/local-listings/status";
import { clientBadges } from "@/lib/dashboard/client-labels";

export function LocalListingsHeader({
  title,
  subtitle,
  badges = [],
  actions,
}: {
  title: ReactNode;
  subtitle: ReactNode;
  badges?: { label: string; status?: string }[];
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {clientBadges(badges).map((b) => (
            <Badge key={b.label} tone={b.status ? localToneForStatus(b.status) : "warning"}>{b.label}</Badge>
          ))}
        </div>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
