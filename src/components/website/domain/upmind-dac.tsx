"use client";

import { Fragment, useEffect, useRef } from "react";

import { UpmindScripts } from "@/components/website/domain/upmind-scripts";
import {
  UPMIND_CURRENCY,
  UPMIND_ORDER_CONFIG_URL,
} from "@/lib/website/upmind-config";
import { DAC_PLACEHOLDERS_FR, frenchDacText } from "@/lib/website/upmind-dac-copy";
import { watchWidgetWords } from "@/lib/website/upmind-shadow-words";
import { useLanguage } from "@/lib/website/use-language";

/** Wait before trying a failed search again, as a visitor would. */
const RETRY_DELAY_MS = 1_500;

/** The widget's message when a search fails (English, or the site's French). */
const SEARCH_FAILED = /An error occurred while fetching the domain availability\.|La disponibilité du domaine n’a pas pu être vérifiée/;

/**
 * When the billing service does not answer a domain search, the widget shows
 * an error and the visitor has to search again. Search again once by itself
 * (the name is still in the box), so a passing hiccup does not leave the
 * visitor on an error. Returns the cleanup.
 */
export function retryFailedSearchOnce(host: HTMLElement | null): () => void {
  let retried = false;
  let retryTimer = 0;
  let observer: MutationObserver | null = null;
  let tries = 0;

  const findTimer = window.setInterval(() => {
    const root = host?.querySelector("upm-dac")?.shadowRoot;
    if (!root) {
      tries += 1;
      if (tries > 150) window.clearInterval(findTimer);
      return;
    }
    window.clearInterval(findTimer);
    const check = () => {
      if (retried || !SEARCH_FAILED.test(root.textContent ?? "")) return;
      const button = Array.from(root.querySelectorAll("button")).find((item) =>
        /^(Try again|Réessayer|Search|Rechercher)$/.test(item.textContent?.trim() ?? ""),
      );
      const input = root.querySelector("input");
      if (!button || !(input instanceof HTMLInputElement) || !input.value.trim()) return;
      retried = true;
      retryTimer = window.setTimeout(() => button.click(), RETRY_DELAY_MS);
    };
    check();
    observer = new MutationObserver(check);
    observer.observe(root, { subtree: true, childList: true, characterData: true });
  }, 100);

  return () => {
    window.clearInterval(findTimer);
    window.clearTimeout(retryTimer);
    observer?.disconnect();
  };
}

/**
 * Former TAKATAK checkout widget: native `upm-dac` with order-config-url,
 * currency-code, and optional client-id. Do not swap this for a TAKATAK form.
 */
export function UpmindDac({
  clientId,
  onTyped,
}: {
  clientId?: string | null;
  quiet?: boolean;
  onTyped?: (hasTyped: boolean) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onTypedRef = useRef(onTyped);
  const { lang } = useLanguage();

  useEffect(() => {
    onTypedRef.current = onTyped;
  }, [onTyped]);

  // The domain search has no French ("Available", "Register domain",
  // "CA$227.88 / Year"): French visitors get its words in French, same prices.
  useEffect(() => {
    if (lang !== "fr") return;
    return watchWidgetWords(hostRef.current, "upm-dac", frenchDacText, DAC_PLACEHOLDERS_FR);
  }, [lang]);

  // One automatic retry when a search fails (a new widget per language).
  useEffect(() => retryFailedSearchOnce(hostRef.current), [lang]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    const element = host.querySelector("upm-dac");
    if (element) {
      element.setAttribute("order-config-url", UPMIND_ORDER_CONFIG_URL);
      element.setAttribute("currency-code", UPMIND_CURRENCY);
      if (clientId) {
        element.setAttribute("client-id", clientId);
      } else {
        element.removeAttribute("client-id");
      }
    }

    const interval = window.setInterval(() => {
      const element = host.querySelector("upm-dac");
      const input = element?.shadowRoot?.querySelector("input");
      if (
        !(input instanceof HTMLInputElement) ||
        input.dataset.takatakTyped === "1"
      ) {
        return;
      }

      input.dataset.takatakTyped = "1";
      input.addEventListener("input", () => {
        onTypedRef.current?.(input.value.trim().length > 0);
      });
    }, 500);

    return () => window.clearInterval(interval);
  }, [clientId]);

  return (
    <>
      <UpmindScripts />
      <div ref={hostRef} className="w-full">
        {/* A new search when the language changes, so no French word stays for English visitors. */}
        <Fragment key={lang}>
          <upm-dac
            order-config-url={UPMIND_ORDER_CONFIG_URL}
            currency-code={UPMIND_CURRENCY}
            {...(clientId ? { "client-id": clientId } : {})}
            style={{ display: "block", width: "100%" }}
          />
        </Fragment>
      </div>
    </>
  );
}
