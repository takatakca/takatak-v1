import { redirect } from "next/navigation";

import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Forfaits et facturation · Plans and billing"), robots: { index: false, follow: false } };
}

export default async function BillingPage() {
  await requireWorkspacePermission(
    "view_social",
    "/dashboard/social/settings?tab=billing",
  );
  redirect("/dashboard/social/settings?tab=billing");
}
