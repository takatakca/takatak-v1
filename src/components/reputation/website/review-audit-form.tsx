"use client";

import { useState, type FormEvent } from "react";
import { CheckCheck, Send } from "lucide-react";

import type { UiLanguage } from "@/lib/website/i18n";
import { useLanguage } from "@/lib/website/use-language";
import { reviewAuditCategories } from "@/lib/website-leads/review-audit";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#060D1F] outline-none transition-colors placeholder:text-slate-400 focus:border-[#1565D8] focus:ring-2 focus:ring-[#29C3FF]/40";
const labelClass = "block text-sm font-semibold text-[#0B1B3D]";

type State =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "done"; reference: string; reportEmail: string | null }
  | { status: "error"; field?: string; reason: "network" | "limit" | "invalid" };

export function reviewAuditPayload(form: FormData, uiLang: UiLanguage) {
  const reviewLinks = String(form.get("reviewLinks") ?? "")
    .split(/\s+/)
    .map((link) => link.trim())
    .filter(Boolean);
  return {
    kind: "review_audit",
    language: uiLang,
    sourcePage: "/audit",
    company: String(form.get("company") ?? "").trim(),
    name: String(form.get("name") ?? "").trim() || null,
    email: String(form.get("email") ?? "").trim(),
    phone: String(form.get("phone") ?? "").trim() || null,
    googleProfileUrl: String(form.get("googleProfileUrl") ?? "").trim() || null,
    reviewLinks,
    rating: form.get("rating") ? Number(form.get("rating")) : null,
    negativeReviewCount: form.get("negativeReviewCount") ? Number(form.get("negativeReviewCount")) : null,
    categories: form.getAll("categories").map(String),
    message: String(form.get("message") ?? "").trim() || null,
    consent: form.get("consent") === "on",
    website: String(form.get("website") ?? ""),
  };
}

