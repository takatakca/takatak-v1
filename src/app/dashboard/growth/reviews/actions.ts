"use server";

import { revalidatePath } from "next/cache";
import { resolveReviewTarget } from "@/lib/reputation/review-target";
import { redirect } from "next/navigation";

import {
  clientHasGrowthFeature,
  FEATURE_UPSELL,
} from "@/lib/billing/growth/entitlements";
import { publicAppOrigin } from "@/lib/growth/public-origin";
import {
  disconnectGoogleBusiness,
  replyToGoogleReview,
  startGoogleBusinessConnect,
  syncGoogleReviews,
  assignGoogleBusinessLocationReviewProfile,
} from "@/lib/integrations/google-business/service";
import { getPrisma } from "@/lib/db/prisma";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import {
  growthSmsConfigured,
  growthWhatsAppConfigured,
  sendGrowthSms,
  sendWhatsAppReviewTemplate,
} from "@/lib/messaging/delivery";
import { maskPhone, toE164 } from "@/lib/messaging/phone";
import { getServerAccessContext } from "@/lib/security/access-context";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import type { Permission } from "@/lib/security/roles";
import {
  convertReviewResponseToLead,
  createReviewProfile,
  createReviewRequest,
  recordRequestDelivery,
  setReviewProfileActive,
  setShowcaseHidden,
  updateFeedbackStatus,
} from "@/lib/reputation/service";
import {
  parseFeedbackStatus,
  parseReviewChannel,
  parseReviewProfileInput,
} from "@/lib/reputation/validation";

const REVIEWS_PATH = "/dashboard/growth/reviews";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function scopedAccess(permission: Permission) {
  const { access } = await getServerAccessContext();
  if (
    access.mode !== "client_scoped" ||
    !hasEffectivePermission(access, permission)
  )
    return null;
  return access;
}

export type ProfileFormState =
  { ok: null } | { ok: true; message: string } | { ok: false; error: string };

export async function createReviewProfileAction(
  _prev: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const access = await scopedAccess("manage_reputation");
  if (!access)
    return {
      ok: false,
      error:
        "You do not have permission to manage reputation for this workspace.",
    };
  const parsed = parseReviewProfileInput(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.ok) return parsed;
  try {
    await createReviewProfile(access.activeClientId, parsed.value);
  } catch (error) {
    if (error instanceof Error && error.message === "brand_not_in_workspace")
      return { ok: false, error: "That brand is not in this workspace." };
    console.error("[reputation] create profile failed");
    return {
      ok: false,
      error: "The review page could not be created. Try again.",
    };
  }
  revalidatePath(REVIEWS_PATH);
  return { ok: true, message: "Review page created." };
}

export type RequestLinkState =
  | { ok: null }
  | {
      ok: true;
      url: string;
      recipientName: string | null;
      profileName: string;
      delivery:
        null | { sent: true; to: string } | { sent: false; reason: string };
    }
  | { ok: false; error: string };

