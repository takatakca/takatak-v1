"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  MapPin,
  Phone,
  Star,
  X,
} from "lucide-react";

import { useLanguage } from "@/lib/website/use-language";
import type { UiLanguage } from "@/lib/website/i18n";
import {
  formatAuditRating,
  scoreLiveAudit,
  type LiveAuditPlace,
  type LiveAuditResult,
} from "@/lib/reputation/review-audit-live";

type Suggestion = {
  name: string; address: string | null; category: string | null;
  rating: number | null; reviewCount: number | null; photoUrl: string | null;
};

type Alternative = {
  name: string;
  address: string | null;
  rating: number | null;
  reviewCount: number | null;
};

type State =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "done";
      place: LiveAuditPlace;
      audit: LiveAuditResult;
      language: UiLanguage;
      alternatives: Alternative[];
    }
  | { status: "error"; reason: "limit" | "company" | "network" | "unavailable" };

function Stars({ rating }: { rating: number }) {
  const { tx, uiLang } = useLanguage();
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${formatAuditRating(rating, uiLang)} ${tx({ fr: "sur 5", en: "out of 5", es: "de 5" })}`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden
          size={18}
          className={
            star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "fill-white/10 text-white/25"
          }
        />
      ))}
    </span>
  );
}

const cardClass =
  "min-w-[84%] shrink-0 snap-start rounded-3xl border border-white/12 bg-white/[0.06] p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,.8)] backdrop-blur sm:min-w-[400px]";

/**
 * Audit instantané : nom de compagnie → résultats live à l'écran.
 * Pas de formulaire courriel avant les résultats, pas d'attente.
 */
export function ReviewAuditInstant() {
  const { tx, uiLang } = useLanguage();
  const [state, setState] = useState<State>({ status: "idle" });
  const [company, setCompany] = useState("");
  const [city, setCity] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const preset = params.get("entreprise") ?? params.get("company");
    const presetCity = params.get("ville") ?? params.get("city");
    if (presetCity) setCity(presetCity);
    if (preset) {
      setCompany(preset);
      void runAudit(preset, presetCity ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const q = company.trim();
    if (q.length < 2 || state.status === "loading") { setSuggestions([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/public/review-audit?q=${encodeURIComponent(q)}&language=${uiLang}`,
          { signal: controller.signal },
        );
        const data = (await res.json().catch(() => null)) as { suggestions?: Suggestion[] } | null;
        if (!controller.signal.aborted) {
          setSuggestions(data?.suggestions ?? []);
          setShowSuggestions(true);
        }
      } catch { /* keep typing */ } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company, uiLang]);

  async function runAudit(name: string, town: string) {
    setState({ status: "loading" });
    try {
      const response = await fetch("/api/public/review-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: name, city: town, language: uiLang }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        place?: LiveAuditPlace;
        audit?: LiveAuditResult;
        alternatives?: Alternative[];
      } | null;
      if (response.ok && data?.ok && data.place && data.audit) {
        setState({
          status: "done",
          place: data.place,
          audit: data.audit,
          language: uiLang,
          alternatives: data.alternatives ?? [],
        });
        requestAnimationFrame(() =>
          resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
        );
        return;
      }
      setState({
        status: "error",
        reason: response.status === 429 ? "limit" : response.status === 400 ? "company" : "unavailable",
      });
    } catch {
      setState({ status: "error", reason: "network" });
    }
  }

  // Translate existing results when the visitor switches language. Never repeat a lookup.
  const audit =
    state.status === "done"
      ? state.language === uiLang
        ? state.audit
        : scoreLiveAudit(state.place, uiLang)
      : null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (company.trim().length >= 2) void runAudit(company.trim(), city.trim());
  }

  const guarantees = [
    tx({ fr: "Sans risque. Aucun paiement d’avance.", en: "Risk-free. No upfront payment.", es: "Sin riesgo. Sin pago por adelantado." }),
    tx({ fr: "Payez seulement quand les avis sont retirés.", en: "Pay only when reviews come down.", es: "Pague solo cuando se retiren las reseñas." }),
    tx({ fr: "10+ nouveaux avis 5 étoiles chaque mois.", en: "10+ new 5-star reviews every month.", es: "10+ reseñas nuevas de 5 estrellas cada mes." }),
    tx({ fr: "Protégé 24/7, en continu.", en: "Protected 24/7 going forward.", es: "Protección 24/7 en adelante." }),
  ];

  return (
    <div className="mx-auto mt-8 w-full max-w-2xl">
      <h2 className="text-center text-[28px] font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
        {tx({
          fr: "Voyez quels avis se qualifient en 30 secondes.",
          en: "See which reviews qualify in 30 seconds.",
          es: "Vea qué reseñas califican en 30 segundos.",
        })}
      </h2>

      <p className="mt-8 text-lg font-extrabold uppercase tracking-[.18em] text-transparent sm:text-xl">
        <span className="bg-gradient-to-r from-amber-500 via-amber-300 to-yellow-200 bg-clip-text">
          {tx({ fr: "Nos 4 garanties", en: "Our 4 guarantees", es: "Nuestras 4 garantías" })}
        </span>
        <Star aria-hidden size={18} className="mb-3 ml-1 inline fill-amber-400 text-amber-400" />
      </p>
      <ul className="mt-4 grid gap-3.5">
        {guarantees.map((g) => (
          <li key={g} className="flex items-start gap-3 text-[17px] font-semibold leading-snug text-white sm:text-xl">
            <CheckCircle2 aria-hidden size={26} className="mt-0.5 shrink-0 text-emerald-400" />
            {g}
          </li>
        ))}
      </ul>

      <form onSubmit={onSubmit} className="mt-8">
        <label htmlFor="review-business" className="flex items-center gap-2 text-lg font-bold text-white sm:text-xl">
          <span aria-hidden className="text-emerald-400">↓</span>
          {tx({ fr: "Entrez le nom de votre entreprise :", en: "Enter your business name:", es: "Ingrese el nombre de su empresa:" })}
        </label>
        <div className="relative mt-3">
          <input
            id="review-business"
            value={company}
            onChange={(e) => { setCompany(e.target.value); setShowSuggestions(true); }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            required minLength={2} maxLength={160} autoComplete="off"
            placeholder={tx({ fr: "Nom de votre entreprise", en: "Your business name", es: "Nombre de su empresa" })}
            className="min-h-16 w-full rounded-2xl border-2 border-emerald-400/50 bg-[#0A1730] px-5 pr-12 text-lg font-medium text-white shadow-[0_0_0_4px_rgba(52,211,153,.12)] outline-none placeholder:text-[#8FA3BC] focus:border-emerald-400"
          />
          {company ? (
            <button type="button" aria-label="Effacer"
              onClick={() => { setCompany(""); setSuggestions([]); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-white/70 hover:text-white">
              <X aria-hidden size={20} />
            </button>
          ) : null}

          {showSuggestions && company.trim().length >= 2 ? (
            <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-white/15 bg-[#0A1730] shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]">
              {searching && suggestions.length === 0 ? (
                <p className="px-5 py-4 text-sm text-[#B8C4D3]">{tx({ fr: "Recherche…", en: "Searching…", es: "Buscando…" })}</p>
              ) : suggestions.length === 0 ? (
                <p className="px-5 py-4 text-sm text-[#B8C4D3]">
                  {tx({ fr: "Aucune fiche trouvée — ajoutez votre ville après le nom.", en: "No listing found — try adding your city after the name.", es: "Sin resultados — agregue su ciudad después del nombre." })}
                </p>
              ) : suggestions.map((sug) => (
                <button key={`${sug.name}-${sug.address ?? ""}`} type="button"
                  onClick={() => { setCompany(sug.name); setShowSuggestions(false); void runAudit(sug.name, sug.address ?? ""); }}
                  className="flex w-full items-center gap-4 border-b border-white/10 px-4 py-3.5 text-left transition last:border-0 hover:bg-white/[0.06]">
                  {sug.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={sug.photoUrl} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" loading="lazy" />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-xl font-extrabold text-emerald-300">
                      {sug.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-[17px] font-bold text-white">{sug.name}</span>
                    {sug.category ? <span className="block truncate text-sm font-medium capitalize text-emerald-400">{sug.category}</span> : null}
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-[#B8C4D3]">
                      {sug.rating !== null ? (
                        <><Star aria-hidden size={15} className="fill-amber-400 text-amber-400" />
                        <strong className="text-amber-400">{formatAuditRating(sug.rating, uiLang)}</strong></>
                      ) : null}
                      {sug.reviewCount !== null ? <span>· {sug.reviewCount.toLocaleString(uiLang)} {tx({ fr: "avis", en: "reviews", es: "reseñas" })}</span> : null}
                      {sug.address ? <span className="truncate">· {sug.address}</span> : null}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-[#B8C4D3]">
          <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#8FA3BC] text-[11px]">i</span>
          {tx({
            fr: "Vous ne trouvez pas votre entreprise? Ajoutez votre ville après le nom.",
            en: "Can't find your business? Try adding your city and state after the name.",
            es: "¿No encuentra su empresa? Agregue su ciudad después del nombre.",
          })}
        </p>

        <button type="submit" disabled={state.status === "loading"}
          className="mt-5 flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-6 text-center text-lg font-extrabold text-[#04150C] shadow-[0_18px_44px_-18px_rgba(52,211,153,.8)] transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-70 sm:text-xl">
          {state.status === "loading"
            ? tx({ fr: "Vérification en direct…", en: "Checking live…", es: "Verificando…" })
            : <>{tx({ fr: "Vérifier quels avis se qualifient", en: "Check which reviews qualify", es: "Verificar qué reseñas califican" })} <ArrowRight aria-hidden size={22} /></>}
        </button>
        <p className="mt-3 text-center text-xs font-medium text-[#8FA3BC]">
          {tx({ fr: "Résultats immédiats — aucun courriel, aucun compte, aucun paiement.", en: "Instant results — no email, no account, no payment.", es: "Resultados al instante — sin correo, cuenta ni pago." })}
        </p>
      </form>

      <div aria-live="polite">
        {state.status === "loading" ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-3" role="status">
            {[
              tx({ fr: "Votre fiche", en: "Your listing", es: "Su ficha" }),
              tx({
                fr: "Votre note et vos avis",
                en: "Your rating and reviews",
                es: "Su calificación y reseñas",
              }),
              tx({ fr: "Problèmes et actions", en: "Issues and actions", es: "Problemas y acciones" }),
            ].map((label) => (
              <div
                key={label}
                className="animate-pulse rounded-3xl border border-white/10 bg-white/[0.05] p-6"
              >
                <p className="text-xs font-bold uppercase tracking-[.22em] text-[#29C3FF]">{label}</p>
                <div className="mt-4 h-8 w-2/3 rounded-lg bg-white/10" />
                <div className="mt-3 h-4 w-full rounded bg-white/10" />
                <div className="mt-2 h-4 w-4/5 rounded bg-white/10" />
              </div>
            ))}
          </div>
        ) : null}

        {state.status === "error" ? (
          <p
            role="alert"
            className="mt-6 rounded-2xl border border-red-300/30 bg-red-500/10 px-5 py-4 text-sm font-medium text-red-100"
          >
            {state.reason === "limit"
              ? tx({
                  fr: "Trop de recherches en peu de temps. Réessayez dans une minute.",
                  en: "Too many searches. Try again in a minute.",
                  es: "Demasiadas búsquedas. Vuelva a intentarlo en un minuto.",
                })
              : state.reason === "company"
                ? tx({
                    fr: "Mettez le nom de votre compagnie pour voir vos résultats tout de suite.",
                    en: "Enter your business name to see your results.",
                    es: "Escriba el nombre de su empresa para ver los resultados.",
                  })
                : state.reason === "network"
                  ? tx({
                      fr: "La recherche en direct n'a pas répondu. Vérifiez votre connexion et réessayez.",
                      en: "Check your connection and try again.",
                      es: "Revise su conexión y vuelva a intentarlo.",
                    })
                  : tx({
                      fr: "La recherche en direct n'a pas répondu. Réessayez dans quelques secondes.",
                      en: "Search is unavailable. Try again in a few seconds.",
                      es: "La búsqueda no está disponible. Vuelva a intentarlo en unos segundos.",
                    })}
          </p>
        ) : null}

        {state.status === "done" && audit ? (
          <div ref={resultsRef} className="mt-8 scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[.3em] text-[#29C3FF]">
                  {tx({ fr: "Résultats en direct", en: "Live results", es: "Resultados en directo" })}
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {state.place.name}
                </h2>
                {state.place.address ? (
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-[#B8C4D3]">
                    <MapPin aria-hidden size={15} className="text-[#29C3FF]" />
                    {state.place.address}
                    {state.place.category ? ` · ${state.place.category}` : ""}
                  </p>
                ) : null}
              </div>
              {state.place.rating !== null ? (
                <div className="text-right">
                  <p className="flex items-center gap-2 text-3xl font-extrabold text-white">
                    {formatAuditRating(state.place.rating, uiLang)}
                    <Stars rating={state.place.rating} />
                  </p>
                  <p className="mt-1 text-sm text-[#B8C4D3]">
                    {state.place.reviewCount !== null
                      ? `${state.place.reviewCount.toLocaleString(uiLang)} ${tx({ fr: "avis Google", en: state.place.reviewCount === 1 ? "Google review" : "Google reviews", es: state.place.reviewCount === 1 ? "reseña de Google" : "reseñas de Google" })}`
                      : tx({ fr: "Note Google", en: "Google rating", es: "Calificación de Google" })}
                  </p>
                </div>
              ) : null}
            </div>

            <p className="mt-5 text-lg font-semibold text-white">{audit.verdict}</p>
            {(() => {
              const neg = state.place.reviews.filter((r) => (r.rating ?? 5) <= 2).length;
              return (
                <p className="mt-4 rounded-2xl border border-emerald-400/40 bg-emerald-400/10 px-5 py-4 text-base font-bold text-emerald-200">
                  {state.place.reviews.length > 0
                    ? tx({
                        fr: `${neg} avis récent${neg === 1 ? "" : "s"} à faire vérifier pour retrait contestable — payé seulement après retrait confirmé, Google décide.`,
                        en: `${neg} recent review${neg === 1 ? "" : "s"} to check for a challengeable removal — pay only after confirmed removal, Google decides.`,
                        es: `${neg} reseña${neg === 1 ? "" : "s"} reciente${neg === 1 ? "" : "s"} por revisar — solo paga tras la eliminación confirmada, Google decide.`,
                      })
                    : tx({
                        fr: "Vérification détaillée gratuite ci-dessous — payé seulement après retrait confirmé, Google décide.",
                        en: "Free detailed check below — pay only after confirmed removal, Google decides.",
                        es: "Revisión detallada gratuita abajo — solo paga tras la eliminación confirmada, Google decide.",
                      })}
                </p>
              );
            })()}

            <p className="mt-6 text-[11px] font-bold uppercase tracking-[.25em] text-white/45">
              {tx({ fr: "Glissez →", en: "Swipe →", es: "Deslice →" })}
            </p>
            <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
              <article className={cardClass}>
                <p className="text-xs font-bold uppercase tracking-[.22em] text-[#29C3FF]">
                  {audit.scoreLabel}
                </p>
                <p className="mt-3 text-7xl font-extrabold tracking-tight text-white">
                  {audit.score}
                  <span className="text-2xl font-bold text-white/50">/100</span>
                </p>
                <dl className="mt-5 grid gap-2.5 text-sm text-[#D8E2EE]">
                  <div className="flex justify-between gap-4">
                    <dt>{tx({ fr: "Note Google", en: "Google rating", es: "Calificación de Google" })}</dt>
                    <dd className="font-bold text-white">{audit.breakdown.note}/40</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>{tx({ fr: "Volume d’avis", en: "Review count", es: "Número de reseñas" })}</dt>
                    <dd className="font-bold text-white">{audit.breakdown.volume}/25</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>{tx({ fr: "Avis récents", en: "Recent reviews", es: "Reseñas recientes" })}</dt>
                    <dd className="font-bold text-white">{audit.breakdown.avisRecents}/20</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>
                      {tx({
                        fr: "Fiche complète",
                        en: "Listing completeness",
                        es: "Información de la ficha",
                      })}
                    </dt>
                    <dd className="font-bold text-white">{audit.breakdown.fiche}/15</dd>
                  </div>
                </dl>
                <div className="mt-5 grid gap-2 text-sm text-[#B8C4D3]">
                  {state.place.website ? (
                    <p className="flex items-center gap-2">
                      <Globe aria-hidden size={15} className="text-[#29C3FF]" />
                      {tx({ fr: "Site web sur la fiche", en: "Website listed", es: "Sitio web en la ficha" })}
                    </p>
                  ) : null}
                  {state.place.phone ? (
                    <p className="flex items-center gap-2">
                      <Phone aria-hidden size={15} className="text-[#29C3FF]" />
                      {state.place.phone}
                    </p>
                  ) : null}
                </div>
              </article>

              <article className={cardClass}>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.22em] text-amber-300">
                  <AlertTriangle aria-hidden size={15} />{" "}
                  {tx({ fr: "Problèmes détectés", en: "Issues found", es: "Problemas detectados" })}
                </p>
                <ul className="mt-4 grid gap-3.5 text-sm leading-6 text-[#E6EEF8]">
                  {audit.problems.map((problem) => (
                    <li key={problem}>{problem}</li>
                  ))}
                </ul>
              </article>

              <article className={cardClass}>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.22em] text-emerald-300">
                  <CheckCircle2 aria-hidden size={15} />{" "}
                  {tx({ fr: "Actions à faire", en: "Recommended actions", es: "Acciones recomendadas" })}
                </p>
                <ol className="mt-4 grid list-decimal gap-3.5 pl-5 text-sm leading-6 text-[#E6EEF8]">
                  {audit.actions.map((action) => (
                    <li key={action}>{action}</li>
                  ))}
                </ol>
                <a
                  href="#audit-detaille"
                  className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#060D1F] transition hover:bg-[#D8E2EE]"
                >
                  {tx({
                    fr: "Faire travailler mes avis négatifs",
                    en: "Get help with negative reviews",
                    es: "Solicitar ayuda con reseñas negativas",
                  })}
                  <ArrowRight aria-hidden size={16} />
                </a>
                <p className="mt-3 text-xs leading-5 text-[#8FA3BC]">
                  {tx({
                    fr: "Vous payez seulement après un retrait confirmé. Google décide seul : aucun retrait n’est garanti.",
                    en: "You pay only after confirmed removal. Google decides. Removal is never guaranteed.",
                    es: "Solo paga tras la eliminación confirmada. Google decide. No se garantiza la eliminación.",
                  })}
                </p>
              </article>

              {state.place.reviews.map((review, index) => (
                <article key={`${review.author}-${index}`} className={cardClass}>
                  <p className="text-xs font-bold uppercase tracking-[.22em] text-[#29C3FF]">
                    {tx({ fr: "Avis récent", en: "Recent review", es: "Reseña reciente" })}
                    {review.relativeTime ? ` · ${review.relativeTime}` : ""}
                  </p>
                  {review.rating !== null ? (
                    <p className="mt-3">
                      <Stars rating={review.rating} />
                    </p>
                  ) : null}
                  <p className="mt-3 line-clamp-6 text-sm leading-7 text-[#E6EEF8]">
                    {review.text ||
                      tx({
                        fr: "Avis sans texte.",
                        en: "Rating without a written review.",
                        es: "Calificación sin texto.",
                      })}
                  </p>
                  <p className="mt-4 text-sm font-semibold text-white">{review.author}</p>
                </article>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
              {state.place.googleMapsUri ? (
                <a
                  href={state.place.googleMapsUri}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#29C3FF] underline-offset-4 hover:underline"
                >
                  {tx({
                    fr: "Voir la fiche Google",
                    en: "View Google listing",
                    es: "Ver la ficha de Google",
                  })}
                  <ExternalLink aria-hidden size={15} />
                </a>
              ) : null}
              <p className="text-xs text-[#8FA3BC]">
                {tx({ fr: "Source en direct :", en: "Live source", es: "Fuente en directo" })}{" "}
                {state.place.source === "google_places"
                  ? "Google Places"
                  : state.place.source === "google_search"
                    ? tx({
                        fr: "fiche Google en direct ci-dessous",
                        en: "Google listing below",
                        es: "ficha de Google a continuación",
                      })
                    : tx({
                        fr: "annuaire public OpenStreetMap",
                        en: "OpenStreetMap public directory",
                        es: "directorio público OpenStreetMap",
                      })}
                .{" "}
                {tx({
                  fr: "Audit honnête, pas une promesse.",
                  en: "An honest assessment, without guarantees.",
                  es: "Evaluación honesta, sin garantías.",
                })}
              </p>
            </div>

            <div className="mt-6 overflow-hidden rounded-3xl border border-white/12">
              <iframe
                title={`${tx({ fr: "Fiche Google en direct", en: "Live Google listing", es: "Ficha de Google en directo" })} — ${state.place.name}`}
                src={`https://maps.google.com/maps?q=${encodeURIComponent(
                  `${state.place.name} ${state.place.address ?? ""}`.trim(),
                )}&hl=${uiLang}&output=embed`}
                className="h-80 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            {state.alternatives.length > 0 ? (
              <div className="mt-6">
                <p className="text-sm font-semibold text-white">
                  {tx({ fr: "Ce n’est pas la bonne fiche?", en: "Wrong listing?", es: "¿No es su ficha?" })}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {state.alternatives.map((alt) => (
                    <button
                      key={`${alt.name}-${alt.address ?? ""}`}
                      type="button"
                      onClick={() => {
                        setCompany(alt.name);
                        void runAudit(alt.name, alt.address ?? "");
                      }}
                      className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-left text-xs font-medium text-[#D8E2EE] transition hover:border-[#29C3FF]/60 hover:text-white"
                    >
                      {alt.name}
                      {alt.address ? ` — ${alt.address}` : ""}
                      {alt.rating !== null ? ` · ${formatAuditRating(alt.rating, uiLang)}/5` : ""}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
