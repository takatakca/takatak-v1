"use client";
import { useWord } from "@/components/dashboard/use-word";
import { useActionState } from "react";
import { RefreshCw, Download } from "lucide-react";
import { syncQmapsReviewsAction } from "@/app/dashboard/growth/reviews/qmaps-actions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
type Connection = {
  id: string;
  name: string;
  city: string | null;
  businessId: string;
  linkConfirmed: boolean;
  hasOlder: boolean;
  lastPulledAt: string | null;
};
function ConnectionRow({
  connection,
  canManage,
}: {
  connection: Connection;
  canManage: boolean;
}) {
  const w = useWord();
  const [state, action, pending] = useActionState(syncQmapsReviewsAction, {
    ok: null,
  });
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {connection.name}
            {connection.city ? ` · ${connection.city}` : ""}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {w("Dernière lecture API : · Last API read:")}{" "}
            {connection.lastPulledAt
              ? new Date(connection.lastPulledAt).toLocaleString("fr-CA", {
                  timeZone: "America/Toronto",
                })
              : w("aucune lecture confirmée · no confirmed read")}
          </p>
        </div>
        <Badge>
          {connection.linkConfirmed
            ? w("Lien entreprise confirmé · Business link confirmed")
            : w("Lien enregistré dans TAKATAK · Link saved in TAKATAK")}
        </Badge>
      </div>
      <form
        action={action}
        aria-busy={pending}
        className="mt-4 flex flex-wrap items-center gap-3"
      >
        <input type="hidden" name="listingId" value={connection.id} />
        <button
          name="mode"
          value="latest"
          disabled={!canManage || pending}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1565D8] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <RefreshCw aria-hidden className="h-4 w-4" />
          {pending ? w("Lecture… · Reading…") : w("Actualiser les avis · Refresh reviews")}
        </button>
        <button
          name="mode"
          value="older"
          disabled={
            !canManage ||
            pending ||
            !(state.ok === true && "fetched" in state
              ? state.hasMore
              : connection.hasOlder)
          }
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
        >
          <Download aria-hidden className="h-4 w-4" />
          {w("Charger les avis plus anciens · Load older reviews")}
        </button>
        <button
          name="mode"
          value="visibility"
          disabled={!canManage || pending}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
        >
          {w("Vérifier les avis retirés · Check removed reviews")}
        </button>
      </form>
      {state.ok === true && "checked" in state && (
        <p role="status" className="mt-3 text-xs leading-6 text-slate-600">
          {w(`${state.checked} identifiants vérifiés auprès de QMAPS ; ${state.archived} avis retirés archivés dans TAKATAK. · ${state.checked} IDs checked with QMAPS; ${state.archived} removed reviews archived in TAKATAK.`)}{" "}
          {state.hasMore
            ? w("Relancez pour contrôler la prochaine tranche. · Run again to check the next batch.")
            : w("Fin de cette série de vérification. · This check run is complete.")}
        </p>
      )}
      {state.ok === true && "fetched" in state && (
        <p role="status" className="mt-3 text-xs leading-6 text-slate-600">
          {w(`${state.fetched} avis lus ; ${state.created} ajoutés ; ${state.updated} actualisés ; ${state.skipped} versions anciennes ignorées. · ${state.fetched} reviews read; ${state.created} added; ${state.updated} updated; ${state.skipped} older versions skipped.`)}{" "}
          {state.hasMore
            ? w("Une autre page est disponible. · Another page is available.")
            : w("Fin des pages disponibles. · No more pages are available.")}{" "}
          {w("Les autres avis déjà suivis restent conservés. · Other reviews already tracked are kept.")}
        </p>
      )}
      {state.ok === false && (
        <p role="alert" className="mt-3 text-xs leading-6 text-rose-700">
          {state.error}
        </p>
      )}
    </div>
  );
}
export function QmapsReviewConnection({
  connections,
  canManage,
}: {
  connections: Connection[];
  canManage: boolean;
}) {
  const w = useWord();
  return (
    <Card>
      <CardHeader
        title={w("QMAPS · synchronisation API")}
        subtitle={w("Lire les avis de chaque entreprise liée, puis répondre depuis la boîte d'avis TAKATAK. · Read the reviews of each linked business, then reply from the TAKATAK review inbox.")}
      />
      <CardBody className="space-y-4">
        <p className="text-xs leading-6 text-slate-500">
          {w("Une lecture récupère jusqu’à 25 avis visibles de l’entreprise autorisée. La vérification des retraits contrôle jusqu’à 100 avis déjà suivis par appel; une absence dans une page ne suffit jamais à retirer un avis. L’accès aux avis et la publication sont contrôlés sur les deux plateformes. · One read fetches up to 25 visible reviews of the authorized business. The removal check verifies up to 100 tracked reviews per call; a review missing from one page is never enough to remove it. Review access and publishing are checked on both platforms.")}
        </p>
        {connections.map((connection) => (
          <ConnectionRow
            key={connection.id}
            connection={connection}
            canManage={canManage}
          />
        ))}
        {!connections.length && (
          <p className="text-sm text-slate-600">
            {w("Aucune entreprise QMAPS liée à cet espace. Un administrateur peut créer le lien dans Admin → QMAPS. · No QMAPS business is linked to this workspace. An administrator can create the link in Admin → QMAPS.")}
          </p>
        )}
        {!canManage && (
          <p className="text-xs text-slate-500">
            {w("Le rôle de gestion de réputation est requis pour lancer une synchronisation. · The reputation management role is required to start a sync.")}
          </p>
        )}
      </CardBody>
    </Card>
  );
}
