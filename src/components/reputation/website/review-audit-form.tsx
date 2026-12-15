"use client";

import { useState, type FormEvent } from "react";
import { CheckCheck, Send } from "lucide-react";

import { REVIEW_AUDIT_CATEGORIES } from "@/lib/website-leads/review-audit";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#060D1F] outline-none transition-colors placeholder:text-slate-400 focus:border-[#1565D8] focus:ring-2 focus:ring-[#29C3FF]/40";
const labelClass = "block text-sm font-semibold text-[#0B1B3D]";

type State =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "done"; reference: string; reportEmail: string | null }
  | { status: "error"; message: string };

const FIELD_MESSAGES: Record<string, string> = {
  company: "Indiquez le nom de votre entreprise.",
  email: "Indiquez un courriel valide : c'est là qu'on envoie votre rapport.",
  phone: "Ce numéro de téléphone semble invalide.",
  googleProfileUrl:
    "Ajoutez le lien de votre fiche Google ou d'au moins un avis (lien Google).",
  reviewLinks: "Un des liens d'avis n'est pas un lien Google valide.",
  rating: "La note doit être entre 1 et 5.",
  negativeReviewCount: "Le nombre d'avis négatifs semble invalide.",
  categories: "Une catégorie cochée n'est pas reconnue.",
  consent: "Cochez la case pour qu'on puisse vous envoyer le rapport et faire le suivi.",
  contact: "Indiquez un courriel valide : c'est là qu'on envoie votre rapport.",
};