export async function createReviewRequestAction(
  _prev: RequestLinkState,
  formData: FormData,
): Promise<RequestLinkState> {
  const access = await scopedAccess("manage_reputation");
  if (!access)
    return {
      ok: false,
      error: "You do not have permission to send review requests.",
    };
  if (!(await clientHasGrowthFeature(access.activeClientId, "reputation")))
    return { ok: false, error: FEATURE_UPSELL.reputation };
  const profileId = String(formData.get("profileId") ?? "");
  if (!UUID.test(profileId))
    return { ok: false, error: "Choose a review page." };
  const recipientRaw = String(formData.get("recipientName") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const recipientName = recipientRaw ? recipientRaw.slice(0, 40) : null;
  const channel = parseReviewChannel(formData.get("channel"));
  const sendNow =
    formData.get("sendNow") === "on" &&
    (channel === "sms" || channel === "whatsapp");
  const phone = sendNow ? toE164(String(formData.get("phone") ?? "")) : null;
  if (sendNow && !phone)
    return {
      ok: false,
      error:
        "Enter the customer's mobile number (10 digits, or with country code).",
    };
  if (sendNow && channel === "sms" && !growthSmsConfigured())
    return { ok: false, error: "Automatic SMS is not configured yet." };
  if (sendNow && channel === "whatsapp" && !growthWhatsAppConfigured())
    return { ok: false, error: "Automatic WhatsApp is not configured yet." };
  try {
    const created = await createReviewRequest(
      access.activeClientId,
      profileId,
      { channel, recipientName },
      access.profileId,
    );
    if (!created)
      return {
        ok: false,
        error: "That review page is paused or not in this workspace.",
      };
    const url = `${await publicAppOrigin()}/r/${created.publicSlug}?t=${created.token}`;
    let delivery: Extract<RequestLinkState, { ok: true }>["delivery"] = null;
    if (sendNow && phone) {
      const greeting = recipientName ? `Bonjour ${recipientName}` : "Bonjour";
      const result =
        channel === "sms"
          ? await sendGrowthSms(
              phone,
              `${greeting}, merci d'avoir choisi ${created.profileName}! Votre avis compte (30 s) : ${url}\nRépondez STOP pour ne plus recevoir de messages.`,
            )
          : await sendWhatsAppReviewTemplate(phone, {
              name: recipientName ?? "",
              business: created.profileName,
              link: url,
            });
      await recordRequestDelivery(access.activeClientId, created.requestId, {
        status: result.ok ? "sent" : "failed",
        providerMessageId: result.ok ? result.providerMessageId : null,
        recipientMasked: maskPhone(phone),
      });
      delivery = result.ok
        ? { sent: true, to: maskPhone(phone) }
        : { sent: false, reason: result.reason };
    }
    revalidatePath(REVIEWS_PATH);
    return {
      ok: true,
      url,
      recipientName,
      profileName: created.profileName,
      delivery,
    };
  } catch {
    console.error("[reputation] create request failed");
    return {
      ok: false,
      error: "The request link could not be created. Try again.",
    };
  }
}

export async function updateFeedbackStatusAction(
  formData: FormData,
): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  if (!access) return;
  const responseId = String(formData.get("responseId") ?? "");
  const status = parseFeedbackStatus(formData.get("status"));
  if (!UUID.test(responseId) || !status) return;
  await updateFeedbackStatus(
    access.activeClientId,
    responseId,
    status,
    access.profileId,
  );
  revalidatePath(REVIEWS_PATH);
}

export async function toggleReviewProfileAction(
  formData: FormData,
): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  if (!access) return;
  const profileId = String(formData.get("profileId") ?? "");
  if (!UUID.test(profileId)) return;
  await setReviewProfileActive(
    access.activeClientId,
    profileId,
    formData.get("active") === "true",
  );
  revalidatePath(REVIEWS_PATH);
}

export async function convertReviewToLeadAction(
  formData: FormData,
): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  const responseId = String(formData.get("responseId") ?? "");
  if (!access || !UUID.test(responseId)) return;
  await convertReviewResponseToLead(access.activeClientId, responseId);
  revalidatePath(REVIEWS_PATH);
}

export async function toggleShowcaseAction(formData: FormData): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  const responseId = String(formData.get("responseId") ?? "");
  if (!access || !UUID.test(responseId)) return;
  await setShowcaseHidden(
    access.activeClientId,
    responseId,
    formData.get("hidden") === "true",
  );
  revalidatePath(REVIEWS_PATH);
}

// ------------------------------------------------------ Google Business Profile

export async function connectGoogleBusinessAction(): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  if (!access) redirect(`${REVIEWS_PATH}?google=forbidden`);
  if (!(await clientHasGrowthFeature(access.activeClientId, "reputation")))
    redirect(`${REVIEWS_PATH}?google=plan_required`);
  let url: string;
  try {
    url = await startGoogleBusinessConnect({
      clientId: access.activeClientId,
      profileId: access.profileId,
      origin: await publicAppOrigin(),
    });
  } catch {
    redirect(`${REVIEWS_PATH}?google=not_configured`);
  }
  redirect(url);
}

export async function syncGoogleReviewsAction(): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  if (!access) return;
  if (!(await clientHasGrowthFeature(access.activeClientId, "reputation")))
    redirect(`${REVIEWS_PATH}?google=plan_required`);
  let status = "synced";
  try {
    const result = await syncGoogleReviews(access.activeClientId);
    if (!result.ok) status = result.reason ?? "sync_failed";
  } catch {
    status = "sync_failed";
  }
  revalidatePath(REVIEWS_PATH);
  redirect(`${REVIEWS_PATH}?google=${encodeURIComponent(status)}`);
}

export async function disconnectGoogleBusinessAction(): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  if (!access) return;
  await disconnectGoogleBusiness(access.activeClientId);
  revalidatePath(REVIEWS_PATH);
}

export async function toggleGoogleLocationSyncAction(
  formData: FormData,
): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  const id = String(formData.get("locationId") ?? "");
  const prisma = getPrisma();
  if (!access || !UUID.test(id) || !prisma) return;
  await prisma.googleBusinessLocation.updateMany({
    where: { id, clientId: access.activeClientId },
    data: { syncEnabled: formData.get("enabled") === "true" },
  });
  revalidatePath(REVIEWS_PATH);
}

