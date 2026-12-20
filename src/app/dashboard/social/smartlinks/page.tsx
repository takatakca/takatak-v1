import { SmartLinksManager } from "@/components/social/smartlinks/smartlinks-manager";
import { getApplicationOrigin } from "@/lib/config/app-origin";
import { resolveBrandSessionContextFromRequest } from "@/lib/security/brand-request";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { listSmartLinks, smartLinksActivated } from "@/lib/social/smartlinks/store";
import { loadSmartLinksReadState } from "@/lib/social/smartlinks/read-state";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("SmartLinks"), robots: { index: false, follow: false } };
}

export default async function SocialSmartLinksPage() {
  const access = await requireWorkspacePermission("view_social", "/dashboard/social/smartlinks");
  const brand = await resolveBrandSessionContextFromRequest(access);
  const readState = await loadSmartLinksReadState(
    brand.activeBrandId,
    brand.availableBrands.map((item) => item.id),
    smartLinksActivated,
    (businessBrandId) => listSmartLinks({ clientId: access.activeClientId, businessBrandId }),
  );
  return (
    <SmartLinksManager
      key={JSON.stringify([access.profileId, access.activeClientId, brand.activeBrandId, readState.state])}
      readState={readState}
      clientId={access.activeClientId}
      brandId={brand.activeBrandId}
      brandName={brand.activeBrandDisplayLabel ?? brand.activeBrandName}
      canManage={hasEffectivePermission(access, "manage_social_accounts")}
      origin={getApplicationOrigin()}
    />
  );
}
