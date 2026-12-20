import type { Metadata } from "next";

import { CheckoutClient } from "@/components/website/checkout/checkout-client";
import { isPackagePaymentEnabled } from "@/lib/website-leads/package-payment";
import { getWebsiteSession } from "@/lib/website/website-session";
import { getUpmindSessionCustomer } from "@/lib/web-hosting/upmind-session-customer";

export const metadata: Metadata = {
  title: "Paiement — TAKATAK",
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

/**
 * Domain search and hosting plans are open to every visitor: the billing
 * checkout creates the customer account, takes the payment and provisions the
 * order. A TAKATAK sign-in is needed only to send a marketplace package order,
 * and it links the billing customer to the TAKATAK profile (same email).
 */
export default async function CheckoutPage() {
  const session = await getWebsiteSession();
  const customer = session.isAuthenticated
    ? await getUpmindSessionCustomer()
    : { authenticated: false, clientId: null };

  return (
    <CheckoutClient
      upmindClientId={customer.clientId}
      isAuthenticated={session.isAuthenticated}
      paymentEnabled={isPackagePaymentEnabled()}
    />
  );
}
