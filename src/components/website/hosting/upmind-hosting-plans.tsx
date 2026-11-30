"use client";

import { Fragment, useEffect, useRef, useState } from "react";

import { UpmindScripts } from "@/components/website/domain/upmind-scripts";
import { HostingRequestFallback } from "@/components/website/hosting/HostingRequestFallback";
import { readSelection } from "@/lib/website/domain-hosting-selection";
import { useLanguage } from "@/lib/website/use-language";
import {
  UPMIND_CURRENCY,
  UPMIND_HOSTING_PLANS,
} from "@/lib/website/upmind-config";
import { frenchPlanCardText, planCardBind } from "@/lib/website/upmind-plan-copy";

/** Plan key chosen on the site ("silver") → billing plan ("Silver Hosting"). */
export function planIdForChoice(choice: string | null | undefined): string | null {
  if (!choice) return null;
  const key = choice.trim().toLowerCase();
  return UPMIND_HOSTING_PLANS.find((plan) => plan.name.toLowerCase().startsWith(key))?.id ?? null;
}

/** Puts the French words in every text of a root that is a widget word. */
export function translateTextNodes(root: Node): void {
  const doc = root.ownerDocument ?? (root as Document);
  const walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const french = node.nodeValue ? frenchPlanCardText(node.nodeValue) : null;
    if (french !== null && french !== node.nodeValue) node.nodeValue = french;
  }
}

/**
 * Watches the plan card widget under `host` (it draws in an open shadow root,
 * once its script has loaded) and translates its words as they appear.
 * Returns the cleanup.
 */
function translateWidgetWords(host: HTMLElement | null): () => void {
  let observer: MutationObserver | null = null;
  let tries = 0;
  const timer = window.setInterval(() => {
    const root = host?.querySelector("upm-widget")?.shadowRoot;
    if (!root) {
      tries += 1;
      if (tries > 150) window.clearInterval(timer);
      return;
    }
    window.clearInterval(timer);
    translateTextNodes(root);
    observer = new MutationObserver(() => translateTextNodes(root));
    observer.observe(root, { subtree: true, childList: true, characterData: true });
  }, 100);
  return () => {
    window.clearInterval(timer);
    observer?.disconnect();
  };
}

function UpmindPlanCard({
  planId,
  clientId,
  chosen = false,
}: {
  planId: string;
  clientId?: string | null;
  chosen?: boolean;
}) {
  const { lang } = useLanguage();
  // French visitors get French price formatting ("35,95 $"); the plan's title
  // and features come in the visitor's language (the catalog mixes both).
  const widgetLocale = lang === "fr" ? "fr-CA" : "en";
  const bind = JSON.stringify(planCardBind(planId, UPMIND_CURRENCY.toLowerCase(), lang === "fr" ? "fr" : "en"));
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = hostRef.current?.querySelector("upm-widget");
    if (!element) {
      return;
    }

    element.setAttribute("as", "PlanCard");
    element.setAttribute("locale", widgetLocale);
    element.setAttribute("bind", bind);

    if (clientId) {
      element.setAttribute("client-id", clientId);
    } else {
      element.removeAttribute("client-id");
    }
  }, [bind, clientId, widgetLocale]);

  // The widget has no French words ("From", the price summary): translate
  // them as the card draws them. Its prices and links are left alone.
  useEffect(() => {
    if (lang !== "fr") return;
    return translateWidgetWords(hostRef.current);
  }, [lang]);

  return (
    <div
      ref={hostRef}
      data-chosen-plan={chosen ? "true" : undefined}
      className={chosen ? "relative w-full rounded-2xl ring-2 ring-[#2F7BFF] ring-offset-4" : "w-full"}
    >
      {chosen ? (
        <span className="absolute -top-3 left-4 z-10 rounded-full bg-[#2F7BFF] px-3 py-1 text-xs font-semibold text-white">
          {lang === "fr" ? "Votre choix" : "Your choice"}
        </span>
      ) : null}
      {/* A new widget when the language changes: it reads its locale once. */}
      <Fragment key={widgetLocale}>
        <upm-widget
          as="PlanCard"
          locale={widgetLocale}
          bind={bind}
          {...(clientId ? { "client-id": clientId } : {})}
        />
      </Fragment>
    </div>
  );
}

/** Time allowed for the Upmind widget script to register before falling back. */
const WIDGET_LOAD_TIMEOUT_MS = 10_000;

export function UpmindHostingPlans({
  clientId = null,
}: {
  clientId?: string | null;
}) {
  const [widgetsUnavailable, setWidgetsUnavailable] = useState(false);
  // A plan chosen on the site ("Commander Silver") stays chosen here.
  const [chosenId, setChosenId] = useState<string | null>(null);

  useEffect(() => {
    function readChoice() {
      setChosenId(planIdForChoice(readSelection()?.hostingPlan));
    }

    readChoice();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.customElements) return;
    if (window.customElements.get("upm-widget")) return;
    let settled = false;
    void window.customElements.whenDefined("upm-widget").then(() => {
      settled = true;
    });
    const timer = window.setTimeout(() => {
      if (!settled && !window.customElements.get("upm-widget")) setWidgetsUnavailable(true);
    }, WIDGET_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (widgetsUnavailable) return <HostingRequestFallback />;

  return (
    <>
      <UpmindScripts />
      <div className="grid grid-cols-1 gap-[20px] sm:grid-cols-2 lg:grid-cols-4">
        {UPMIND_HOSTING_PLANS.map((plan) => (
          <UpmindPlanCard
            key={plan.id}
            planId={plan.id}
            clientId={clientId}
            chosen={plan.id === chosenId}
          />
        ))}
      </div>
    </>
  );
}
