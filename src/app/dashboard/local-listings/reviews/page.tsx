import Link from "next/link";
import { ReviewCard } from "@/components/local-listings/review-card";
import { QmapsReplyForm } from "@/components/local-listings/qmaps-reply-form";
import { LocalListingsEmptyState } from "@/components/local-listings/local-listings-empty-state";
import { LocalListingsHeader } from "@/components/local-listings/local-listings-header";
import { LocalSourceBanner } from "@/components/local-listings/source-banner";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getListingReviewsData } from "@/lib/local-listings/local-listings-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const say = await accountSay();
  const data = await getListingReviewsData();
  return (
    <div className="space-y-5">
      <LocalListingsHeader
        title={say("Avis · Reviews")}
        subtitle={say("Une réponse n’est publiée sur QMAPS que si cette intégration est configurée et que QMAPS l’accepte. Les réponses Google restent dans les avis de Croissance. · A reply is posted on QMAPS only when that integration is configured and QMAPS accepts it. Google replies stay on Growth reviews.")}
        badges={[{ label: say("Réponse QMAPS · QMAPS reply") }, { label: say("Envoyée seulement après acceptation · Sent only after acceptance") }]}
      />
      <Link
        href="/dashboard/growth/reviews"
        className="inline-flex min-h-11 items-center rounded-xl bg-[#1565D8] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        {say("Ouvrir le dashboard Review : boîte de réception et réponses IA → · Open the Review dashboard: inbox and AI replies →")}
      </Link>
      <LocalSourceBanner source={data.source} label={data.sourceLabel} />
      <Card>
        <CardHeader
          title={say("Répondre à un avis QMAPS · Reply to a QMAPS review")}
          subtitle={say("La réponse n'est publiée que si QMAPS l'accepte. Sinon elle reste un brouillon dans cet espace. · The reply is published only if QMAPS accepts it. Otherwise it stays a draft in this workspace.")}
        />
        <CardBody>
          <QmapsReplyForm />
        </CardBody>
      </Card>
      {data.reviews.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
        </div>
      ) : (
        <LocalListingsEmptyState title={say("Aucun avis pour l’instant · No reviews yet")} description={say("Les avis suivis s’affichent ici. · Tracked reviews appear here.")} />
      )}
    </div>
  );
}
