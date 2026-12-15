import { redirect } from "next/navigation";
import { workspacePluginDestination } from "@/lib/growth/workspace-plugins";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const access = await requireWorkspacePermission("view_dashboard", "/dashboard/plugins");
  const { key } = await params;
  const workspace = new URL(request.url).searchParams.get("workspace");
  const destination = await workspacePluginDestination(access, workspace, key);
  redirect(destination ?? "/dashboard/plugins?result=unavailable_plugin");
}
