import { AccountText } from "@/components/dashboard/account-text";
import { AccountWord } from "@/components/dashboard/account-word";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { LISTING_PROVIDER_LABELS, LISTING_STATUS_LABELS, NAP_STATUS_LABELS, localToneForStatus } from "@/lib/local-listings/status";
import { CATEGORY_LABELS, FIELD_LABELS, FRESHNESS_LABELS, freshness, freshnessTone } from "@/lib/local-listings/quality";
import type { LocalListingSummary } from "@/lib/local-listings/types";

export function LocalListingCard({ listing }: { listing: LocalListingSummary }) {
  return (
    <Card>
      <CardBody className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{listing.name}</h3>
            <p className="text-[11px] text-slate-400">
              {listing.brandName ?? <AccountText text="Marque non attribuée · Unassigned brand" />}{listing.categoryKey ? <> · <AccountText text={CATEGORY_LABELS[listing.categoryKey]} /></> : null}
            </p>
          </div>
          <Badge tone={localToneForStatus(listing.status)}><AccountWord text={LISTING_STATUS_LABELS[listing.status] ?? listing.status} /></Badge>
        </div>
        <p className="text-xs text-slate-500">
          {listing.platformName} · <Badge tone="muted"><AccountWord text={LISTING_PROVIDER_LABELS[listing.provider] ?? listing.provider} /></Badge>
        </p>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <span>NAP:</span>
          <Badge tone={localToneForStatus(listing.napStatus)}><AccountWord text={NAP_STATUS_LABELS[listing.napStatus] ?? listing.napStatus} /></Badge>
          <span>{[listing.city, listing.region, listing.country].filter(Boolean).join(", ")}</span>
          <Badge tone={freshnessTone(freshness(listing.lastCheckedAt))}><AccountText text={FRESHNESS_LABELS[freshness(listing.lastCheckedAt)]} /></Badge>
          {listing.lastCheckedAt ? <span><AccountText text={`Vérifiée le ${listing.lastCheckedAt} · Checked ${listing.lastCheckedAt}`} /></span> : null}
          {listing.qmapsLinkState === "confirmed_on_qmaps" ? <Badge tone="success"><AccountText text="Confirmé sur QMAPS · Confirmed on QMAPS" /></Badge> : null}
          {listing.qmapsLinkState === "saved_in_takatak" ? <Badge tone="warning"><AccountText text="Enregistré dans TAKATAK seulement · Saved in TAKATAK only" /></Badge> : null}
        </div>
        <div className="space-y-1 text-[11px] text-slate-500">
          <p><AccountText text={`Fiche complète à ${listing.completeness} % · Listing ${listing.completeness}% complete`} /></p>
          <progress className="h-1.5 w-full" max={100} value={listing.completeness} />
          {listing.missingFields.length ? (
            <p className="text-slate-400">
              <AccountText text="À ajouter : · To add:" />{" "}
              {listing.missingFields.map((field, index) => (
                <span key={field}>{index ? ", " : ""}<AccountText text={FIELD_LABELS[field]} /></span>
              ))}
            </p>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}
