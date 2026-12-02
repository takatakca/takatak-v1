import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-500">404</p>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">Cette page n’existe pas</h1>
        <p lang="en" className="mt-1 text-sm text-slate-500">This page does not exist</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          L’adresse demandée est introuvable. <span lang="en">The address you requested was not found.</span>
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/dashboard" className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500">
            Tableau de bord · Dashboard
          </Link>
          <Link href="/" className="rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
            Accueil · Home
          </Link>
        </div>
      </div>
    </main>
  );
}
