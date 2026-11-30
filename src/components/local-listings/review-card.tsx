import { AccountText } from "@/components/dashboard/account-text";
import { AccountWord } from "@/components/dashboard/account-word";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { LISTING_PROVIDER_LABELS, REPLY_STATUS_LABELS, REVIEW_STATUS_LABELS, SENTIMENT_LABELS, localToneForStatus } from "@/lib/local-listings/status";
import type { ListingReviewSummary } from "@/lib/local-listings/types";

export function ReviewCard({ review }: { review: ListingReviewSummary }) {
  return (
    <Card>
      <CardBody className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{review.title ?? <AccountText text="Avis sans titre · Untitled review" />}</h3>
            <p className="text-[11px] text-slate-400">
              {review.reviewerName ?? <AccountText text="Anonyme · Anonymous" />} · {review.listingName ?? <AccountText text="Non liée · Unlinked" />}{review.reviewedAt ? ` · ${review.reviewedAt}` : ""}
            </p>
          </div>
          <Badge tone={localToneForStatus(review.status)}><AccountWord text={REVIEW_STATUS_LABELS[review.status] ?? review.status} /></Badge>
        </div>
        {typeof review.rating === "number" ? (
          <p className="flex items-center gap-1 text-xs text-slate-600">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className={`h-3.5 w-3.5 ${i < (review.rating ?? 0) ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
            ))}
            <span className="ml-1 text-[11px] text-slate-400">{review.rating}/5</span>
          </p>
        ) : null}
        {review.bodyPreview ? <p className="text-xs leading-relaxed text-slate-600">{review.bodyPreview}</p> : null}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <Badge tone={localToneForStatus(review.sentiment)}><AccountWord text={SENTIMENT_LABELS[review.sentiment] ?? review.sentiment} /></Badge>
          <Badge tone={localToneForStatus(review.replyStatus)}><AccountWord text={REPLY_STATUS_LABELS[review.replyStatus] ?? review.replyStatus} /></Badge>
          <Badge tone="muted"><AccountWord text={LISTING_PROVIDER_LABELS[review.provider] ?? review.provider} /></Badge>
          {review.qmapsReplyState === "sent_to_qmaps" ? <Badge tone="success"><AccountText text="Envoyée à QMAPS · Sent to QMAPS" /></Badge> : null}
          {review.qmapsReplyState === "not_sent" ? <span><AccountText text="Brouillon conservé. QMAPS n’a pas reçu la réponse. · Draft kept. QMAPS did not receive the reply." /></span> : null}
          {review.replyStatus === "draft_reply" && !review.qmapsReplyState ? <span><AccountText text="Brouillon de réponse, pas encore envoyé. · Draft reply, not sent yet." /></span> : null}
        </div>
      </CardBody>
    </Card>
  );
}
