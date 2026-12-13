import { LabWorkspace } from "@/components/lab/lab-workspace";
import { resolveLabOrigin } from "@/lib/lab/config";
import { labAvailable, workspaceProviders } from "@/lib/lab/workspace";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { getDashboardLocale } from "@/lib/dashboard/language";

export const dynamic = "force-dynamic";

export default async function LabPage() {
  const access = await requireWorkspacePermission("create_content", "/dashboard/lab");
  const origin = resolveLabOrigin();
  const [language, online, providers] = await Promise.all([
    getDashboardLocale(access.profileId),
    labAvailable(origin),
    workspaceProviders(access.activeClientId),
  ]);
  return <LabWorkspace key={access.activeClientId} language={language} origin={origin} online={online} providers={providers} />;
}
