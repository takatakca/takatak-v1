"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setWorkspacePlugin } from "@/lib/growth/workspace-plugins";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";

export async function changeWorkspacePlugin(form: FormData) {
  const path = "/dashboard/plugins";
  const access = await requireWorkspacePermission("manage_integrations", path);
  const result = await setWorkspacePlugin(access, form);
  if (result === "saved") revalidatePath(path);
  redirect(path + "?result=" + result);
}
