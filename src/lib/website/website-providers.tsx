"use client";

import { useRouter } from "next/navigation";
import { useCallback, type ReactNode } from "react";

import { WebsiteAuthProvider } from "@/lib/website/auth-context";
import { CatalogPricingProvider } from "@/lib/website/catalog-pricing-context";
import type { CatalogPriceRow } from "@/lib/website/catalog-prices";
import { LanguageProvider } from "@/lib/website/use-language";
import type { UiLanguage } from "@/lib/website/i18n";

export function WebsiteProviders({
  isAuthenticated,
  email = null,
  catalogRows = [],
  initialLanguage,
  lockLanguage = false,
  children,
}: {
  isAuthenticated: boolean;
  email?: string | null;
  catalogRows?: readonly CatalogPriceRow[];
  initialLanguage?: UiLanguage;
  lockLanguage?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const replaceHome = useCallback((href: string) => {
    // A language inferred from the browser can change while the URL stays "/".
    if (href === window.location.href) router.refresh();
    else router.replace(href, { scroll: false });
  }, [router]);

  return (
    <LanguageProvider initialLanguage={initialLanguage} replaceHomeAction={replaceHome} lockLanguage={lockLanguage}>
      <CatalogPricingProvider rows={catalogRows}>
        <WebsiteAuthProvider isAuthenticated={isAuthenticated} email={email}>
          {children}
        </WebsiteAuthProvider>
      </CatalogPricingProvider>
    </LanguageProvider>
  );
}