export async function assignGoogleBusinessLocationReviewProfileAction(
  formData: FormData,
): Promise<void> {
  const access = await scopedAccess("manage_reputation");
  const locationId = String(formData.get("locationId") ?? "");
  const rawProfileId = String(formData.get("reviewProfileId") ?? "");
  if (!access || !UUID.test(locationId) || (rawProfileId && !UUID.test(rawProfileId))) return;
  const restriction = await loadBrandRestriction(access);
  try {
    const updated = await assignGoogleBusinessLocationReviewProfile({
      clientId: access.activeClientId,
      locationId,
      reviewProfileId: rawProfileId || null,
      restriction,
    });
    if (updated) {
      revalidatePath(REVIEWS_PATH);
      revalidatePath("/dashboard/social/inbox");
    }
  } catch {
    console.error("[reputation] Google location brand mapping failed");
  }
}

export type GoogleReplyState =
  { ok: null } | { ok: true } | { ok: false; error: string };

export async function replyGoogleReviewAction(
  _prev: GoogleReplyState,
  formData: FormData,
): Promise<GoogleReplyState> {
  const access = await scopedAccess("manage_reputation");
  if (!access)
    return {
      ok: false,
      error: "You do not have permission to reply to reviews.",
    };
  if (!(await clientHasGrowthFeature(access.activeClientId, "reputation")))
    return { ok: false, error: FEATURE_UPSELL.reputation };
  const id = String(formData.get("reviewId") ?? "");
  const comment = String(formData.get("comment") ?? "");
  if (!UUID.test(id) || !comment.trim())
    return { ok: false, error: "Write a reply first." };
  try {
    const result = await replyToGoogleReview(
      access.activeClientId,
      id,
      comment,
    );
    if (!result.ok)
      return {
        ok: false,
        error:
          result.reason === "reply_unconfirmed"
            ? "Publication non confirmée. Synchronisez Google avant de renvoyer la réponse."
            : `Google n’a pas confirmé la réponse (${result.reason}).`,
      };
  } catch {
    return {
      ok: false,
      error:
        "Publication non confirmée. Vérifiez Google et actualisez les avis avant de renvoyer.",
    };
  }
  revalidatePath(REVIEWS_PATH);
  return { ok: true };
}

export type ReviewDraftState =
  { ok: null } | { ok: true; runId: string } | { ok: false; error: string };

/** Derive review content and workspace on the server; the browser supplies only a local record id. */
export async function requestReviewDraftAction(
  _previous: ReviewDraftState,
  formData: FormData,
): Promise<ReviewDraftState> {
  const access = await scopedAccess("manage_reputation");
  if (!access)
    return {
      ok: false,
      error: "You do not have permission to request a review draft.",
    };
  const id = String(formData.get("reviewId") ?? "");
  const origin = String(formData.get("origin") ?? "");
  if (!UUID.test(id) || !["feedback", "external", "listing"].includes(origin))
    return { ok: false, error: "Choose a review in this workspace." };
  const db = getPrisma();
  if (!db) return { ok: false, error: "The review database is unavailable." };
  try {
    const source =
      origin === "external"
        ? "google"
        : origin === "listing"
          ? "qmaps"
          : "takatak";
    const target = await resolveReviewTarget(
      db,
      access.activeClientId,
      source,
      id,
    );
    if (!target?.text.trim())
      return {
        ok: false,
        error:
          "This workspace review has no written content or is no longer available.",
      };
    const { requestAgentRun } = await import("@/lib/ai-agents/service");
    const result = await requestAgentRun(
      access.activeClientId,
      "review_responder",
      {
        trigger: "review_cockpit",
        context: {
          reviewResponseId: id,
          source: target.source,
          rating: target.rating ?? 0,
          feedback: target.text.slice(0, 2000),
          businessName: target.location.slice(0, 80),
          reviewWorkflowVersion: 2,
          reviewContentHash: target.fingerprint,
        },
      },
      access.profileId,
    );
    if (!result.ok)
      return {
        ok: false,
        error:
          result.error === "agent_disabled"
            ? "Enable Review Responder in the existing AI workforce first."
            : result.error === "plan_required"
              ? FEATURE_UPSELL.ai_autopilot
              : "A review draft is already queued or awaiting review.",
      };
    revalidatePath(REVIEWS_PATH);
    return { ok: true, runId: result.runId };
  } catch {
    return {
      ok: false,
      error: "The draft could not be queued. Nothing was published.",
    };
  }
}
