import "server-only";

import { getServerAccessContext } from "@/lib/security/access-context";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";

export async function getHostingReadContext() {
  const { access } = await getServerAccessContext();
  const restriction = access.mode === "client_scoped" ? await loadBrandRestriction(access) : null;
  return [access, restriction] as const;
}
