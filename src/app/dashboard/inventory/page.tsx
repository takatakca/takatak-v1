import { InventoryWorkspace } from "@/components/inventory/inventory-workspace";
import { ModuleHeader } from "@/components/saas/module-header";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay } from "@/lib/dashboard/account-language";
export const dynamic = "force-dynamic";
export default async function InventoryPage() {
  const say = await accountSay();
  const access = await requireWorkspacePermission(
    "view_inventory",
    "/dashboard/inventory",
  );
  return (
    <div className="space-y-6">
      <ModuleHeader
        title={say("TAKATAK Inventory")}
        description={say("Products, barcodes and stock movements for your businesses.")}
      />
      <InventoryWorkspace
        canManage={hasEffectivePermission(access, "manage_inventory")}
      />
    </div>
  );
}