/** Public, pre-signup review audit survey. Posts to the website-leads intake. */
export function ReviewAuditForm() {
  const [state, setState] = useState<State>({ status: "idle" });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const reviewLinks = String(form.get("reviewLinks") ?? "")
      .split(/\s+/)
      .map((link) => link.trim())
      .filter(Boolean);
    const payload = {
      kind: "review_audit",
      language: "fr",
      sourcePage: "/audit",
      company: String(form.get("company") ?? "").trim(),
      name: String(form.get("name") ?? "").trim() || null,
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim() || null,
      googleProfileUrl: String(form.get("googleProfileUrl") ?? "").trim() || null,
      reviewLinks,
      rating: form.get("rating") ? Number(form.get("rating")) : null,
      negativeReviewCount: form.get("negativeReviewCount")
        ? Number(form.get("negativeReviewCount"))
        : null,
      categories: form.getAll("categories").map(String),
      message: String(form.get("message") ?? "").trim() || null,
      consent: form.get("consent") === "on",
      website: String(form.get("website") ?? ""),
    };
    setState({ status: "sending" });
    try {
      const response = await fetch("/api/public/website-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        reference?: string;
        reportEmail?: string;
        fieldErrors?: Record<string, string>;
      } | null;
      if (response.ok && data?.ok && data.reference) {
        setState({
          status: "done",
          reference: data.reference,
          reportEmail: data.reportEmail ?? null,
        });
        return;
      }
      const firstField = data?.fieldErrors ? Object.keys(data.fieldErrors)[0] : null;
      setState({
        status: "error",
        message:
          (firstField && FIELD_MESSAGES[firstField]) ||
          (response.status === 429
            ? "Trop de demandes en peu de temps. Réessayez dans quelques minutes."
            : "La demande n'a pas pu être envoyée. Vérifiez les champs et réessayez."),
      });
    } catch {
      setState({
        status: "error",
        message: "La demande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.",
      });
    }
  }

  if (state.status === "done") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8" role="status">
        <CheckCheck aria-hidden className="text-emerald-600" size={28} />
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0B1B3D]">
          Audit reçu. Merci!
        </h2>
        <p className="mt-3 text-sm leading-7 text-slate-700">
          {state.reportEmail === "sent" || state.reportEmail === "already_sent"
            ? "Votre rapport d'audit vient de vous être envoyé par courriel : il dit, catégorie par catégorie, quels avis peuvent être travaillés, lesquels risquent de rester, et la suite. Vérifiez aussi vos indésirables."
            : "Votre demande est bien dans notre suivi. Le rapport n'a pas pu partir automatiquement; notre équipe vous l'enverra par courriel."}
        </p>
        <p className="mt-3 text-sm font-semibold text-[#0B1B3D]">
          Référence : {state.reference}
        </p>
        <p className="mt-2 text-xs leading-6 text-slate-500">
          Aucun compte n’était requis. Vous payez seulement après un retrait
          confirmé, et Google décide seul du retrait : aucun retrait n’est garanti.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_24px_60px_-40px_rgba(6,13,31,.45)] sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="audit-company">Votre entreprise *</label>
          <input id="audit-company" name="company" required maxLength={160} className={inputClass} placeholder="Nom exact sur votre fiche Google" autoComplete="organization" />
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-name">Votre nom</label>
          <input id="audit-name" name="name" maxLength={120} className={inputClass} autoComplete="name" />
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-phone">Téléphone</label>
          <input id="audit-phone" name="phone" type="tel" maxLength={40} className={inputClass} autoComplete="tel" placeholder="514 555-0100" />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="audit-email">Courriel pour recevoir le rapport *</label>
          <input id="audit-email" name="email" type="email" required maxLength={254} className={inputClass} autoComplete="email" placeholder="vous@entreprise.ca" />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="audit-profile">Lien de votre fiche Google</label>
          <input id="audit-profile" name="googleProfileUrl" type="url" maxLength={500} className={inputClass} placeholder="https://www.google.com/maps/place/…" />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="audit-links">Liens des avis négatifs (un par ligne)</label>
          <textarea id="audit-links" name="reviewLinks" rows={3} className={inputClass} placeholder={"https://maps.app.goo.gl/…\nhttps://www.google.com/maps/reviews/…"} />
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-rating">Note actuelle (sur 5)</label>
          <input id="audit-rating" name="rating" type="number" min={1} max={5} step={0.1} className={inputClass} placeholder="3,8" />
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-negative">Nombre d’avis négatifs</label>
          <input id="audit-negative" name="negativeReviewCount" type="number" min={0} max={10000} step={1} className={inputClass} placeholder="12" />
        </div>
      </div>

      <fieldset className="mt-7">
        <legend className={labelClass}>Ces avis négatifs, c’est surtout quoi? (cochez tout ce qui s’applique)</legend>
        <div className="mt-3 grid gap-2.5">
          {REVIEW_AUDIT_CATEGORIES.map((category) => (
            <label key={category.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-[#F5F8FC] px-4 py-3 text-sm leading-6 text-slate-700 transition-colors hover:border-[#1565D8]/50">
              <input type="checkbox" name="categories" value={category.id} className="mt-1 h-4 w-4 shrink-0 accent-[#1565D8]" />
              <span>{category.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <label className={labelClass} htmlFor="audit-message">Précisions sur ces avis</label>
        <textarea id="audit-message" name="message" rows={4} maxLength={4000} className={inputClass} placeholder="Ex. : trois avis 1 étoile la même semaine, aucun de ces noms dans nos clients; un ancien employé parti en mauvais termes…" />
      </div>

      <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-700">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-[#1565D8]" />
        <span>
          J’accepte que TAKATAK m’envoie mon rapport d’audit par courriel et
          fasse le suivi de ma demande. Aucun compte requis, aucun paiement
          maintenant.
        </span>
      </label>

      {/* Honeypot: humans never see or fill this. */}
      <div aria-hidden className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label>
          Site web
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.status === "error" ? (
        <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={state.status === "sending"}
        className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1565D8] px-6 py-3 text-sm font-semibold text-white shadow-[0_16px_40px_-20px_#1F8BFF] transition-colors hover:bg-[#104FAE] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#29C3FF] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        {state.status === "sending" ? "Envoi en cours…" : "Recevoir mon rapport d'audit"}
        <Send aria-hidden size={16} />
      </button>
      <p className="mt-4 text-xs leading-6 text-slate-500">
        Gratuit et sans compte. Vous payez seulement après un retrait confirmé.
        Google décide seul du retrait d’un avis : TAKATAK ne garantit aucun retrait.
      </p>
    </form>
  );
}
