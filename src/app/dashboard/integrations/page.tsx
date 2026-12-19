import { redirect } from "next/navigation";

import { getServerAccessContext } from "@/lib/security/access-context";

export const dynamic = "force-dynamic";

/**
 * Integrations. Platform staff open the real integrations screen; every
 * other workspace goes to its live connectors list (Growth › Connectors),
 * where each card connects the client's own account or opens a prefilled
 * activation request. Nobody sees sample records or a placeholder.
 */
export default async function IntegrationsPage() {
  const { access } = await getServerAccessContext();
  if (access.mode === "platform_admin") redirect("/dashboard/admin/integrations");
  if (access.mode === "selection_required") {
    redirect("/dashboard/select-client?next=%2Fdashboard%2Fgrowth%2Fconnectors");
  }
  redirect("/dashboard/growth/connectors");
}
