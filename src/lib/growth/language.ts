import "server-only";

import { getDashboardLanguage } from "@/lib/dashboard/language";
import type { TenantAccess } from "@/lib/security/tenant-access";

/**
 * Whether a Growth page reads French: the account's language (Account
 * settings › Preferences). Without a profile (demo), the dashboard default.
 */
export async function growthReadsFrench(access: TenantAccess): Promise<boolean> {
  const profileId = "profileId" in access ? access.profileId : null;
  return (await getDashboardLanguage(profileId)) === "fr";
}
