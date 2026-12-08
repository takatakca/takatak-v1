import { AccessDenied } from "@/components/security/access-denied";
import { PrivacyRequestActions } from "@/components/privacy/privacy-request-actions";
import { getPrisma } from "@/lib/db/prisma";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { getServerAccessContext } from "@/lib/security/access-context";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function R2FPrivacyRequestsPage() {
  const say = await accountSay();
  const { access } = await getServerAccessContext();
  if (access.mode !== "client_scoped" ||
      !hasEffectivePermission(access, "view_dashboard") ||
      !hasEffectivePermission(access, "manage_integrations")) {
    return <AccessDenied
      title={say("Accès refusé · Access denied")}
      message={say("La gestion des demandes de confidentialité exige un accès autorisé à cet espace. · Privacy request management requires authorized workspace access.")}
    />;
  }
  const prisma = getPrisma();
  if (!prisma) return <p className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm">{say("Le service PostgreSQL est indisponible. · PostgreSQL is unavailable.")}</p>;

  const requests = await prisma.r2FPrivacyRequest.findMany({
    where: { clientId: access.activeClientId, action: { in: ["access", "rectification", "deletion"] } },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { events: { orderBy: { createdAt: "asc" } } },
  });

  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">R2F · Loi 25</p>
        <h1 className="text-2xl font-bold text-slate-950">{say("Demandes de confidentialité · Privacy requests")}</h1>
        <p className="max-w-3xl text-sm leading-6 text-slate-600">
          {say("Les demandes sont isolées dans cet espace. Un export d'accès doit être remis intégralement; une rectification ou suppression doit être exécutée et vérifiée avant fermeture. · Requests are scoped to this workspace. Access data must be fully delivered; corrections and deletions must actually be completed before closure.")}
        </p>
      </header>

      {requests.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{say("Aucune demande d'accès, de rectification ou de suppression. · No access, correction or deletion requests.")}</div>
      ) : (
        <section className="space-y-4">
          {requests.map((request) => (
            <article key={request.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{say(request.action === "access" ? "Accès / Access" : request.action === "deletion" ? "Suppression / Deletion" : "Rectification / Correction")}</p>
                  <h2 className="mt-1 text-lg font-bold text-slate-950">{request.reference}</h2>
                  <p className="mt-1 text-sm text-slate-600">{request.email}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{request.status}</span>
              </div>
              {request.details && <p className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{request.details}</p>}
              <p className="mt-3 text-xs text-slate-500">{say("Vérifiée / Verified")}: {request.verifiedAt.toISOString()} · {say("Reçue / Received")}: {request.createdAt.toISOString()}</p>
              <div className="mt-4 border-t border-slate-100 pt-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{say("Historique · History")}</h3>
                <ol className="mt-2 space-y-2">
                  {request.events.map((event) => (
                    <li key={event.id} className="text-xs text-slate-600">
                      <strong>{event.eventType}</strong> · {event.createdAt.toISOString()}
                    </li>
                  ))}
                </ol>
              </div>
              <PrivacyRequestActions requestId={request.id} currentStatus={request.status} action={request.action} />
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
