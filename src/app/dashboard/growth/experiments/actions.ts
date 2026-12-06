"use server";

import { revalidatePath } from "next/cache";

import { experimentsManagerEnabled } from "@/lib/intelligence/experiments/flags";
import { createDraftExperiment } from "@/lib/intelligence/experiments/service";
import { getServerAccessContext } from "@/lib/security/access-context";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";

const BASE = "/dashboard/growth/experiments";

export type ExperimentFormState = { ok: null } | { ok: true; message: string } | { ok: false; error: string };

export async function createDraftExperimentAction(_prev: ExperimentFormState, formData: FormData): Promise<ExperimentFormState> {
  if (!experimentsManagerEnabled()) return { ok: false, error: "Module désactivé · Feature disabled." };
  const { access } = await getServerAccessContext();
  if (access.mode !== "client_scoped" || !hasEffectivePermission(access, "manage_services")) {
    return { ok: false, error: "Vous n’avez pas la permission · You do not have permission." };
  }
  try {
    const result = await createDraftExperiment(
      access.activeClientId,
      access.profileId,
      {
        siteId: String(formData.get("siteId") ?? ""),
        name: String(formData.get("name") ?? ""),
        hypothesis: String(formData.get("hypothesis") ?? ""),
        goalKey: String(formData.get("goalKey") ?? ""),
      },
      await loadBrandRestriction(access),
    );
    if ("error" in result) return { ok: false, error: result.error };
  } catch {
    console.error("[experiments] create draft failed");
    return { ok: false, error: "Brouillon non créé, réessayez · The draft could not be created. Try again." };
  }
  revalidatePath(BASE);
  return { ok: true, message: "Brouillon créé, 0 % du trafic · Draft created with 0% traffic." };
}
