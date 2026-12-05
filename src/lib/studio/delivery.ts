// Studio → Social delivery: what each connected account can do with a Studio
// text draft. Uses the publishing engine's own rule (one source of truth), so
// Studio never promises a publication the engine would refuse. Pure; no
// provider call; account metadata never leaves the server.
import { textDraftDeliveryReadiness, type DraftDeliveryReason } from "@/lib/social/publishing/publication-model";

export type StudioDeliveryAccount = {
  id: string;
  platform: string;
  displayName: string | null;
  businessBrandId: string | null;
  delivery: { publishReady: boolean; reason: DraftDeliveryReason };
};

type AccountRow = {
  id: string;
  platform: string;
  displayName: string | null;
  businessBrandId: string | null;
  accountType: string | null;
  accessStatus: string | null;
  metadata: unknown;
  providerConnection?: { scopes: string[] } | null;
};

/** Client-safe account list, publish-ready accounts first (stable order otherwise). */
export function studioDeliveryAccounts(rows: AccountRow[]): StudioDeliveryAccount[] {
  const mapped = rows.map((row) => {
    const verdict = textDraftDeliveryReadiness({ ...row, connectionScopes: row.providerConnection?.scopes ?? null });
    return {
      id: row.id,
      platform: row.platform,
      displayName: row.displayName,
      businessBrandId: row.businessBrandId,
      delivery: { publishReady: verdict.ready, reason: verdict.reason },
    };
  });
  return [...mapped.filter((a) => a.delivery.publishReady), ...mapped.filter((a) => !a.delivery.publishReady)];
}
