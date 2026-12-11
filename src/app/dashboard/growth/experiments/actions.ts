"use server";

import { revalidatePath } from "next/cache";

import { experimentsManagerEnabled } from "@/lib/intelligence/experiments/flags";
import { addDraftVariant, isLifecycleAction, transitionExperiment } from "@/lib/intelligence/experiments/lifecycle";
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

async function lifecycleAccess() {
  if (!experimentsManagerEnabled()) return null;
  const { access } = await getServerAccessContext();
  if (access.mode !== "client_scoped") return null;
  return {
    access,
    permissions: {
      canManage: hasEffectivePermission(access, "manage_services"),
      canApprove: hasEffectivePermission(access, "approve_content"),
    },
  };
}

export async function addVariantAction(_prev: ExperimentFormState, formData: FormData): Promise<ExperimentFormState> {
  const scoped = await lifecycleAccess();
  if (!scoped) return { ok: false, error: "Vous n’avez pas la permission · You do not have permission." };
  const percent = Number(String(formData.get("weightPercent") ?? "").replace(",", "."));
  try {
    const result = await addDraftVariant(
      scoped.access.activeClientId,
      scoped.access.profileId,
      String(formData.get("experimentId") ?? ""),
      {
        key: String(formData.get("key") ?? ""),
        name: String(formData.get("name") ?? ""),
        weightBps: Number.isFinite(percent) ? Math.round(percent * 100) : 0,
        isControl: formData.get("isControl") === "on",
        headline: String(formData.get("headline") ?? ""),
        ctaLabel: String(formData.get("ctaLabel") ?? ""),
      },
      scoped.permissions,
      await loadBrandRestriction(scoped.access),
    );
    if (!result.ok) return { ok: false, error: result.error };
  } catch {
    console.error("[experiments] add variant failed");
    return { ok: false, error: "Variante non ajoutée, réessayez · The variant could not be added. Try again." };
  }
  revalidatePath(BASE);
  return { ok: true, message: "Variante ajoutée · Variant added." };
}

export async function transitionAction(_prev: ExperimentFormState, formData: FormData): Promise<ExperimentFormState> {
  const scoped = await lifecycleAccess();
  if (!scoped) return { ok: false, error: "Vous n’avez pas la permission · You do not have permission." };
  const action = String(formData.get("action") ?? "");
  if (!isLifecycleAction(action)) return { ok: false, error: "Étape inconnue · Unknown step." };
  try {
    const result = await transitionExperiment(
      scoped.access.activeClientId,
      scoped.access.profileId,
      String(formData.get("experimentId") ?? ""),
      action,
      scoped.permissions,
      await loadBrandRestriction(scoped.access),
    );
    if (!result.ok) return { ok: false, error: result.error };
  } catch {
    console.error("[experiments] transition failed");
    return { ok: false, error: "Étape non appliquée, réessayez · The step could not be applied. Try again." };
  }
  revalidatePath(BASE);
  return { ok: true, message: "Étape appliquée et consignée · Step applied and audited." };
}