/** Public, pre-signup review audit survey. Posts to the website-leads intake. */
export function ReviewAuditForm() {
  const { uiLang, tx } = useLanguage();
  const FIELD_MESSAGES: Record<string, string> = {
    company: tx({
      fr: "Indiquez le nom de votre entreprise.",
      en: "Enter your business name.",
      es: "Indique el nombre de su empresa.",
    }),
    email: tx({
      fr: "Indiquez un courriel valide : c'est là qu'on envoie votre rapport.",
      en: "Enter a valid email address for your report.",
      es: "Indique un correo electrónico válido para recibir el informe.",
    }),
    phone: tx({
      fr: "Ce numéro de téléphone semble invalide.",
      en: "Check your phone number.",
      es: "Revise su número de teléfono.",
    }),
    googleProfileUrl: tx({
      fr: "Ajoutez le lien de votre fiche Google ou d'au moins un avis (lien Google).",
      en: "Add a link to your Google listing or at least one Google review.",
      es: "Añada un enlace a su ficha de Google o a una reseña de Google como mínimo.",
    }),
    reviewLinks: tx({
      fr: "Un des liens d'avis n'est pas un lien Google valide.",
      en: "One of the review links is not a valid Google link.",
      es: "Uno de los enlaces de reseñas no es un enlace válido de Google.",
    }),
    rating: tx({
      fr: "La note doit être entre 1 et 5.",
      en: "Your rating must be between 1 and 5.",
      es: "La calificación debe estar entre 1 y 5.",
    }),
    negativeReviewCount: tx({
      fr: "Le nombre d'avis négatifs semble invalide.",
      en: "Check the number of negative reviews.",
      es: "Revise la cantidad de reseñas negativas.",
    }),
    categories: tx({
      fr: "Une catégorie cochée n'est pas reconnue.",
      en: "One of the selected categories is not recognized.",
      es: "No se reconoce una de las categorías seleccionadas.",
    }),
    consent: tx({
      fr: "Cochez la case pour qu'on puisse vous envoyer le rapport et faire le suivi.",
      en: "Check the box to let us send your report and follow up.",
      es: "Marque la casilla para que podamos enviarle el informe y hacer el seguimiento.",
    }),
    contact: tx({
      fr: "Indiquez un courriel valide : c'est là qu'on envoie votre rapport.",
      en: "Enter a valid email address for your report.",
      es: "Indique un correo electrónico válido para recibir el informe.",
    }),
  };

  const [state, setState] = useState<State>({ status: "idle" });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = reviewAuditPayload(form, uiLang);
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
        field: firstField ?? undefined,
        reason: response.status === 429 ? "limit" : "invalid",
      });
    } catch {
      setState({ status: "error", reason: "network" });
    }
  }

  if (state.status === "done") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8" role="status">
        <CheckCheck aria-hidden className="text-emerald-600" size={28} />
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0B1B3D]">
          {tx({
            fr: "Audit reçu. Merci!",
            en: "Thank you! We received your request.",
            es: "¡Gracias! Recibimos su solicitud.",
          })}
        </h2>
        <p className="mt-3 text-sm leading-7 text-slate-700">
          {state.reportEmail === "sent" || state.reportEmail === "already_sent"
            ? tx({
                fr: "Votre rapport d'audit vient de vous être envoyé par courriel : il dit, catégorie par catégorie, quels avis peuvent être travaillés, lesquels risquent de rester, et la suite. Vérifiez aussi vos indésirables.",
                en: "We emailed your audit report. It explains which reviews may qualify for removal, which are likely to stay and what to do next. Check your spam folder too.",
                es: "Le enviamos el informe por correo electrónico. Explica qué reseñas podrían eliminarse, cuáles probablemente permanecerán y qué hacer a continuación. Revise también la carpeta de correo no deseado.",
              })
            : tx({
                fr: "Votre demande est bien dans notre suivi. Le rapport n'a pas pu partir automatiquement; notre équipe vous l'enverra par courriel.",
                en: "We have your request. Automatic delivery failed, so our team will email you the report.",
                es: "Tenemos su solicitud. No se pudo enviar el informe automáticamente. Nuestro equipo se lo enviará por correo electrónico.",
              })}
        </p>
        <p className="mt-3 text-sm font-semibold text-[#0B1B3D]">
          {tx({ fr: "Référence :", en: "Reference", es: "Referencia" })} {state.reference}
        </p>
        <p className="mt-2 text-xs leading-6 text-slate-500">
          {tx({
            fr: "Aucun compte n’était requis. Vous payez seulement après un retrait confirmé, et Google décide seul du retrait : aucun retrait n’est garanti.",
            en: "No account was required. You only pay after a confirmed removal. Google decides and removal is never guaranteed.",
            es: "No se necesitó una cuenta. Solo paga tras la eliminación confirmada. Google decide y no se garantiza la eliminación.",
          })}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_24px_60px_-40px_rgba(6,13,31,.45)] sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="audit-company">
            {tx({ fr: "Votre entreprise *", en: "Your business *", es: "Su empresa *" })}
          </label>
          <input
            id="audit-company"
            name="company"
            required
            maxLength={160}
            className={inputClass}
            placeholder={tx({
              fr: "Nom exact sur votre fiche Google",
              en: "Exact name on your Google listing",
              es: "Nombre exacto de su ficha de Google",
            })}
            autoComplete="organization"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-name">
            {tx({ fr: "Votre nom", en: "Your name", es: "Su nombre" })}
          </label>
          <input id="audit-name" name="name" maxLength={120} className={inputClass} autoComplete="name" />
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-phone">
            {tx({ fr: "Téléphone", en: "Phone", es: "Teléfono" })}
          </label>
          <input
            id="audit-phone"
            name="phone"
            type="tel"
            maxLength={40}
            className={inputClass}
            autoComplete="tel"
            placeholder="514 555-0100"
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="audit-email">
            {tx({
              fr: "Courriel pour recevoir le rapport *",
              en: "Email address for your report *",
              es: "Correo electrónico para recibir el informe *",
            })}
          </label>
          <input
            id="audit-email"
            name="email"
            type="email"
            required
            maxLength={254}
            className={inputClass}
            autoComplete="email"
            placeholder={tx({ fr: "vous@entreprise.ca", en: "you@company.ca", es: "nombre@empresa.ca" })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="audit-profile">
            {tx({
              fr: "Lien de votre fiche Google",
              en: "Google listing link",
              es: "Enlace a su ficha de Google",
            })}
          </label>
          <input
            id="audit-profile"
            name="googleProfileUrl"
            type="url"
            maxLength={500}
            className={inputClass}
            placeholder="https://www.google.com/maps/place/…"
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="audit-links">
            {tx({
              fr: "Liens des avis négatifs (un par ligne)",
              en: "Negative review links (one per line)",
              es: "Enlaces a las reseñas negativas (uno por línea)",
            })}
          </label>
          <textarea
            id="audit-links"
            name="reviewLinks"
            rows={3}
            className={inputClass}
            placeholder={"https://maps.app.goo.gl/…\nhttps://www.google.com/maps/reviews/…"}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-rating">
            {tx({
              fr: "Note actuelle (sur 5)",
              en: "Current rating (out of 5)",
              es: "Calificación actual (sobre 5)",
            })}
          </label>
          <input
            id="audit-rating"
            name="rating"
            type="number"
            min={1}
            max={5}
            step={0.1}
            className={inputClass}
            placeholder={uiLang === "en" ? "3.8" : "3,8"}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-negative">
            {tx({
              fr: "Nombre d’avis négatifs",
              en: "Number of negative reviews",
              es: "Número de reseñas negativas",
            })}
          </label>
          <input
            id="audit-negative"
            name="negativeReviewCount"
            type="number"
            min={0}
            max={10000}
            step={1}
            className={inputClass}
            placeholder="12"
          />
        </div>
      </div>

      <fieldset className="mt-7">
        <legend className={labelClass}>
          {tx({
            fr: "Ces avis négatifs, c’est surtout quoi? (cochez tout ce qui s’applique)",
            en: "What best describes these reviews? Select all that apply.",
            es: "¿Cómo describiría estas reseñas? Marque todas las opciones que correspondan.",
          })}
        </legend>
        <div className="mt-3 grid gap-2.5">
          {reviewAuditCategories(uiLang).map((category) => (
            <label
              key={category.id}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-[#F5F8FC] px-4 py-3 text-sm leading-6 text-slate-700 transition-colors hover:border-[#1565D8]/50"
            >
              <input
                type="checkbox"
                name="categories"
                value={category.id}
                className="mt-1 h-4 w-4 shrink-0 accent-[#1565D8]"
              />
              <span>{category.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <label className={labelClass} htmlFor="audit-message">
          {tx({ fr: "Précisions sur ces avis", en: "Additional details", es: "Detalles sobre las reseñas" })}
        </label>
        <textarea
          id="audit-message"
          name="message"
          rows={4}
          maxLength={4000}
          className={inputClass}
          placeholder={tx({
            fr: "Ex. : trois avis 1 étoile la même semaine, aucun de ces noms dans nos clients; un ancien employé parti en mauvais termes…",
            en: "For example, three one-star reviews in a week from people we cannot find in our customer records.",
            es: "Por ejemplo, tres reseñas de una estrella en una semana de personas que no figuran entre nuestros clientes.",
          })}
        />
      </div>

      <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-700">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-[#1565D8]" />
        <span>
          {tx({
            fr: "J’accepte que TAKATAK m’envoie mon rapport d’audit par courriel et fasse le suivi de ma demande. Aucun compte requis, aucun paiement maintenant.",
            en: "I agree to receive my audit report by email from TAKATAK and to have TAKATAK follow up on my request. No account or payment is required now.",
            es: "Acepto que TAKATAK me envíe el informe de auditoría por correo electrónico y haga el seguimiento de mi solicitud. No necesito una cuenta ni tengo que pagar ahora.",
          })}
        </span>
      </label>

      {/* Honeypot: humans never see or fill this. */}
      <div aria-hidden className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label>
          {tx({ fr: "Site web", en: "Website", es: "Sitio web" })}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.status === "error" ? (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {(state.field && Object.hasOwn(FIELD_MESSAGES, state.field) && FIELD_MESSAGES[state.field]) ||
            (state.reason === "limit"
              ? tx({
                  fr: "Trop de demandes en peu de temps. Réessayez dans quelques minutes.",
                  en: "Too many requests. Try again in a few minutes.",
                  es: "Demasiadas solicitudes. Vuelva a intentarlo en unos minutos.",
                })
              : state.reason === "network"
                ? tx({
                    fr: "La demande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.",
                    en: "Check your connection and try again.",
                    es: "Revise su conexión y vuelva a intentarlo.",
                  })
                : tx({
                    fr: "La demande n'a pas pu être envoyée. Vérifiez les champs et réessayez.",
                    en: "Check the form and try again.",
                    es: "Revise el formulario y vuelva a intentarlo.",
                  }))}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={state.status === "sending"}
        className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1565D8] px-6 py-3 text-sm font-semibold text-white shadow-[0_16px_40px_-20px_#1F8BFF] transition-colors hover:bg-[#104FAE] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#29C3FF] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        {state.status === "sending"
          ? tx({ fr: "Envoi en cours…", en: "Sending…", es: "Enviando…" })
          : tx({
              fr: "Recevoir mon rapport d'audit",
              en: "Get my audit report",
              es: "Recibir mi informe de auditoría",
            })}
        <Send aria-hidden size={16} />
      </button>
      <p className="mt-4 text-xs leading-6 text-slate-500">
        {tx({
          fr: "Gratuit et sans compte. Vous payez seulement après un retrait confirmé. Google décide seul du retrait d’un avis : TAKATAK ne garantit aucun retrait.",
          en: "Free, no account needed. You only pay after a confirmed removal. Google alone decides whether to remove a review. TAKATAK cannot guarantee removal.",
          es: "Gratis y sin cuenta. Solo paga tras la eliminación confirmada. Solo Google decide si elimina una reseña. TAKATAK no garantiza la eliminación.",
        })}
      </p>
    </form>
  );
}
