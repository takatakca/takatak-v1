import { AccountText } from "@/components/dashboard/account-text";
import { AccountWord } from "@/components/dashboard/account-word";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { CITATION_STATUS_LABELS, LISTING_SOURCE_LABELS, NAP_STATUS_LABELS, localToneForStatus } from "@/lib/local-listings/status";
import { FRESHNESS_LABELS, LINK_LABELS, freshness, freshnessTone, linkState } from "@/lib/local-listings/quality";
import type { ListingCitationSummary } from "@/lib/local-listings/types";

export function CitationCard({ citation }: { citation: ListingCitationSummary }) {
  const link = linkState(citation.url);
  const age = freshness(citation.lastCheckedAt);
  return (
    <Card>
      <CardBody className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{citation.directoryName}</h3>
            <p className="text-[11px] text-slate-400">{citation.listingName ?? <AccountText text="Non liée · Unlinked" />}</p>
          </div>
          <Badge tone={localToneForStatus(citation.status)}><AccountWord text={CITATION_STATUS_LABELS[citation.status] ?? citation.status} /></Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <span>NAP:</span>
          <Badge tone={localToneForStatus(citation.napStatus)}><AccountWord text={NAP_STATUS_LABELS[citation.napStatus] ?? citation.napStatus} /></Badge>
          <Badge tone="muted"><AccountWord text={LISTING_SOURCE_LABELS[citation.source] ?? citation.source} /></Badge>
          {citation.url && link !== "invalid" ? <span className="break-all">{citation.url}</span> : null}
          {link !== "ok" ? <Badge tone={link === "missing" ? "muted" : "warning"}><AccountText text={LINK_LABELS[link]} /></Badge> : null}
          <Badge tone={freshnessTone(age)}><AccountText text={FRESHNESS_LABELS[age]} /></Badge>
          {citation.lastCheckedAt ? <span><AccountText text={`Vérifiée le ${citation.lastCheckedAt} · Checked ${citation.lastCheckedAt}`} /></span> : null}
        </div>
      </CardBody>
    </Card>
  );
}
