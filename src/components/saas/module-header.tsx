import type { ReactNode } from "react";
import { clientBadges } from "@/lib/dashboard/client-labels";
import { statusLabel, StatusBadge } from "./status-badge";

export function ModuleHeader({
  title,
  description,
  statuses = [],
  actions,
}: {
  title: ReactNode;
  description: ReactNode;
  statuses?: string[];
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {statuses.filter((s) => clientBadges([statusLabel(s)]).length > 0).map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
