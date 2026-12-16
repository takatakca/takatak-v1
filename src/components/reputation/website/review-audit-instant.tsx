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
  Search,
  Star,
  Zap,
} from "lucide-react";

import { useLanguage } from "@/lib/website/use-language";
import type { UiLanguage } from "@/lib/website/i18n";
import {
  formatAuditRating,
  scoreLiveAudit,
  type LiveAuditPlace,
  type LiveAuditResult,
} from "@/lib/reputation/review-audit-live";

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

  return (
    <div className="mt-10">
      <form
        onSubmit={onSubmit}
        className="rounded-3xl border border-white/12 bg-white/[0.06] p-4 shadow-[0_30px_80px_-40px_rgba(0,0,0,.8)] backdrop-blur sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_auto]">
          <label className="block">
            <span className="sr-only">
              {tx({ fr: "Nom de votre compagnie", en: "Business name", es: "Nombre de su empresa" })}
            </span>
            <input
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              required
              minLength={2}
              maxLength={160}
              autoComplete="organization"
              placeholder={tx({
                fr: "Nom de votre compagnie — ex. : Café Exemple",
                en: "Business name, e.g. Example Café",
                es: "Nombre de su empresa, p. ej. Café Ejemplo",
              })}
              className="min-h-14 w-full rounded-2xl border border-white/15 bg-[#060D1F]/80 px-5 text-base font-medium text-white outline-none placeholder:text-[#8FA3BC] focus:border-[#29C3FF] focus:ring-2 focus:ring-[#29C3FF]/40"
            />
          </label>
          <label className="block">
            <span className="sr-only">{tx({ fr: "Ville", en: "City", es: "Ciudad" })}</span>
            <input
              value={city}
              onChange={(event) => setCity(event.target.value)}
              maxLength={80}
              autoComplete="address-level2"
              placeholder={tx({
                fr: "Ville — ex. : Montréal",
                en: "City, e.g. Montreal",
                es: "Ciudad, p. ej. Montreal",
              })}
              className="min-h-14 w-full rounded-2xl border border-white/15 bg-[#060D1F]/80 px-5 text-base font-medium text-white outline-none placeholder:text-[#8FA3BC] focus:border-[#29C3FF] focus:ring-2 focus:ring-[#29C3FF]/40"
            />
          </label>
          <button
            type="submit"
            disabled={state.status === "loading"}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#1565D8] px-7 text-base font-bold text-white shadow-[0_18px_44px_-18px_#1F8BFF] transition hover:bg-[#1F8BFF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#29C3FF] disabled:cursor-wait disabled:opacity-70"
          >
            <Zap aria-hidden size={19} />
            {state.status === "loading"
              ? tx({ fr: "Recherche en direct…", en: "Searching…", es: "Buscando…" })
              : tx({ fr: "Voir mes résultats", en: "See my results", es: "Ver mis resultados" })}
          </button>
        </div>
        <p className="mt-3 flex items-center gap-2 px-1 text-xs font-medium text-[#B8C4D3]">
          <Search aria-hidden size={14} className="text-[#29C3FF]" />
          {tx({
            fr: "Résultats immédiats à l’écran — aucun courriel, aucun compte, aucune attente.",
            en: "Instant results on screen. No email or account needed.",
            es: "Resultados al instante en pantalla. No necesita correo electrónico ni cuenta.",
          })}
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
