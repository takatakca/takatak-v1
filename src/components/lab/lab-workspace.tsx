"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { DashboardLocale } from "@/lib/dashboard/ui-language";
import { labText } from "@/lib/lab/copy";
import { modelUrl, webUiModels, type LabModel, type LabProvider } from "@/lib/lab/providers";
import { Card, CardBody } from "@/components/ui/card";

const labels = {
  fr: {
    providers: "Fournisseurs et modèles", other: "Autres modèles", refresh: "Actualiser les modèles",
    offline: "Open WebUI est indisponible. Vous pouvez travailler ici avec TAKATAK.",
    session: "Connectez-vous au Lab puis actualisez les modèles. Si la liste reste inaccessible, ouvrez le Lab dans un onglet.",
    unavailable: "Indisponible", restricted: "Hors de votre offre", studio: "Pas de relais de discussion",
    resume: "Ouvrir Open WebUI", drafts: "Mes brouillons", write: "Créer du contenu", loading: "Chargement des modèles…",
  },
  en: {
    providers: "Providers and models", other: "Other models", refresh: "Refresh models",
    offline: "Open WebUI is unavailable. You can work here with TAKATAK.",
    session: "Sign in to the Lab and refresh the models. If the list is still unavailable, open the Lab in a tab.",
    unavailable: "Unavailable", restricted: "Outside your plan", studio: "No chat relay",
    resume: "Go to Open WebUI", drafts: "My drafts", write: "Create content", loading: "Loading models…",
  },
  es: {
    providers: "Proveedores y modelos", other: "Otros modelos", refresh: "Actualizar modelos",
    offline: "Open WebUI no está disponible. Puedes trabajar aquí con TAKATAK.",
    session: "Inicia sesión en el Lab y actualiza los modelos. Si la lista sigue sin estar disponible, abre el Lab en otra pestaña.",
    unavailable: "No disponible", restricted: "Fuera de tu plan", studio: "Sin chat directo",
    resume: "Abrir Open WebUI", drafts: "Mis borradores", write: "Crear contenido", loading: "Cargando modelos…",
  },
};

type Props = { language: DashboardLocale; origin: string; online: boolean; providers: LabProvider[] };

export function LabWorkspace({ language, origin, online, providers }: Props) {
  const copy = labText[language];
  const t = labels[language];
  const [src, setSrc] = useState(online ? origin : "/takbot");
  const [selected, setSelected] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [models, setModels] = useState<LabModel[]>([]);
  const [status, setStatus] = useState<"offline" | "loading" | "session" | "ready">(online ? "loading" : "offline");
  const [revision, refresh] = useState(0);
  const prefix = useId();
  const lastButton = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!online && !revision) return;
    // Only the current user's Lab session. Never proxy an operator key or
    // fall back to an admin list when the browser cannot read the catalogue.
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 7000);
    let active = true;
    fetch(new URL("/api/models", origin), {
      credentials: "include", cache: "no-store", redirect: "error",
      referrerPolicy: "no-referrer", signal: abort.signal,
    }).then(async (response) => {
      const list = response.ok ? webUiModels(await response.json(), providers) : null;
      if (!active) return;
      setModels(list ?? []);
      setStatus(list ? "ready" : response.status >= 500 ? "offline" : "session");
    }).catch(() => {
      if (active) {
        // Do not retain a previous session catalogue after a network/CORS/JSON failure.
        setModels([]);
        setStatus("session");
      }
    }).finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); abort.abort(); };
  }, [online, origin, providers, revision]);

  const choices = [...providers];
  if (models.some((m) => m.provider === "other")) choices.push({ key: "other", name: t.other, state: "studio" });
  const button = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:border-indigo-300 aria-expanded:border-indigo-500";
  const item = "block min-h-11 w-full rounded-lg px-3 py-2 text-left text-sm break-all hover:bg-slate-50 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-800";
  const select = (next: string, model: string) => {
    setSelected(model);
    setSrc(next);
    setExpanded(null);
    lastButton.current?.focus();
  };

  return (
    <div className="space-y-4" lang={language}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Lab</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">{copy.description}</p>
        </div>
        <a href={src} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-indigo-300">
          {copy.open} ↗
        </a>
      </div>
      <nav aria-label={t.providers} className="space-y-2" onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          event.preventDefault();
          setExpanded(null);
          lastButton.current?.focus();
        }
      }}>
        <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-indigo-700">
          <span className="font-semibold text-slate-800">{t.providers}</span>
          <button type="button" className="min-h-10 hover:underline disabled:opacity-50"
            disabled={status === "loading"} onClick={() => {
              setModels([]); setStatus("loading"); refresh((n) => n + 1);
            }}>{t.refresh}</button>
          {src !== origin && <button type="button" className="min-h-10 hover:underline"
            onClick={() => { setSrc(origin); setSelected(""); setExpanded(null); }}>{t.resume}</button>}
          <a className="hover:underline" href="/dashboard/ai-studio/content-generator">{t.write}</a>
          <a className="hover:underline" href="/dashboard/ai-studio/saved">{t.drafts}</a>
        </div>
        <p role="status" className="text-sm text-slate-600">{status !== "ready" && t[status]}{selected && <strong className="block">{selected}</strong>}</p>
        <div className="flex flex-wrap items-start gap-2">
          {choices.map((provider) => {
            const entries = models.filter((model) => model.provider === provider.key);
            const open = expanded === provider.key;
            const target = "/takbot?mode=chat&engine=" + encodeURIComponent(provider.key);
            const id = prefix + "-" + provider.key;
            return (
              <div key={provider.key} className="max-w-full">
                <button type="button" className={button} aria-expanded={open} aria-controls={id}
                  onClick={(event) => {
                    lastButton.current = event.currentTarget;
                    setExpanded(open ? null : provider.key);
                  }}>
                  {provider.name}
                  <ChevronDown aria-hidden className={open ? "size-4 rotate-180" : "size-4"} />
                </button>
                <div hidden={!open} id={id} className="mt-1 max-h-72 w-64 max-w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                  {entries.map((model) => {
                    const url = modelUrl(origin, model.id);
                    return <button type="button" key={model.id} className={item} aria-pressed={src === url}
                      onClick={() => select(url, model.name + " · Open WebUI")}>{model.name} · Open WebUI</button>;
                  })}
                  {provider.key !== "other" && (provider.state === "selectable" ?
                    <button type="button" className={item} aria-pressed={src === target}
                      onClick={() => select(target, (provider.model ?? provider.name) + " · TAKATAK")}>{provider.model ?? provider.name} · TAKATAK</button> :
                    <p className="px-3 py-2 text-sm break-words text-slate-500">
                      {provider.model ? provider.model + " · " : ""}TAKATAK · {t[provider.state]}
                    </p>)}
                </div>
              </div>
            );
          })}
        </div>
      </nav>
      <Card>
        <CardBody className="p-0">
          <iframe title="TAKATAK Lab" src={src}
            className="h-[78vh] min-h-[560px] w-full rounded-xl border-0"
            allow="clipboard-read; clipboard-write; microphone" referrerPolicy="strict-origin-when-cross-origin" />
        </CardBody>
      </Card>
      <p className="text-xs text-slate-500">{copy.fallback}</p>
    </div>
  );
}
