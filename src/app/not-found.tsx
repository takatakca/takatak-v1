import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#060D1F] px-4 py-16">
      <div className="w-full max-w-xl rounded-3xl border border-cyan-400/25 bg-white/[0.04] p-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur sm:p-12">
        <p className="text-sm font-bold uppercase tracking-[0.35em] text-cyan-300">
          404
        </p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Cette page n’existe pas
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-slate-300">
          L’adresse demandée est introuvable. Revenez à l’accueil ou ouvrez
          votre tableau de bord pour continuer.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="rounded-full bg-cyan-400 px-6 py-3 text-sm font-bold text-[#060D1F] transition hover:bg-cyan-300"
          >
            Retour à l’accueil
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white transition hover:border-cyan-300 hover:text-cyan-200"
          >
            Tableau de bord
          </Link>
        </div>
      </div>
    </main>
  );
}
