import { UserRoundX } from "lucide-react";

/** Authenticated but no client access assigned — safe, honest, no data. */
export function MembershipRequired({ email }: { email: string | null }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <UserRoundX className="mx-auto h-8 w-8 text-slate-300" />
        <h1 className="mt-3 text-xl font-semibold text-slate-900">Aucun accès client attribué</h1>
        <p lang="en" className="mt-1 text-sm text-slate-500">No client access assigned</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {email ? <>Vous êtes connecté avec <strong>{email}</strong>. </> : null}
          Votre compte est authentifié, mais un administrateur TAKATAK ne l’a encore attribué à aucun
          client. Aucune donnée n’est affichée tant que l’accès n’est pas accordé.
        </p>
        <p lang="en" className="mt-2 text-xs leading-relaxed text-slate-400">
          Your account is signed in, but a TAKATAK administrator has not assigned it to any client yet.
          No data is shown until access is granted.
        </p>
        <form action="/auth/signout" method="post" className="mt-5">
          <button type="submit" className="rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
            Se déconnecter · Sign out
          </button>
        </form>
      </div>
    </main>
  );
}
