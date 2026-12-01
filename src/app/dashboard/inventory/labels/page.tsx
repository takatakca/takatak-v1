import { LabelStudio } from "@/components/inventory/label-studio";
import { ModuleHeader } from "@/components/saas/module-header";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay } from "@/lib/dashboard/account-language";
export const dynamic = "force-dynamic";
export default async function InventoryLabelsPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const say = await accountSay();
  const access = await requireWorkspacePermission(
    "view_inventory",
    "/dashboard/inventory/labels",
  );
  const query = await searchParams;
  return (
    <div className="space-y-5">
      <ModuleHeader
        title={say("Wraparound label studio")}
        description={say("Your product, your packaging. Design once, print at the exact jar size.")}
      />
      <LabelStudio
        canManage={hasEffectivePermission(access, "manage_inventory")}
        initialProductId={query.product ?? ""}
      />
    </div>
  );
}
