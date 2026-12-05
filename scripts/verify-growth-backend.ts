// Growth Suite backend integration checks against a real migrated database:
// review funnel end to end, tenant isolation, and AI credit ledger integrity
// (idempotency, no overdraft under concurrency, single refund).
//
// Requires DATABASE_URL pointing at a disposable, fully migrated database.
// Creates two synthetic clients and deletes them (cascade) at the end.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { disconnectPrisma, getPrisma } from "../src/lib/db/prisma";
import { debitCredits, getCreditSnapshot, grantCredits, refundDebit } from "../src/lib/ai-credits/ledger";
import {
  createReviewProfile,
  createReviewRequest,
  getPublicReviewPage,
  getReputationSnapshot,
  resolvePublicReviewDestination,
  setReviewProfileActive,
  submitPublicRating,
  updateFeedbackStatus,
} from "../src/lib/reputation/service";
import { parsePublicRatingInput, parseReviewProfileInput } from "../src/lib/reputation/validation";
import { decideReviewDraft, getReviewApprovals, saveReviewDraft } from "../src/lib/reputation/review-approval-service";
import { publishReviewRunReply } from "../src/lib/reputation/review-publisher";
import { generateReviewRunDraft } from "../src/lib/reputation/review-generation";
import { publishApprovedReviewDraft, type ReviewNativePublicationDependencies } from "../src/lib/reputation/review-native-publication";
import { resolveReviewTarget } from "../src/lib/reputation/review-target";
import { parseAudienceRule, parseCollectPayload } from "../src/lib/analytics/parse";
import {
  createAnalyticsSite,
  createAudience,
  dailyVisitorHash,
  deleteAudience,
  getAnalyticsSummary,
  listAudiencesWithReach,
  recordAnalyticsEvent,
  setAnalyticsSiteActive,
} from "../src/lib/analytics/service";
import {
  convertConversationToLead,
  createChatWidget,
  getConversationThread,
  getInboxSnapshot,
  publicWidget,
  setConversationStatus,
  staffReply,
  visitorMessages,
  visitorSend,
} from "../src/lib/chat/service";

import {
  cancelAgentRun,
  claimNextAgentRun,
  decideAgentRun,
  listAgentRuns,
  listAgentSettings,
  reportAgentRun,
  requestAgentRun,
  saveAgentSetting,
  scheduleDueAgentRuns,
  authorizeAgentRun,
} from "../src/lib/ai-agents/service";
import { applyAiCreditsStripeEvent } from "../src/lib/billing/ai-credits/stripe";
import {
  convertReviewResponseToLead,
  getReviewShowcase,
  recordRequestDelivery,
  setShowcaseHidden,
} from "../src/lib/reputation/service";
import { postAiReply } from "../src/lib/chat/service";
import { getGrowthReport } from "../src/lib/growth/report";
import { applyGrowthStripeEvent } from "../src/lib/billing/growth/stripe";
import { activeGrowthPlans, clientHasGrowthFeature } from "../src/lib/billing/growth/entitlements";
import { pkceChallenge } from "../src/lib/integrations/google-business/crypto";
import {
  completeGoogleBusinessConnect,
  disconnectGoogleBusiness,
  getGoogleBusinessSnapshot,
  replyToGoogleReview,
  startGoogleBusinessConnect,
  syncGoogleReviews,
  type FetchLike,
} from "../src/lib/integrations/google-business/service";
import { listGoogleLinkedSites } from "../src/lib/analytics/service";
import { linkVerifiedGoogleSources, verifySiteDomain, type OwnershipDeps } from "../src/lib/analytics/ownership";
import { verificationMetaTag, verificationTxtValue } from "../src/lib/analytics/verification";

const PHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
function hdrs(origin: string | null, ip = "203.0.113.7", ua = PHONE_UA, extra: Record<string, string> = {}): Headers {
  const h = new Headers({ "user-agent": ua, "x-forwarded-for": ip, ...extra });
  if (origin) h.set("origin", origin);
  return h;
}

function pass(label: string): void {
  console.log(`PASS  ${label}`);
}

function rating(raw: Record<string, unknown>) {
  const parsed = parsePublicRatingInput(raw);
  assert.ok(parsed.ok, "rating input parses");
  return parsed.value;
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (!url) {
    console.log("SKIP  DATABASE_URL not set — Growth Suite backend checks need a migrated database.");
    return;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to run against production.");

  const prisma = getPrisma();
  if (!prisma) throw new Error("Prisma is not available for DATABASE_URL.");
  const tag = `growth-qa-${randomUUID().slice(0, 8)}`;
  const a = await prisma.client.create({ data: { name: `${tag}-a` }, select: { id: true } });
  const b = await prisma.client.create({ data: { name: `${tag}-b` }, select: { id: true } });
  let reviewActorId: string | null = null;

  try {
    // ------------------------------------------------------------ reputation
    const brandB = await prisma.businessBrand.create({ data: { clientId: b.id, name: `${tag}-brand-b` }, select: { id: true } });
    const profileInput = parseReviewProfileInput({ name: "Garage Verdun", googlePlaceId: "ChIJN1t_tDeuEmsRUsoyG83frY4" });
    assert.ok(profileInput.ok);
    await assert.rejects(
      createReviewProfile(a.id, { ...profileInput.value, businessBrandId: brandB.id }),
      /brand_not_in_workspace/,
      "cannot attach another tenant's brand",
    );
    const profile = await createReviewProfile(a.id, profileInput.value);
    assert.match(profile.publicSlug, /^garage-verdun-[0-9a-f]{6}$/);
    pass("review page created with a public slug; cross-tenant brand rejected");

    assert.equal(await createReviewRequest(b.id, profile.id, { channel: "sms", recipientName: null }, null), null, "tenant B cannot create requests on A's page");
    const req = await createReviewRequest(a.id, profile.id, { channel: "sms", recipientName: "Marie" }, null);
    assert.ok(req);
    const page = await getPublicReviewPage(profile.publicSlug, req.token);
    assert.ok(page && page.requestToken === req.token && page.recipientName === "Marie" && page.hasGoogle);
    const stored = await prisma.reviewRequest.findFirstOrThrow({ where: { profileId: profile.id }, select: { status: true, tokenHash: true } });
    assert.equal(stored.status, "opened");
    assert.notEqual(stored.tokenHash, req.token, "raw token is never stored");
    pass("tracked request opens, stores only a token hash, and is tenant-scoped");

    const first = await submitPublicRating(profile.publicSlug, req.token, rating({ rating: "2", feedback: "Slow service", followUpConsent: "on", contactEmail: "marie@example.test" }));
    assert.ok(first.ok);
    const replay = await submitPublicRating(profile.publicSlug, req.token, rating({ rating: "5" }));
    assert.equal(replay.ok, false, "a request token can only be used once");
    const anon = await submitPublicRating(profile.publicSlug, null, rating({ rating: "5", contactEmail: "no-consent@example.test" }));
    assert.ok(anon.ok);
    const anonRow = await prisma.reviewResponse.findUniqueOrThrow({ where: { id: anon.responseId }, select: { contactEmail: true, requestId: true } });
    assert.equal(anonRow.contactEmail, null, "contact details dropped without consent");
    assert.equal(anonRow.requestId, null);
    pass("ratings saved; single-use tokens; contact kept only with consent");

    const dest = await resolvePublicReviewDestination(profile.publicSlug, anon.responseId, "google");
    assert.equal(dest, "https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4");
    assert.equal(await resolvePublicReviewDestination(profile.publicSlug, null, "facebook"), null, "no facebook link configured");
    pass("public review redirect is built server-side and click is recorded");

    assert.equal(await updateFeedbackStatus(b.id, first.responseId, "resolved", null), false, "tenant B cannot resolve A's feedback");
    assert.equal(await updateFeedbackStatus(a.id, first.responseId, "resolved", null), true);
    const snapA = await getReputationSnapshot(a.id);
    assert.equal(snapA.stats.responses, 2);
    assert.equal(snapA.stats.averageRating, 3.5);
    assert.equal(snapA.stats.rated, 1);
    assert.equal(snapA.stats.publicClicks, 1);
    assert.equal(snapA.stats.openFeedback, 0);
    const snapB = await getReputationSnapshot(b.id);
    assert.equal(snapB.profiles.length + snapB.responses.length + snapB.stats.requests, 0, "tenant B sees nothing of A");
    pass("dashboard snapshot is accurate and isolated per tenant");

    assert.equal(await setReviewProfileActive(b.id, profile.id, false), false);
    assert.equal(await setReviewProfileActive(a.id, profile.id, false), true);
    assert.equal(await getPublicReviewPage(profile.publicSlug, null), null, "paused page is hidden");
    pass("paused review page is unavailable to the public");

    await assert.rejects(
      prisma.reviewResponse.create({ data: { clientId: a.id, profileId: profile.id, rating: 9 } }),
      "database rejects out-of-range ratings",
    );
    pass("database check constraint enforces 1–5 ratings");

    // ---------------------------------------------------------------- credits
    assert.deepEqual(await debitCredits({ clientId: a.id, actionKey: "social_caption", idempotencyKey: "qa-debit-0" }), {
      ok: false,
      code: "insufficient_credits",
      balance: 0,
    });
    const grant = await grantCredits({ clientId: a.id, credits: 10, reason: "grant", idempotencyKey: "qa-grant-1" });
    assert.ok(grant.ok && grant.balance === 10);
    const grantAgain = await grantCredits({ clientId: a.id, credits: 10, reason: "grant", idempotencyKey: "qa-grant-1" });
    assert.ok(grantAgain.ok && grantAgain.replayed && grantAgain.balance === 10, "duplicate grant is a no-op");
    pass("grants are idempotent");

    assert.equal((await debitCredits({ clientId: a.id, actionKey: "made_up", idempotencyKey: "qa-x-1" })).ok, false, "unknown action rejected");
    assert.equal((await debitCredits({ clientId: a.id, actionKey: "image", units: 0, idempotencyKey: "qa-x-2" })).ok, false, "zero units rejected");

    // 10 credits; 8 concurrent debits of 2 credits (ad_copy_set) → exactly 5 succeed.
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, i) => debitCredits({ clientId: a.id, actionKey: "ad_copy_set", idempotencyKey: `qa-burst-${i}` })),
    );
    assert.equal(results.filter((r) => r.ok).length, 5);
    assert.equal(results.filter((r) => !r.ok && r.code === "insufficient_credits").length, 3);
    assert.equal((await getCreditSnapshot(a.id)).balance, 0, "balance never goes negative");
    pass("concurrent debits never overdraw the balance");

    const dupes = await Promise.all(
      Array.from({ length: 4 }, () => grantCredits({ clientId: a.id, credits: 7, reason: "purchase", idempotencyKey: "qa-race-1" })),
    );
    assert.ok(dupes.every((r) => r.ok));
    assert.equal((await getCreditSnapshot(a.id)).balance, 7, "same key raced 4× applies once");
    pass("idempotency holds under a concurrent race");

    const debit = await debitCredits({ clientId: a.id, actionKey: "image", idempotencyKey: "qa-img-1" });
    assert.ok(debit.ok && debit.balance === 3);
    assert.equal((await refundDebit({ clientId: b.id, debitIdempotencyKey: "qa-img-1" })).ok, false, "tenant B cannot refund A's debit");
    const refund = await refundDebit({ clientId: a.id, debitIdempotencyKey: "qa-img-1" });
    const refundAgain = await refundDebit({ clientId: a.id, debitIdempotencyKey: "qa-img-1" });
    assert.ok(refund.ok && !refund.replayed && refund.balance === 7);
    assert.ok(refundAgain.ok && refundAgain.replayed && refundAgain.balance === 7, "refund applies once");
    pass("refunds are tenant-scoped and apply exactly once");

    const conflict = await debitCredits({ clientId: b.id, actionKey: "image", idempotencyKey: "qa-img-1" });
    assert.deepEqual(conflict, { ok: false, code: "idempotency_conflict" }, "a key reused across tenants is refused");
    const ledger = await prisma.aiCreditEntry.findMany({ where: { clientId: a.id }, select: { delta: true } });
    assert.equal(ledger.reduce((sum, e) => sum + e.delta, 0), (await getCreditSnapshot(a.id)).balance, "ledger sums to balance");
    assert.equal((await getCreditSnapshot(b.id)).balance, 0);
    pass("ledger entries always sum to the balance; tenants never share credits");

    await assert.rejects(prisma.aiCreditAccount.update({ where: { clientId: a.id }, data: { balance: -1 } }), "database rejects negative balance");
    pass("database check constraint forbids negative balances");

    // --------------------------------------------------------------- analytics
    const site = await createAnalyticsSite(a.id, { name: "Garage site", domain: "https://www.garage-qa.ca/", businessBrandId: null });
    assert.ok(!("error" in site));
    const otherSite = await createAnalyticsSite(b.id, { name: "B site", domain: "b-qa.ca", businessBrandId: null });
    assert.ok(!("error" in otherSite));
    const pv = (path: string, extra: Record<string, unknown> = {}) =>
      parseCollectPayload({ k: site.publicKey, u: `https://garage-qa.ca${path}`, ...extra })!;

    assert.equal((await recordAnalyticsEvent(pv("/"), hdrs("https://evil.example"))).ok, false, "foreign origin rejected");
    assert.equal((await recordAnalyticsEvent(pv("/"), hdrs(null))).ok, false, "missing origin rejected");
    const spoofHost = parseCollectPayload({ k: site.publicKey, u: "https://evil.example/" })!;
    assert.equal((await recordAnalyticsEvent(spoofHost, hdrs("https://garage-qa.ca"))).ok, false, "page on another host rejected");
    assert.equal((await recordAnalyticsEvent(pv("/"), hdrs("https://garage-qa.ca", "1.1.1.1", "Googlebot/2.1 (+http://www.google.com/bot.html)"))).ok, false, "bot ignored");
    assert.equal((await recordAnalyticsEvent(pv("/"), hdrs("https://garage-qa.ca", "1.1.1.1", PHONE_UA, { "sec-gpc": "1" }))).ok, false, "GPC honoured");

    for (const ip of ["198.51.100.1", "198.51.100.1", "198.51.100.2"]) {
      assert.ok((await recordAnalyticsEvent(pv("/pricing?utm_campaign=fall"), hdrs("https://www.garage-qa.ca", ip, PHONE_UA, { "cf-ipcountry": "CA" }))).ok);
    }
    assert.ok((await recordAnalyticsEvent(pv("/"), hdrs("https://garage-qa.ca", "198.51.100.3"))).ok);
    const call = parseCollectPayload({ k: site.publicKey, t: "conversion", n: "call_click", u: "https://garage-qa.ca/contact" })!;
    assert.ok((await recordAnalyticsEvent(call, hdrs("https://garage-qa.ca", "198.51.100.1"))).ok);
    const storedEvent = await prisma.analyticsEvent.findFirstOrThrow({ where: { siteId: site.id }, select: { visitorHash: true, path: true } });
    assert.equal(storedEvent.visitorHash.length, 32);
    assert.ok(!storedEvent.visitorHash.includes("198.51"), "raw IP never stored");
    assert.notEqual(
      dailyVisitorHash(site.id, "198.51.100.1", PHONE_UA, new Date("2026-01-01T12:00:00Z")),
      dailyVisitorHash(site.id, "198.51.100.1", PHONE_UA, new Date("2026-01-02T12:00:00Z")),
      "visitor id rotates daily",
    );
    pass("collection: origin-locked, bots and GPC skipped, IPs never stored, ids rotate daily");

    const summary = await getAnalyticsSummary(a.id, { days: 7 });
    assert.equal(summary.totals.pageviews, 4);
    assert.equal(summary.totals.visitors, 3, "3 distinct visitors today");
    assert.equal(summary.totals.conversions, 1);
    assert.equal(summary.totals.convertingVisitors, 1);
    assert.ok(summary.totals.convertingVisitors <= summary.totals.visitors, "conversion rate can never exceed 100%");
    assert.deepEqual(summary.topPages[0], { label: "/pricing", count: 3 });
    assert.deepEqual(summary.campaigns[0], { label: "fall", count: 3 });
    assert.deepEqual(summary.countries[0], { label: "CA", count: 3 });
    assert.deepEqual(summary.conversions[0], { label: "call_click", count: 1 });
    assert.equal(summary.daily.length, 7);
    const bSummary = await getAnalyticsSummary(b.id, { days: 7 });
    assert.equal(bSummary.totals.pageviews + bSummary.audiences.length, 0, "tenant B sees no A traffic");
    assert.equal((await getAnalyticsSummary(b.id, { siteId: site.id })).selectedSiteId, null, "B cannot select A's site");
    pass("analytics summary is accurate and tenant-isolated");

    const rule = parseAudienceRule({ name: "Pricing viewers", pathPrefixes: "/pricing", lookbackDays: "30" });
    assert.ok(rule.ok);
    assert.ok("error" in (await createAudience(b.id, site.id, rule.value)), "B cannot build audiences on A's site");
    assert.ok(!("error" in (await createAudience(a.id, site.id, rule.value))));
    const pctRule = parseAudienceRule({ name: "Literal percent", pathPrefixes: "/pri%", lookbackDays: "30" });
    assert.ok(pctRule.ok);
    assert.ok(!("error" in (await createAudience(a.id, site.id, pctRule.value))));
    const withAudiences = await getAnalyticsSummary(a.id, { days: 7 });
    assert.equal(withAudiences.audiences.find((x) => x.name === "Pricing viewers")?.reach, 2);
    assert.equal(withAudiences.audiences.find((x) => x.name === "Literal percent")?.reach, 0, "LIKE wildcards are escaped");
    pass("retargeting audiences estimate reach and escape wildcards");

    // ------------------------------------------------------------------- chat
    const widget = await createChatWidget(a.id, { name: "Garage chat", domain: "garage-qa.ca", greeting: "Bonjour", accentColor: "#112233", whatsappNumber: "+1 514 555 0123", businessBrandId: null });
    assert.ok(!("error" in widget));
    assert.equal(await publicWidget(widget.publicKey, "https://evil.example"), null, "widget locked to its domain");
    const pw = await publicWidget(widget.publicKey, "https://garage-qa.ca");
    assert.ok(pw && pw.whatsappNumber === "15145550123");
    const firstChat = await visitorSend(pw, { visitorToken: null, body: "Avez-vous des pneus d'hiver ?", name: "Luc", email: "luc@example.test", phone: null, pageUrl: "https://garage-qa.ca/" });
    assert.ok(!("error" in firstChat));
    const conv = await prisma.chatConversation.findFirstOrThrow({ where: { widgetId: pw.id }, select: { id: true, visitorTokenHash: true, unreadForStaff: true } });
    assert.notEqual(conv.visitorTokenHash, firstChat.visitorToken, "visitor token stored only as a hash");
    assert.equal(conv.unreadForStaff, 1);
    const again = await visitorSend(pw, { visitorToken: firstChat.visitorToken, body: "Pour une Civic 2019", name: null, email: null, phone: null, pageUrl: null });
    assert.ok(!("error" in again));
    assert.equal(await prisma.chatConversation.count({ where: { widgetId: pw.id } }), 1, "token continues the same conversation");
    pass("visitors chat on the right domain; token stored hashed and continues the thread");

    assert.equal(await staffReply(b.id, conv.id, "hijack", null), false, "B cannot reply in A's conversation");
    assert.equal(await getConversationThread(b.id, conv.id), null, "B cannot read A's conversation");
    assert.equal(await staffReply(a.id, conv.id, "Oui ! Passez nous voir.", null), true);
    const visible = await visitorMessages(pw, firstChat.visitorToken, null);
    assert.ok(visible && visible.messages.length === 3 && visible.messages[2].sender === "staff");
    const newer = await visitorMessages(pw, firstChat.visitorToken, visible.messages[1].createdAt);
    assert.equal(newer?.messages.length, 1, "polling with after= returns only new messages");
    assert.equal(await visitorMessages(pw, "x".repeat(43), null), null, "unknown token reads nothing");
    const thread = await getConversationThread(a.id, conv.id);
    assert.equal(thread?.messages.length, 3);
    assert.equal((await prisma.chatConversation.findUniqueOrThrow({ where: { id: conv.id } })).unreadForStaff, 0, "opening marks read");
    pass("staff replies reach the visitor; threads are tenant-isolated");

    const inbox = await getInboxSnapshot(a.id);
    assert.equal(inbox.totals.open, 1);
    assert.equal((await getInboxSnapshot(b.id)).conversations.length, 0);
    const lead1 = await convertConversationToLead(a.id, conv.id);
    const lead2 = await convertConversationToLead(a.id, conv.id);
    assert.ok(lead1 && lead2 && lead1.leadId === lead2.leadId, "lead hand-off happens once");
    assert.equal(await convertConversationToLead(b.id, conv.id), null);
    const lead = await prisma.lead.findUniqueOrThrow({ where: { id: lead1.leadId }, select: { clientId: true, name: true, email: true, message: true } });
    assert.equal(lead.clientId, a.id);
    assert.equal(lead.name, "Luc");
    assert.ok(lead.message?.includes("pneus d'hiver"));
    pass("conversation converts into a real lead exactly once");

    assert.equal(await setConversationStatus(b.id, conv.id, "closed"), false);
    assert.equal(await setConversationStatus(a.id, conv.id, "closed"), true);
    const afterClose = await visitorSend(pw, { visitorToken: firstChat.visitorToken, body: "Allo?", name: null, email: null, phone: null, pageUrl: null });
    assert.deepEqual(afterClose, { error: "closed" });
    assert.equal(await staffReply(a.id, conv.id, "late", null), false, "no replies on closed threads");
    pass("closed conversations accept no new messages");

    await assert.rejects(
      prisma.chatMessage.create({ data: { conversationId: conv.id, clientId: a.id, sender: "visitor", body: "" } }),
      "database rejects empty chat messages",
    );
    pass("database check constraint rejects empty messages");

    // ------------------------------------------------------- delivery tracking
    const reqForDelivery = await createReviewRequest(a.id, (await createReviewProfile(a.id, profileInput.value)).id, { channel: "sms", recipientName: "Ana" }, null);
    assert.ok(reqForDelivery && reqForDelivery.requestId);
    await recordRequestDelivery(b.id, reqForDelivery.requestId, { status: "sent", providerMessageId: "SMx", recipientMasked: "•••9999" });
    await recordRequestDelivery(a.id, reqForDelivery.requestId, { status: "sent", providerMessageId: "SM123", recipientMasked: "•••0123" });
    const delivered = await prisma.reviewRequest.findUniqueOrThrow({ where: { id: reqForDelivery.requestId } });
    assert.equal(delivered.deliveryStatus, "sent");
    assert.equal(delivered.recipientMasked, "•••0123", "tenant B could not overwrite; only masked digits stored");
    assert.ok(delivered.sentAt);
    pass("automatic sends record a masked recipient and provider id, tenant-scoped");

    // ----------------------------------------------------- card credit purchase
    const purchaseEvent = (amount: number) =>
      ({
        type: "checkout.session.completed",
        data: {
          object: {
            id: `cs_qa_${amount}`,
            mode: "payment",
            payment_status: "paid",
            currency: "cad",
            amount_total: amount,
            client_reference_id: b.id,
            metadata: { billingDomain: "ai_credits", clientId: b.id, packKey: "starter", credits: "100" },
          },
        },
      }) as unknown as Parameters<typeof applyAiCreditsStripeEvent>[0];
    assert.equal((await applyAiCreditsStripeEvent(purchaseEvent(1))).applied, false, "tampered amount grants nothing");
    const bought = await applyAiCreditsStripeEvent(purchaseEvent(1500));
    const replayed = await applyAiCreditsStripeEvent(purchaseEvent(1500));
    assert.ok(bought.applied && replayed.applied);
    assert.equal((await getCreditSnapshot(b.id)).balance, 100, "Stripe retrying the webhook never double-credits");
    pass("card purchases credit the right workspace exactly once");

    // ------------------------------------------------------------- AI agents
    // The gateway queue is global, so these checks need a database with no other runnable runs.
    const foreignRunnable = await prisma.aiAgentRun.count({ where: { status: { in: ["queued", "approved", "running", "executing"] } } });
    assert.equal(foreignRunnable, 0, "agent queue checks need a disposable database with an empty queue (refusing to touch existing runs)");
    assert.deepEqual(await requestAgentRun(a.id, "nope", {}, null), { ok: false, error: "unknown_agent" });
    assert.deepEqual(await requestAgentRun(a.id, "social_autopilot", {}, null), { ok: false, error: "agent_disabled" });
    await saveAgentSetting(a.id, "social_autopilot", { enabled: true, requireApproval: true, instructions: "Ton chaleureux" });
    await saveAgentSetting(a.id, "ads_optimizer", { enabled: true, requireApproval: false, instructions: null });
    const settings = await listAgentSettings(a.id);
    assert.equal(settings.find((x) => x.key === "ads_optimizer")?.requireApproval, true, "spending agents always need approval");
    assert.equal((await listAgentSettings(b.id)).every((x) => !x.enabled), true, "settings are per workspace");
    const runReq = await requestAgentRun(a.id, "social_autopilot", { brief: "Pneus d'hiver" }, null);
    assert.ok(runReq.ok);
    assert.deepEqual(await requestAgentRun(a.id, "social_autopilot", {}, null), { ok: false, error: "already_pending" });
    pass("agents run only when enabled, one pending run at a time, approval locked for spending agents");

    const claims = await Promise.all(Array.from({ length: 5 }, () => claimNextAgentRun()));
    const won = claims.filter(Boolean);
    assert.equal(won.length, 1, "five concurrent workers, exactly one claim");
    const claimed = won[0]!;
    assert.equal(claimed.phase, "generate");
    assert.equal(claimed.instructions, "Ton chaleureux");
    assert.deepEqual(claimed.input, { brief: "Pneus d'hiver" });
    pass("concurrent gateway workers never double-claim a run");

    assert.deepEqual(await reportAgentRun(claimed.runId, { succeeded: true, output: { x: "y".repeat(70_000) } }), { ok: false, code: "invalid_request" });
    const generated = await reportAgentRun(claimed.runId, { succeeded: true, output: { summary: "7 posts", preview: "Lundi: …" }, creditsDebited: 21 });
    assert.deepEqual(generated, { ok: true, status: "awaiting_approval" });
    assert.deepEqual(await reportAgentRun(claimed.runId, { succeeded: true }), { ok: false, code: "not_claimed" }, "cannot report twice");
    assert.equal(await claimNextAgentRun(), null, "nothing runnable while awaiting approval");
    assert.equal(await decideAgentRun(b.id, claimed.runId, true, null), false, "tenant B cannot approve A's run");
    assert.equal(await decideAgentRun(a.id, claimed.runId, true, null), true);
    const exec = await claimNextAgentRun();
    assert.ok(exec && exec.runId === claimed.runId && exec.phase === "execute" && (exec.output as { summary?: string })?.summary === "7 posts");
    assert.deepEqual(await reportAgentRun(exec.runId, { succeeded: true, creditsDebited: 0 }), { ok: true, status: "completed" });
    const runs = await listAgentRuns(a.id);
    assert.equal(runs[0].status, "completed");
    assert.equal(runs[0].creditsDebited, 21);
    assert.equal((await listAgentRuns(b.id)).length, 0);
    pass("generate → approve → execute → completed, approval required and tenant-scoped");

    const r2 = await requestAgentRun(a.id, "social_autopilot", {}, null);
    assert.ok(r2.ok);
    const c2 = await claimNextAgentRun();
    assert.ok(c2);
    assert.equal(await claimNextAgentRun(new Date(Date.now() + 10 * 60_000)), null, "a live claim is not stolen");
    const reclaimed = await claimNextAgentRun(new Date(Date.now() + 31 * 60_000));
    assert.equal(reclaimed?.runId, c2.runId, "a run abandoned for 30 min is re-queued and re-claimed");
    assert.deepEqual(await reportAgentRun(c2.runId, { succeeded: false, output: null, error: "model timeout" }), { ok: true, status: "failed" }, "a null output is stored, not rejected");
    const r3 = await requestAgentRun(a.id, "social_autopilot", {}, null);
    assert.ok(r3.ok);
    assert.equal(await cancelAgentRun(b.id, r3.runId), false);
    assert.equal(await cancelAgentRun(a.id, r3.runId), true);
    assert.equal(await claimNextAgentRun(), null, "canceled runs are never claimed");
    const r4 = await requestAgentRun(a.id, "social_autopilot", {}, null);
    assert.ok(r4.ok);
    const g4 = await claimNextAgentRun();
    assert.equal(g4?.phase, "generate");
    assert.deepEqual(await reportAgentRun(g4!.runId, { succeeded: true, output: { summary: "draft" } }), { ok: true, status: "awaiting_approval" });
    assert.equal(await decideAgentRun(a.id, g4!.runId, true, null), true);
    assert.equal((await claimNextAgentRun())?.phase, "execute");
    assert.equal(await claimNextAgentRun(new Date(Date.now() + 31 * 60_000)), null, "an interrupted execute phase is never re-run automatically");
    const interrupted = await prisma.aiAgentRun.findUniqueOrThrow({ where: { id: g4!.runId }, select: { status: true, error: true } });
    assert.equal(interrupted.status, "failed");
    assert.match(interrupted.error ?? "", /^execution_interrupted/);
    pass("stale runs recover, failures are recorded, cancel works and is tenant-scoped");

    // ------------------------------------------------------ autopilot + triggers
    await prisma.client.update({ where: { id: b.id }, data: { timezone: "America/Toronto" } });
    const saveAt = new Date("2026-10-05T15:20:00Z"); // Monday 11:20 EDT
    await saveAgentSetting(b.id, "social_autopilot", { enabled: true, requireApproval: true, instructions: null, schedule: { schedule: "weekly", weekday: 1, hour: 8 } }, saveAt);
    assert.deepEqual(await scheduleDueAgentRuns(saveAt), { checked: 1, queued: 0, skipped: 0, failed: 0 }, "saving never fires a slot that already passed");
    const nextMonday = new Date("2026-10-12T12:05:00Z"); // Monday 08:05 EDT
    // Inject an enqueue failure only on the disposable loopback database.
    if (["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname)) {
      const where = { clientId_agentKey: { clientId: b.id, agentKey: "social_autopilot" } };
      const before = await prisma.aiAgentSetting.findUniqueOrThrow({ where });
      await prisma.$executeRaw`
        ALTER TABLE "ai_agent_runs" ADD CONSTRAINT "qa_reject_scheduled_agent_run"
        CHECK ("trigger" <> 'schedule' OR "input"->>'scheduledFor' IS DISTINCT FROM '2026-10-12T12:00:00.000Z') NOT VALID
      `;
      try {
        assert.deepEqual(await scheduleDueAgentRuns(nextMonday), { checked: 1, queued: 0, skipped: 0, failed: 1 });
        const after = await prisma.aiAgentSetting.findUniqueOrThrow({ where });
        assert.deepEqual(after.lastScheduledFor, before.lastScheduledFor, "failed enqueue must roll back the claim");
      } finally {
        await prisma.$executeRaw`ALTER TABLE "ai_agent_runs" DROP CONSTRAINT "qa_reject_scheduled_agent_run"`;
      }
      pass("a scheduled enqueue failure leaves the same slot due for the next pass");
    }
    const sweeps = await Promise.all([scheduleDueAgentRuns(nextMonday), scheduleDueAgentRuns(nextMonday), scheduleDueAgentRuns(nextMonday)]);
    assert.equal(sweeps.reduce((n, r) => n + r.queued, 0), 1, "three overlapping cron ticks enqueue the slot once");
    assert.equal((await scheduleDueAgentRuns(new Date("2026-10-12T13:05:00Z"))).queued, 0, "same slot never re-fires");
    const scheduledRun = await prisma.aiAgentRun.findFirstOrThrow({ where: { clientId: b.id, agentKey: "social_autopilot" } });
    assert.equal(scheduledRun.trigger, "schedule");
    assert.deepEqual(scheduledRun.input, { scheduledFor: "2026-10-12T12:00:00.000Z" });
    pass("weekly autopilot fires once per slot in the client's time zone, safe under overlapping cron ticks");

    const bProfileInput = parseReviewProfileInput({ name: "B Shop", googlePlaceId: "ChIJN1t_tDeuEmsRUsoyG83frY4" });
    assert.ok(bProfileInput.ok);
    const bProfile = await createReviewProfile(b.id, bProfileInput.value);
    const happy = await submitPublicRating(bProfile.publicSlug, null, rating({ rating: "5" }));
    assert.ok(happy.ok);
    assert.equal(await prisma.aiAgentRun.count({ where: { clientId: b.id, agentKey: "review_responder" } }), 0, "no trigger when the responder is off");
    await saveAgentSetting(b.id, "review_responder", { enabled: true, requireApproval: true, instructions: null });
    const low1 = await submitPublicRating(bProfile.publicSlug, null, rating({ rating: "2", feedback: "Trop cher", followUpConsent: "on", contactEmail: "c@example.test", contactName: "Chloé" }));
    const low2 = await submitPublicRating(bProfile.publicSlug, null, rating({ rating: "1", feedback: "Fermé à l'heure annoncée" }));
    const good = await submitPublicRating(bProfile.publicSlug, null, rating({ rating: "4" }));
    assert.ok(low1.ok && low2.ok && good.ok);
    const responderRuns = await prisma.aiAgentRun.findMany({ where: { clientId: b.id, agentKey: "review_responder" }, orderBy: { createdAt: "asc" } });
    assert.equal(responderRuns.length, 2, "each low rating queues a draft reply; 4–5★ do not");
    const lowTarget = await resolveReviewTarget(prisma, b.id, "takatak", low1.responseId);
    assert.ok(lowTarget, "the queued draft refers to an owned canonical source review");
    assert.deepEqual(responderRuns[0].input, {
      reviewResponseId: low1.responseId, rating: 2, feedback: "Trop cher", businessName: "B Shop",
      source: "takatak", reviewWorkflowVersion: 2, reviewContentHash: lowTarget.fingerprint,
    });
    assert.equal(responderRuns[0].trigger, "low_rating");
    pass("1–3★ ratings automatically queue the Review Responder");

    assert.equal(await convertReviewResponseToLead(b.id, low2.responseId), null, "no lead without the customer's consent");
    assert.equal(await convertReviewResponseToLead(a.id, low1.responseId), null, "tenant A cannot convert B's feedback");
    const reviewLead1 = await convertReviewResponseToLead(b.id, low1.responseId);
    const reviewLead2 = await convertReviewResponseToLead(b.id, low1.responseId);
    assert.ok(reviewLead1 && reviewLead2 && reviewLead1.leadId === reviewLead2.leadId);
    const reviewLead = await prisma.lead.findUniqueOrThrow({ where: { id: reviewLead1.leadId }, select: { clientId: true, name: true, email: true, priority: true, message: true } });
    assert.deepEqual(
      { clientId: reviewLead.clientId, name: reviewLead.name, email: reviewLead.email, priority: reviewLead.priority },
      { clientId: b.id, name: "Chloé", email: "c@example.test", priority: "high" },
    );
    assert.ok(reviewLead.message?.includes("Trop cher"));
    pass("consented review follow-ups become exactly one high-priority lead");

    // ---------------------------------------------------------------- showcase
    const showProfileInput = parseReviewProfileInput({ name: "Showcase Shop", googlePlaceId: "ChIJN1t_tDeuEmsRUsoyG83frY4" });
    assert.ok(showProfileInput.ok);
    const showProfile = await createReviewProfile(b.id, showProfileInput.value);
    const featuredA = await submitPublicRating(showProfile.publicSlug, null, rating({ rating: "5", feedback: "Excellent travail", publishConsent: "on", followUpConsent: "on", contactName: "Marie-Ève Tremblay", contactEmail: "m@example.test" }));
    const featuredB = await submitPublicRating(showProfile.publicSlug, null, rating({ rating: "4", feedback: "Rapide et honnête", publishConsent: "on" }));
    await submitPublicRating(showProfile.publicSlug, null, rating({ rating: "5", feedback: "Pas d'accord pour publier" }));
    await submitPublicRating(showProfile.publicSlug, null, rating({ rating: "2", feedback: "Déçu", publishConsent: "on" }));
    assert.ok(featuredA.ok && featuredB.ok);
    const showcase = await getReviewShowcase(showProfile.publicSlug);
    assert.ok(showcase);
    assert.equal(showcase.ratingCount, 4, "average covers every rating, including the low one");
    assert.equal(showcase.averageRating, 4);
    assert.deepEqual(showcase.reviews.map((r) => r.text).sort(), ["Excellent travail", "Rapide et honnête"]);
    assert.equal(showcase.reviews.find((r) => r.text === "Excellent travail")?.firstName, "Marie-Ève", "first name only");
    assert.ok(!JSON.stringify(showcase).includes("m@example.test"), "no contact details leak");
    assert.equal(await setShowcaseHidden(a.id, featuredA.responseId, true), false, "tenant A cannot hide B's review");
    assert.equal(await setShowcaseHidden(b.id, featuredA.responseId, true), true);
    assert.equal((await getReviewShowcase(showProfile.publicSlug))?.reviews.length, 1, "owner can hide a featured review");
    pass("showcase lists only consented 4–5★ comments (first name), honest average, owner can hide");

    // ------------------------------------------------------------ chat concierge
    const cWidget = await createChatWidget(b.id, { name: "B chat", domain: "b-qa.ca", greeting: null, accentColor: "#123456", whatsappNumber: null, businessBrandId: null });
    assert.ok(!("error" in cWidget));
    const cpw = await publicWidget(cWidget.publicKey, "https://b-qa.ca");
    assert.ok(cpw);
    const before = await prisma.aiAgentRun.count({ where: { clientId: b.id, agentKey: "chat_concierge" } });
    const vc1 = await visitorSend(cpw, { visitorToken: null, body: "Bonjour, vos heures?", name: null, email: null, phone: null, pageUrl: null });
    assert.ok(!("error" in vc1));
    assert.equal(await prisma.aiAgentRun.count({ where: { clientId: b.id, agentKey: "chat_concierge" } }), before, "no run while the concierge is off");
    await saveAgentSetting(b.id, "chat_concierge", { enabled: true, requireApproval: true, instructions: "Heures: 8h-17h" });
    const vc2 = await visitorSend(cpw, { visitorToken: vc1.visitorToken, body: "Et le samedi?", name: null, email: null, phone: null, pageUrl: null });
    const vc3 = await visitorSend(cpw, { visitorToken: vc1.visitorToken, body: "Allo?", name: null, email: null, phone: null, pageUrl: null });
    assert.ok(!("error" in vc2) && !("error" in vc3));
    const conciergeRuns = await prisma.aiAgentRun.findMany({ where: { clientId: b.id, agentKey: "chat_concierge" } });
    assert.equal(conciergeRuns.length, 1, "one pending concierge run per conversation");
    const concierge = conciergeRuns[0];
    await prisma.aiAgentRun.updateMany({ where: { status: { in: ["queued", "approved"] }, NOT: { id: concierge.id } }, data: { status: "canceled" } });
    const cClaim = await claimNextAgentRun();
    assert.equal(cClaim?.runId, concierge.id);
    const authGenerate = await authorizeAgentRun(concierge.id, "chat_concierge");
    assert.ok(authGenerate.ok && authGenerate.run.canAct === false, "approval on: cannot post while generating");
    assert.equal((await authorizeAgentRun(concierge.id, "review_responder")).ok, false, "run authority is agent-specific");
    await reportAgentRun(concierge.id, { succeeded: true, output: { reply: "Samedi 9h-13h !", preview: "Samedi 9h-13h !" } });
    assert.equal((await authorizeAgentRun(concierge.id, "chat_concierge")).ok, false, "no authority while awaiting approval");
    assert.equal(await decideAgentRun(b.id, concierge.id, true, null), true);
    const cExec = await claimNextAgentRun();
    assert.equal(cExec?.phase, "execute");
    const authExec = await authorizeAgentRun(concierge.id, "chat_concierge");
    assert.ok(authExec.ok && authExec.run.canAct);
    const convId = String(authExec.run.input.conversationId);
    assert.equal(await postAiReply(a.id, convId, "spoof"), false, "AI cannot post into another tenant's conversation");
    assert.equal(await postAiReply(b.id, convId, "Samedi 9h-13h !"), true);
    const seen = await visitorMessages(cpw, vc1.visitorToken, null);
    assert.equal(seen?.messages.at(-1)?.sender, "ai");
    assert.equal(seen?.messages.at(-1)?.body, "Samedi 9h-13h !");
    await reportAgentRun(concierge.id, { succeeded: true });
    pass("Chat Concierge: one run per conversation, posts only after approval, tenant-locked");

    await saveAgentSetting(b.id, "chat_concierge", { enabled: true, requireApproval: false, instructions: null });
    const vc4 = await visitorSend(cpw, { visitorToken: vc1.visitorToken, body: "Merci!", name: null, email: null, phone: null, pageUrl: null });
    assert.ok(!("error" in vc4));
    const fastClaim = await claimNextAgentRun();
    assert.ok(fastClaim && fastClaim.agentKey === "chat_concierge");
    const fastAuth = await authorizeAgentRun(fastClaim.runId, "chat_concierge");
    assert.ok(fastAuth.ok && fastAuth.run.canAct, "approval off: the concierge may answer immediately");
    await reportAgentRun(fastClaim.runId, { succeeded: true });
    pass("with approval turned off, the concierge answers in real time");

    // ------------------------------------------------- review responder drafts
    const draftTarget = await submitPublicRating(showProfile.publicSlug, null, rating({ rating: "1", feedback: "Attente trop longue" }));
    assert.ok(draftTarget.ok);
    const responderRun = await prisma.aiAgentRun.findFirstOrThrow({
      where: { clientId: b.id, agentKey: "review_responder", input: { path: ["reviewResponseId"], equals: draftTarget.responseId } },
    });
    await prisma.aiAgentRun.updateMany({ where: { status: { in: ["queued", "approved"] }, NOT: { id: responderRun.id } }, data: { status: "canceled" } });
    const rClaim = await claimNextAgentRun();
    assert.equal(rClaim?.runId, responderRun.id);
    await reportAgentRun(responderRun.id, { succeeded: true, output: { reply: "Nous sommes désolés de l'attente…" } });
    const withDraft = await getReputationSnapshot(b.id);
    assert.equal(withDraft.responses.find((r) => r.id === draftTarget.responseId)?.aiDraft?.text, "Nous sommes désolés de l'attente…");
    assert.equal(withDraft.responses.find((r) => r.id === draftTarget.responseId)?.aiDraft?.status, "awaiting_approval");
    pass("Review Responder drafts appear next to the review in the inbox");

    // ----------------------------------------------------------- monthly report
    const c = await prisma.client.create({ data: { name: `${tag}-c` }, select: { id: true } });
    try {
      const cSite = await createAnalyticsSite(c.id, { name: "C site", domain: "c-qa.ca", businessBrandId: null });
      assert.ok(!("error" in cSite));
      const ev = (when: string, type: "pageview" | "conversion", visitor: string, path = "/", name: string | null = null, referrerHost: string | null = null) => ({
        siteId: cSite.id, clientId: c.id, type, name, path, referrerHost, visitorHash: visitor, occurredAt: new Date(when),
      });
      await prisma.analyticsEvent.createMany({
        data: [
          ev("2026-09-10T15:00:00Z", "pageview", "v1"),
          ev("2026-09-11T15:00:00Z", "pageview", "v2"),
          ev("2026-10-02T15:00:00Z", "pageview", "v1", "/prix", null, "google.com"),
          ev("2026-10-02T16:00:00Z", "pageview", "v1", "/prix", null, "google.com"),
          ev("2026-10-03T15:00:00Z", "pageview", "v1", "/"),
          ev("2026-10-03T15:30:00Z", "pageview", "v3", "/prix", null, "facebook.com"),
          ev("2026-10-03T15:31:00Z", "conversion", "v3", "/contact", "call_click"),
          ev("2026-11-01T00:00:00Z", "pageview", "v9"),
        ],
      });
      const cProfileInput = parseReviewProfileInput({ name: "C Shop", googlePlaceId: "ChIJN1t_tDeuEmsRUsoyG83frY4" });
      assert.ok(cProfileInput.ok);
      const cProfile = await createReviewProfile(c.id, cProfileInput.value);
      await prisma.reviewResponse.createMany({
        data: [
          { clientId: c.id, profileId: cProfile.id, rating: 5, createdAt: new Date("2026-10-05T12:00:00Z"), publicLinkClickedAt: new Date("2026-10-05T12:01:00Z") },
          { clientId: c.id, profileId: cProfile.id, rating: 4, createdAt: new Date("2026-10-06T12:00:00Z") },
          { clientId: c.id, profileId: cProfile.id, rating: 1, createdAt: new Date("2026-09-06T12:00:00Z") },
        ],
      });
      await prisma.lead.create({ data: { clientId: c.id, name: "Oct lead", createdAt: new Date("2026-10-07T12:00:00Z") } });
      const report = await getGrowthReport(c.id, "2026-10");
      assert.ok(report);
      assert.deepEqual(
        {
          pageviews: report.current.pageviews,
          visits: report.current.visits,
          conversions: report.current.conversions,
          ratings: report.current.ratings,
          avg: report.current.averageRating,
          clicks: report.current.publicReviewClicks,
          leads: report.current.leads,
        },
        { pageviews: 4, visits: 3, conversions: 1, ratings: 2, avg: 4.5, clicks: 1, leads: 1 },
        "October numbers: month boundaries respected (Sept and Nov excluded); visits = unique visitor-days",
      );
      assert.equal(report.previous.pageviews, 2);
      assert.equal(report.previous.ratings, 1);
      assert.deepEqual(report.topPages[0], { label: "/prix", count: 3 });
      assert.deepEqual(report.topSources[0], { label: "google.com", count: 2 });
      assert.deepEqual(report.conversionsByType, [{ label: "call_click", count: 1 }]);
      assert.ok(report.highlights.some((h) => h.includes("en hausse de 50 %")), "visits 2 → 3 is +50%");
      assert.equal((await getGrowthReport(c.id, "2026-12"))?.current.pageviews, 0);
      pass("monthly growth report is exact, month-bounded and compared with the previous month");

      // Ownership: the shared service account must never read a property the
      // workspace has not proven it owns.
      const cRow = await prisma.analyticsSite.findUniqueOrThrow({ where: { id: cSite.id }, select: { verificationToken: true } });
      const aRow = await prisma.analyticsSite.findUniqueOrThrow({ where: { id: site.id }, select: { verificationToken: true } });
      assert.match(cRow.verificationToken, /^[0-9a-f]{32}$/);
      assert.notEqual(cRow.verificationToken, aRow.verificationToken, "each site has its own token");
      const dnsRecords: Record<string, string[][]> = {};
      const pages: Record<string, { finalUrl: URL; status: number; body: string }> = {};
      const ga4Streams: Record<string, string[]> = { "123456789": ["www.c-qa.ca"], "987654321": ["b-qa.ca"] };
      const deps: OwnershipDeps = {
        resolveTxt: async (host) => {
          if (!dnsRecords[host]) throw Object.assign(new Error("ENODATA"), { code: "ENODATA" });
          return dnsRecords[host];
        },
        fetchPage: async (url) => pages[url] ?? null,
        ga4WebStreamHosts: async (id) => (ga4Streams[id] ? { ok: true, data: ga4Streams[id] } : { ok: false, reason: "access_denied" }),
        now: () => new Date("2026-10-07T12:00:00Z"),
      };

      const unverified = await linkVerifiedGoogleSources(c.id, cSite.id, { ga4PropertyId: null, searchConsoleProperty: "sc-domain:c-qa.ca" }, deps);
      assert.equal(unverified.ok, false, "linking needs a verified domain");
      await assert.rejects(
        prisma.analyticsSite.update({ where: { id: cSite.id }, data: { searchConsoleProperty: "sc-domain:c-qa.ca" } }),
        "database rejects Google links on unverified sites",
      );

      assert.equal((await verifySiteDomain(c.id, cSite.id, deps)).ok, false, "no token published yet");
      dnsRecords["c-qa.ca"] = [[verificationTxtValue(aRow.verificationToken)]];
      assert.equal((await verifySiteDomain(c.id, cSite.id, deps)).ok, false, "another site's token does not verify");
      pages["https://c-qa.ca/"] = { finalUrl: new URL("https://evil-qa.ca/"), status: 200, body: `<html><head>${verificationMetaTag(cRow.verificationToken)}</head></html>` };
      assert.equal((await verifySiteDomain(c.id, cSite.id, deps)).ok, false, "meta tag served from another host after redirects does not verify");
      pages["https://www.c-qa.ca/"] = { finalUrl: new URL("https://www.c-qa.ca/"), status: 200, body: `<html><head></head><body>${verificationMetaTag(cRow.verificationToken)}</body></html>` };
      assert.equal((await verifySiteDomain(c.id, cSite.id, deps)).ok, false, "meta tag in the page body does not verify");
      assert.equal((await verifySiteDomain(a.id, cSite.id, deps)).ok, false, "cannot verify another tenant's site");
      pages["https://www.c-qa.ca/"] = { finalUrl: new URL("https://www.c-qa.ca/"), status: 200, body: `<html><head>${verificationMetaTag(cRow.verificationToken)}</head><body></body></html>` };
      assert.deepEqual(await verifySiteDomain(c.id, cSite.id, deps), { ok: true, method: "meta" });
      dnsRecords["c-qa.ca"] = [["v=spf1 -all"], [verificationTxtValue(cRow.verificationToken).slice(0, 20), verificationTxtValue(cRow.verificationToken).slice(20)]];
      assert.deepEqual(await verifySiteDomain(c.id, cSite.id, deps), { ok: true, method: "dns" }, "chunked TXT records verify");

      assert.equal((await linkVerifiedGoogleSources(a.id, cSite.id, { ga4PropertyId: "123456789", searchConsoleProperty: null }, deps)).ok, false, "cannot link another tenant's site");
      assert.equal((await linkVerifiedGoogleSources(c.id, cSite.id, { ga4PropertyId: null, searchConsoleProperty: "sc-domain:b-qa.ca" }, deps)).ok, false, "Search Console property of another domain is rejected");
      assert.equal((await linkVerifiedGoogleSources(c.id, cSite.id, { ga4PropertyId: null, searchConsoleProperty: "https://shop.c-qa.ca/" }, deps)).ok, false, "other subdomains are rejected");
      assert.equal((await linkVerifiedGoogleSources(c.id, cSite.id, { ga4PropertyId: "987654321", searchConsoleProperty: null }, deps)).ok, false, "GA4 property streaming another domain is rejected");
      assert.equal((await linkVerifiedGoogleSources(c.id, cSite.id, { ga4PropertyId: "555555555", searchConsoleProperty: null }, deps)).ok, false, "GA4 property the service account cannot read is rejected");
      assert.equal((await linkVerifiedGoogleSources(a.id, site.id, { ga4PropertyId: null, searchConsoleProperty: "sc-domain:c-qa.ca" }, deps)).ok, false, "a verified neighbour does not unlock an unverified site");
      assert.deepEqual(await linkVerifiedGoogleSources(c.id, cSite.id, { ga4PropertyId: "123456789", searchConsoleProperty: "sc-domain:c-qa.ca" }, deps), { ok: true });
      assert.deepEqual((await listGoogleLinkedSites(c.id)).map((x) => [x.ga4PropertyId, x.searchConsoleProperty]), [["123456789", "sc-domain:c-qa.ca"]]);
      assert.deepEqual(await listGoogleLinkedSites(a.id), [], "unverified tenant sees no Google links");
      await assert.rejects(
        prisma.analyticsSite.update({ where: { id: cSite.id }, data: { ga4PropertyId: "G-NOTNUMERIC" } }),
        "database rejects malformed GA4 property ids",
      );
      // A link that drifted off the domain (e.g. edited in the database) is ignored at read time.
      await prisma.analyticsSite.update({ where: { id: cSite.id }, data: { searchConsoleProperty: "sc-domain:b-qa.ca" } });
      assert.equal((await listGoogleLinkedSites(c.id))[0].searchConsoleProperty, null);
      assert.equal((await getAnalyticsSummary(c.id)).sites.find((x) => x.id === cSite.id)?.searchConsoleProperty, null);
      assert.deepEqual(await linkVerifiedGoogleSources(c.id, cSite.id, { ga4PropertyId: null, searchConsoleProperty: null }, deps), { ok: true }, "links can be cleared");
      pass("Google data sources link only to verified websites and only for their own domain");

      const [allowedBrand, otherBrand] = await Promise.all([
        prisma.businessBrand.create({ data: { clientId: c.id, name: `${tag}-analytics-allowed` } }),
        prisma.businessBrand.create({ data: { clientId: c.id, name: `${tag}-analytics-other` } }),
      ]);
      const restriction = new Set([allowedBrand.id]);
      const allowedInput = { name: "Allowed site", domain: "allowed-qa.ca", businessBrandId: allowedBrand.id };
      assert.ok("error" in (await createAnalyticsSite(c.id, { ...allowedInput, businessBrandId: null }, restriction)));
      assert.ok("error" in (await createAnalyticsSite(c.id, { ...allowedInput, businessBrandId: otherBrand.id }, restriction)));
      const allowedSite = await createAnalyticsSite(c.id, allowedInput, restriction);
      const otherBrandSite = await createAnalyticsSite(c.id, { name: "Other site", domain: "other-qa.ca", businessBrandId: otherBrand.id });
      assert.ok(!("error" in allowedSite) && !("error" in otherBrandSite));
      assert.equal(await setAnalyticsSiteActive(c.id, otherBrandSite.id, false, restriction), false);
      assert.equal(await setAnalyticsSiteActive(c.id, allowedSite.id, false, restriction), true);
      assert.equal(await setAnalyticsSiteActive(c.id, allowedSite.id, true, restriction), true);
      assert.ok("error" in (await createAudience(c.id, otherBrandSite.id, rule.value, restriction)));
      const allowedAudience = await createAudience(c.id, allowedSite.id, rule.value, restriction);
      const otherAudience = await createAudience(c.id, otherBrandSite.id, rule.value);
      assert.ok(!("error" in allowedAudience) && !("error" in otherAudience));
      assert.deepEqual((await listAudiencesWithReach(c.id, restriction)).map(({ id }) => id), [allowedAudience.id]);
      assert.equal(await deleteAudience(c.id, otherAudience.id, restriction), false);
      assert.equal(await deleteAudience(c.id, allowedAudience.id, restriction), true);

      for (const [domain, record] of [["allowed-qa.ca", allowedSite], ["other-qa.ca", otherBrandSite]] as const) {
        const row = await prisma.analyticsSite.findUniqueOrThrow({ where: { id: record.id }, select: { verificationToken: true } });
        dnsRecords[domain] = [[verificationTxtValue(row.verificationToken)]];
      }
      assert.equal((await verifySiteDomain(c.id, otherBrandSite.id, deps, restriction)).ok, false);
      assert.deepEqual(await verifySiteDomain(c.id, allowedSite.id, deps, restriction), { ok: true, method: "dns" });
      assert.deepEqual(await verifySiteDomain(c.id, otherBrandSite.id, deps), { ok: true, method: "dns" });
      const allowedLink = { ga4PropertyId: null, searchConsoleProperty: "sc-domain:allowed-qa.ca" };
      const otherLink = { ga4PropertyId: null, searchConsoleProperty: "sc-domain:other-qa.ca" };
      assert.equal((await linkVerifiedGoogleSources(c.id, otherBrandSite.id, otherLink, deps, restriction)).ok, false);
      assert.deepEqual(await linkVerifiedGoogleSources(c.id, allowedSite.id, allowedLink, deps, restriction), { ok: true });
      assert.deepEqual(await linkVerifiedGoogleSources(c.id, otherBrandSite.id, otherLink, deps), { ok: true });
      assert.deepEqual((await listGoogleLinkedSites(c.id, restriction)).map(({ id }) => id), [allowedSite.id]);
      pass("analytics writes, audience reach and linked Google sources respect the assigned brands");
  
    // ------------------------------------------------ Google Business Profile
    const gbpEnv = {
      GOOGLE_BUSINESS_PROFILE_ENABLED: "true",
      GOOGLE_BUSINESS_PROFILE_CLIENT_ID: "qa-client-id.apps.googleusercontent.com",
      GOOGLE_BUSINESS_PROFILE_CLIENT_SECRET: "qa-client-secret",
      GROWTH_TOKEN_ENCRYPTION_KEY_V1: Buffer.alloc(32, 9).toString("base64"),
    };
    const savedEnv = { ...process.env };
    Object.assign(process.env, gbpEnv);
    try {
      let expectedChallenge = "";
      const calls: Array<{ method: string; url: string; body: string }> = [];
      const reviewsPages: Record<string, unknown> = {
        "": {
          reviews: [
            { reviewId: "g1", reviewer: { displayName: "Marc" }, starRating: "TWO", comment: "Attente trop longue", createTime: "2026-10-01T10:00:00Z", updateTime: "2026-10-01T10:00:00Z" },
            { reviewId: "g2", reviewer: { displayName: "Julie" }, starRating: "FIVE", comment: "Parfait", createTime: "2026-10-02T10:00:00Z", updateTime: "2026-10-02T10:00:00Z", reviewReply: { comment: "Merci Julie!", updateTime: "2026-10-02T12:00:00Z" } },
          ],
          nextPageToken: "p2",
        },
        p2: { reviews: [{ reviewId: "g3", starRating: "FOUR", createTime: "2026-10-03T10:00:00Z", updateTime: "2026-10-03T10:00:00Z" }] },
      };
      const fakeGoogle: FetchLike = async (input, init) => {
        const url = new URL(input);
        const body = typeof init?.body === "string" ? init.body : "";
        calls.push({ method: init?.method ?? "GET", url: input, body });
        const ok = (data: unknown) => new Response(JSON.stringify(data), { status: 200, headers: { "content-type": "application/json" } });
        if (url.host === "oauth2.googleapis.com" && url.pathname === "/token") {
          const form = new URLSearchParams(body);
          if (form.get("grant_type") === "authorization_code") {
            if (form.get("code") !== "good-code" || pkceChallenge(form.get("code_verifier") ?? "") !== expectedChallenge) return new Response("{}", { status: 400 });
            return ok({ access_token: "at-1", refresh_token: "1//rt-secret-value", scope: "https://www.googleapis.com/auth/business.manage" });
          }
          return form.get("refresh_token") === "1//rt-secret-value" ? ok({ access_token: "at-2" }) : new Response("{}", { status: 400 });
        }
        if (url.host === "oauth2.googleapis.com" && url.pathname === "/revoke") return ok({});
        if (url.host === "mybusinessaccountmanagement.googleapis.com") return ok({ accounts: [{ name: "accounts/111", accountName: "Garage" }] });
        if (url.host === "mybusinessbusinessinformation.googleapis.com") return ok({ locations: [{ name: "locations/222", title: "Garage Verdun" }] });
        if (url.host === "mybusiness.googleapis.com" && (init?.method ?? "GET") === "GET") return ok(reviewsPages[url.searchParams.get("pageToken") ?? ""] ?? {});
        if (url.host === "mybusiness.googleapis.com" && init?.method === "PUT") return ok({ comment: JSON.parse(body).comment, updateTime: "2026-10-31T12:00:00Z" });
        return new Response("{}", { status: 404 });
      };

      const reviewer = await prisma.profile.create({
        data: { authUserId: randomUUID(), email: `${tag}-reviewer@example.test`, status: "active" },
        select: { id: true },
      });
      const staffProfileId = reviewer.id;
      reviewActorId = reviewer.id;
      await prisma.clientMembership.create({ data: { clientId: b.id, profileId: staffProfileId, role: "manager" } });
      const consentUrl = new URL(await startGoogleBusinessConnect({ clientId: b.id, profileId: staffProfileId, origin: "https://takatak.ca" }));
      assert.equal(consentUrl.host, "accounts.google.com");
      assert.equal(consentUrl.searchParams.get("scope"), "https://www.googleapis.com/auth/business.manage");
      assert.equal(consentUrl.searchParams.get("access_type"), "offline");
      assert.equal(consentUrl.searchParams.get("redirect_uri"), "https://takatak.ca/api/integrations/google-business/callback");
      expectedChallenge = consentUrl.searchParams.get("code_challenge") ?? "";
      const state = consentUrl.searchParams.get("state") ?? "";
      assert.equal(await prisma.googleBusinessOAuthState.count({ where: { stateHash: state } }), 0, "raw state never stored");

      const base = { state, code: "good-code", origin: "https://takatak.ca" };
      assert.deepEqual(await completeGoogleBusinessConnect({ ...base, clientId: a.id, profileId: staffProfileId }, fakeGoogle), { ok: false, reason: "invalid_state" }, "other workspace rejected");
      assert.deepEqual(await completeGoogleBusinessConnect({ ...base, clientId: b.id, profileId: randomUUID() }, fakeGoogle), { ok: false, reason: "invalid_state" }, "other user rejected");
      const connected = await completeGoogleBusinessConnect({ ...base, clientId: b.id, profileId: staffProfileId }, fakeGoogle);
      assert.deepEqual(connected, { ok: true, locations: 1 });
      assert.deepEqual(await completeGoogleBusinessConnect({ ...base, clientId: b.id, profileId: staffProfileId }, fakeGoogle), { ok: false, reason: "expired_state" }, "state is single-use");
      const connRow = await prisma.googleBusinessConnection.findUniqueOrThrow({ where: { clientId: b.id } });
      assert.ok(!JSON.stringify(connRow).includes("rt-secret"), "refresh token stored encrypted only");
      const expiredStart = new URL(await startGoogleBusinessConnect({ clientId: b.id, profileId: staffProfileId, origin: "https://takatak.ca" }));
      await prisma.googleBusinessOAuthState.updateMany({ where: { clientId: b.id, usedAt: null }, data: { expiresAt: new Date(Date.now() - 1000) } });
      assert.deepEqual(
        await completeGoogleBusinessConnect({ state: expiredStart.searchParams.get("state")!, code: "good-code", clientId: b.id, profileId: staffProfileId, origin: "https://takatak.ca" }, fakeGoogle),
        { ok: false, reason: "expired_state" },
      );
      pass("Google connect: PKCE + hashed single-use state bound to user and workspace; token encrypted");

      await prisma.aiAgentRun.updateMany({ where: { status: { in: ["queued", "approved", "running", "executing"] } }, data: { status: "canceled" } });
      const sync1 = await syncGoogleReviews(b.id, fakeGoogle);
      assert.deepEqual(sync1, { ok: true, locations: 1, imported: 3, updated: 0, triggered: 1 });
      const sync2 = await syncGoogleReviews(b.id, fakeGoogle);
      assert.deepEqual(sync2, { ok: true, locations: 1, imported: 0, updated: 0, triggered: 0 }, "re-sync is idempotent");
      assert.ok(calls.some((c) => c.url.includes("/v4/accounts/111/locations/222/reviews") && c.url.includes("pageToken=p2")), "pagination followed");
      const gSnap = await getGoogleBusinessSnapshot(b.id);
      assert.deepEqual(gSnap.stats, { total: 3, averageRating: 3.7, unanswered: 2 });
      assert.equal((await getGoogleBusinessSnapshot(a.id)).stats.total, 0, "tenant A sees no Google reviews of B");
      pass("Google reviews import across pages, idempotently; only the unanswered 1–3★ review triggers the responder");

      const lowReview = await prisma.externalReview.findFirstOrThrow({ where: { clientId: b.id, externalId: "g1" } });
      const gRun = await prisma.aiAgentRun.findFirstOrThrow({ where: { clientId: b.id, agentKey: "review_responder", input: { path: ["reviewResponseId"], equals: lowReview.id } } });
      assert.equal((gRun.input as Record<string, unknown>).source, "google");
      const claimG = await claimNextAgentRun();
      assert.ok(claimG && claimG.runId === gRun.id);
      assert.equal(claimG.requireApproval, true, "version2 generation requires an actual human decision");
      await reportAgentRun(gRun.id, { succeeded: true, output: { reply: "Désolé pour l'attente, Marc." } });
      assert.equal((await getGoogleBusinessSnapshot(b.id)).reviews.find((r) => r.id === lowReview.id)?.aiDraft?.text, "Désolé pour l'attente, Marc.");
      assert.equal((await authorizeAgentRun(gRun.id, "review_responder")).ok, false, "cannot publish before approval");
      const pending = (await getReviewApprovals(b.id)).find((run) => run.id === gRun.id);
      assert.ok(pending?.draftHash && pending.status === "awaiting_approval");
      assert.ok(!(await getReviewApprovals(a.id)).some((run) => run.id === gRun.id), "the other tenant cannot read the draft");
      const editedReply = "Désolé pour l'attente, Marc. Notre équipe fera le suivi.";
      const creditsBeforeReply = (await getCreditSnapshot(b.id)).balance;
      assert.equal((await saveReviewDraft(a.id, staffProfileId, gRun.id, pending.draftHash, editedReply, prisma)).ok, false, "the other tenant cannot edit this draft");
      const edited = await saveReviewDraft(b.id, staffProfileId, gRun.id, pending.draftHash, editedReply, prisma);
      assert.ok(edited.ok && edited.draft === editedReply);
      assert.notEqual(edited.draftHash, pending.draftHash, "editing creates a new persisted decision version");
      assert.equal((await decideReviewDraft(b.id, staffProfileId, gRun.id, "approve", pending.draftHash, prisma)).ok, false, "the superseded draft cannot be approved");
      assert.equal((await decideReviewDraft(a.id, staffProfileId, gRun.id, "approve", edited.draftHash, prisma)).ok, false, "the other tenant cannot approve this draft");
      assert.equal((await decideReviewDraft(b.id, staffProfileId, gRun.id, "approve", edited.draftHash, prisma)).ok, true);
      const approved = await prisma.aiAgentRun.findUniqueOrThrow({ where: { id: gRun.id } });
      assert.equal((approved.input as { reviewApproval: { replyText: string } }).reviewApproval.replyText, editedReply, "approval freezes the edited text");
      assert.equal(calls.filter((call) => call.method === "PUT").length, 0, "saving and approving never publish a response");
      const execG = await claimNextAgentRun();
      assert.ok(execG && execG.phase === "execute");
      assert.equal(execG.runId, gRun.id);
      const gAuth = await authorizeAgentRun(gRun.id, "review_responder");
      assert.ok(gAuth.ok && gAuth.run.canAct);
      assert.deepEqual(await replyToGoogleReview(a.id, lowReview.id, "spoof", fakeGoogle), { ok: false, reason: "not_found" }, "tenant A cannot reply on B's Google review");
      const publisher = { database: prisma, googleReply: (clientId: string, reviewId: string, text: string) => replyToGoogleReview(clientId, reviewId, text, fakeGoogle) };
      assert.deepEqual(await publishReviewRunReply(gRun.id, "Désolé pour l'attente, Marc.", publisher), { ok: false, code: "draft_mismatch" }, "execution cannot send the superseded generated text");
      const publication = await publishReviewRunReply(gRun.id, editedReply, publisher);
      assert.ok(publication.ok && !publication.replayed);
      const put = calls.find((c) => c.method === "PUT");
      assert.ok(put && put.url === "https://mybusiness.googleapis.com/v4/accounts/111/locations/222/reviews/g1/reply" && JSON.parse(put.body).comment === editedReply);
      assert.equal((await prisma.externalReview.findUniqueOrThrow({ where: { id: lowReview.id } })).replyComment, editedReply);
      await reportAgentRun(gRun.id, { succeeded: true, output: { summary: "Synthetic execution completed." } });
      const replayedPublication = await publishReviewRunReply(gRun.id, editedReply, publisher);
      assert.ok(replayedPublication.ok && replayedPublication.replayed && replayedPublication.confirmedAt === publication.confirmedAt);
      assert.equal(calls.filter((call) => call.method === "PUT").length, 1, "a terminal replay never sends a second public reply");
      const confirmed = (await getReviewApprovals(b.id)).find((run) => run.id === gRun.id);
      assert.ok(confirmed && confirmed.draft === editedReply && confirmed.publishedAt === publication.confirmedAt, "the frozen edited reply and confirmed source receipt survive the final worker summary");
      assert.equal((await getCreditSnapshot(b.id)).balance, creditsBeforeReply, "editing, approval, publication and replay never debit credits");
      pass("Review v2 reply is edited, version-approved and source-confirmed through the native publisher; tenant isolation and replay hold on the real DB with synthetic Google");

      // Native dashboard path: the actual ledger and SQL claims, with only provider transport simulated.
      const nativeTarget = await resolveReviewTarget(prisma, b.id, "google", lowReview.id);
      assert.ok(nativeTarget);
      await grantCredits({ clientId: b.id, credits: 3, reason: "grant", idempotencyKey: `${tag}-native-review` });
      const nativeBalance = (await getCreditSnapshot(b.id)).balance;
      const nativeRequest = await requestAgentRun(b.id, "review_responder", { trigger: "review_cockpit", context: {
        reviewResponseId: lowReview.id, source: "google", reviewWorkflowVersion: 2,
        reviewContentHash: nativeTarget.fingerprint,
      } }, staffProfileId);
      assert.ok(nativeRequest.ok);
      let nativeCalls = 0;
      const nativeText = "Merci de votre retour. Notre équipe a pris connaissance de votre commentaire.";
      const nativeGeneration = {
        database: prisma,
        loadConfig: async () => ({ enabled: true as const, provider: "openai" as const, apiKey: "synthetic-".repeat(4), model: "synthetic-model", dailyLimit: 50 }),
        call: async () => {
          nativeCalls++;
          assert.deepEqual(await reportAgentRun(nativeRequest.runId, { succeeded: true, output: { reply: "stale external worker" } }), { ok: false, code: "not_claimed" });
          return { ok: true as const, text: nativeText, inputTokens: 40, outputTokens: 20 };
        },
      };
      assert.equal((await generateReviewRunDraft(a.id, staffProfileId, nativeRequest.runId, nativeGeneration)).ok, false);
      const nativeDraft = await generateReviewRunDraft(b.id, staffProfileId, nativeRequest.runId, nativeGeneration);
      assert.ok(nativeDraft.ok && nativeDraft.creditsDebited === 1);
      const nativeReplay = await generateReviewRunDraft(b.id, staffProfileId, nativeRequest.runId, nativeGeneration);
      assert.ok(nativeReplay.ok && nativeReplay.replayed);
      assert.equal(nativeCalls, 1, "a saved native generation cannot call the provider twice");
      assert.equal((await getCreditSnapshot(b.id)).balance, nativeBalance - 1, "native generation uses exactly one review_reply credit");
      const nativePending = (await getReviewApprovals(b.id)).find(run => run.id === nativeRequest.runId);
      assert.ok(nativePending?.draftHash && nativePending.status === "awaiting_approval" && nativePending.draft === nativeText);
      assert.equal((await publishApprovedReviewDraft(b.id, staffProfileId, nativeRequest.runId, nativePending.draftHash, { database: prisma })).ok, false, "a native draft cannot bypass human approval");
      assert.equal((await decideReviewDraft(b.id, staffProfileId, nativeRequest.runId, "approve", nativePending.draftHash, prisma)).ok, true);
      const nativeApproved = (await getReviewApprovals(b.id)).find(run => run.id === nativeRequest.runId);
      assert.ok(nativeApproved?.draftHash && nativeApproved.status === "approved");
      const nativePublisher: ReviewNativePublicationDependencies = { database: prisma, publisher: (runId, text, deps) => publishReviewRunReply(runId, text, { ...deps, ...publisher }) };
      const putCount = calls.filter(call => call.method === "PUT").length;
      assert.equal((await publishApprovedReviewDraft(a.id, staffProfileId, nativeRequest.runId, nativeApproved.draftHash, nativePublisher)).ok, false);
      const nativePublished = await publishApprovedReviewDraft(b.id, staffProfileId, nativeRequest.runId, nativeApproved.draftHash, nativePublisher);
      assert.ok(nativePublished.ok);
      const nativePublicationReplay = await publishApprovedReviewDraft(b.id, staffProfileId, nativeRequest.runId, nativeApproved.draftHash, nativePublisher);
      assert.ok(nativePublicationReplay.ok && nativePublicationReplay.replayed);
      assert.equal(calls.filter(call => call.method === "PUT").length, putCount + 1, "native publication/replay sends exactly one frozen source reply");
      assert.equal((await getCreditSnapshot(b.id)).balance, nativeBalance - 1, "human approval and native publication are not charged again");
      assert.equal((await prisma.aiAgentRun.findUniqueOrThrow({ where: { id: nativeRequest.runId } })).status, "completed");
      const currentNativeTarget = await resolveReviewTarget(prisma, b.id, "google", lowReview.id);
      assert.ok(currentNativeTarget);
      const failedNativeRequest = await requestAgentRun(b.id, "review_responder", { trigger: "review_cockpit", context: {
        reviewResponseId: lowReview.id, source: "google", reviewWorkflowVersion: 2,
        reviewContentHash: currentNativeTarget.fingerprint,
      } }, staffProfileId);
      assert.ok(failedNativeRequest.ok);
      const failedNative = await generateReviewRunDraft(b.id, staffProfileId, failedNativeRequest.runId, {
        ...nativeGeneration,
        call: async () => ({ ok: false as const, code: "provider_error" as const }),
      });
      assert.ok(!failedNative.ok && failedNative.code === "provider_failed");
      assert.equal((await getCreditSnapshot(b.id)).balance, nativeBalance - 1, "a refused native generation refunds its real ledger debit");
      assert.equal((await generateReviewRunDraft(b.id, staffProfileId, failedNativeRequest.runId, nativeGeneration)).ok, false, "a failed receipt is not a new generation authorization");
      const limitedNativeRequest = await requestAgentRun(b.id, "review_responder", { trigger: "review_cockpit", context: {
        reviewResponseId: lowReview.id, source: "google", reviewWorkflowVersion: 2,
        reviewContentHash: currentNativeTarget.fingerprint,
      } }, staffProfileId);
      assert.ok(limitedNativeRequest.ok);
      const limitedNative = await generateReviewRunDraft(b.id, staffProfileId, limitedNativeRequest.runId, {
        ...nativeGeneration,
        loadConfig: async () => ({ ...(await nativeGeneration.loadConfig()), dailyLimit: 1 }),
      });
      assert.ok(!limitedNative.ok && limitedNative.code === "daily_limit", "native receipt accounting enforces the real per-workspace rolling limit");
      assert.equal(nativeCalls, 1, "failure and daily cap do not invoke the successful synthetic provider");
      assert.equal((await getCreditSnapshot(b.id)).balance, nativeBalance - 1);
      pass("Native Review dashboard generates once with its real review credit, requires human approval and publishes once with a durable source receipt");

      assert.equal(await disconnectGoogleBusiness(b.id, fakeGoogle), true);
      assert.ok(calls.some((c) => c.url.startsWith("https://oauth2.googleapis.com/revoke")), "token revoked at Google");
      const revoked = await prisma.googleBusinessConnection.findUniqueOrThrow({ where: { clientId: b.id } });
      assert.equal(revoked.status, "revoked");
      assert.equal(revoked.tokenCiphertext, "revoked", "local token destroyed");
      assert.deepEqual(await syncGoogleReviews(b.id, fakeGoogle), { ok: false, reason: "not_connected", locations: 0, imported: 0, updated: 0, triggered: 0 });
      pass("disconnect revokes at Google and destroys the stored token");
  
    // --------------------------------------------------------- growth billing
    type AnyEvent = Parameters<typeof applyGrowthStripeEvent>[0];
    // Event ids are global (not per client), so prefix them to keep re-runs independent.
    const ev = (id: string, type: string, object: unknown) => ({ id: `${tag}-${id}`, type, data: { object } }) as unknown as AnyEvent;
    const meta = { billingDomain: "growth_plan", clientId: a.id, planKey: "ai_autopilot" };
    assert.deepEqual(
      await applyGrowthStripeEvent(ev("evt_c1", "checkout.session.completed", { id: "cs_g1", mode: "subscription", status: "complete", client_reference_id: a.id, customer: "cus_a", subscription: "sub_a", metadata: meta })),
      { handled: true },
    );
    assert.deepEqual(await applyGrowthStripeEvent(ev("evt_c1", "checkout.session.completed", {})), { handled: false, duplicate: true }, "same event id processed once");
    assert.deepEqual(await activeGrowthPlans(a.id), ["ai_autopilot"]);
    assert.deepEqual(await activeGrowthPlans(b.id), [], "plans never leak across workspaces");

    const before = (await getCreditSnapshot(a.id)).balance;
    const invoice = { id: "in_1", billing_reason: "subscription_create", parent: { subscription_details: { subscription: "sub_a" } } };
    assert.deepEqual(await applyGrowthStripeEvent(ev("evt_i1", "invoice.paid", invoice)), { handled: true, creditsGranted: 500 });
    assert.deepEqual(await applyGrowthStripeEvent(ev("evt_i1_retry_new_id", "invoice.paid", invoice)), { handled: true, creditsGranted: 0 }, "same invoice never credits twice");
    assert.equal((await getCreditSnapshot(a.id)).balance, before + 500);
    assert.deepEqual(
      await applyGrowthStripeEvent(ev("evt_i2", "invoice.paid", { id: "in_2", billing_reason: "manual", parent: { subscription_details: { subscription: "sub_a" } } })),
      { handled: true, creditsGranted: 0 },
    );
    pass("plan checkout activates once; monthly included credits land exactly once per paid invoice");

    const periodEndSec = Math.floor(new Date("2026-11-07T00:00:00Z").getTime() / 1000);
    await applyGrowthStripeEvent(ev("evt_u1", "customer.subscription.updated", { id: "sub_a", status: "past_due", cancel_at_period_end: true, customer: "cus_a", metadata: meta, items: { data: [{ current_period_end: periodEndSec }] } }));
    const pastDue = await prisma.growthSubscription.findUniqueOrThrow({ where: { stripeSubscriptionId: "sub_a" } });
    assert.equal(pastDue.status, "past_due");
    assert.equal(pastDue.cancelAtPeriodEnd, true);
    assert.equal(pastDue.currentPeriodEnd?.toISOString(), "2026-11-07T00:00:00.000Z", "period end read from subscription items");
    assert.deepEqual(await activeGrowthPlans(a.id), ["ai_autopilot"], "past_due keeps access during dunning");
    await applyGrowthStripeEvent(ev("evt_d1", "customer.subscription.deleted", { id: "sub_a", status: "canceled", metadata: meta, items: { data: [] } }));
    assert.deepEqual(await activeGrowthPlans(a.id), [], "canceled plans stop unlocking features");
    pass("subscription status follows Stripe (past_due keeps access, canceled removes it)");

    // Resubscribe, then a late event for the old subscription must not replace the new one.
    await applyGrowthStripeEvent(ev("evt_c3", "checkout.session.completed", { id: "cs_g3", mode: "subscription", status: "complete", client_reference_id: a.id, customer: "cus_a", subscription: "sub_a2", metadata: meta }));
    assert.deepEqual(
      await applyGrowthStripeEvent(ev("evt_u_late", "customer.subscription.updated", { id: "sub_a_old", status: "canceled", customer: "cus_a", metadata: meta, items: { data: [] } })),
      { handled: false, reason: "superseded_subscription" },
    );
    assert.equal((await prisma.growthSubscription.findFirstOrThrow({ where: { clientId: a.id, planKey: "ai_autopilot" } })).stripeSubscriptionId, "sub_a2");
    assert.deepEqual(await activeGrowthPlans(a.id), ["ai_autopilot"], "the live subscription keeps its access");

    // invoice.paid can arrive before the subscription is recorded.
    const early = (await getCreditSnapshot(a.id)).balance;
    const earlyInvoice = { id: "in_early", billing_reason: "subscription_create", parent: { subscription_details: { subscription: "sub_not_yet_seen", metadata: meta } } };
    assert.deepEqual(await applyGrowthStripeEvent(ev("evt_i_early", "invoice.paid", earlyInvoice)), { handled: true, creditsGranted: 500 });
    assert.equal((await getCreditSnapshot(a.id)).balance, early + 500, "included credits granted from the invoice's subscription snapshot");
    assert.deepEqual(
      await applyGrowthStripeEvent(ev("evt_i_other", "invoice.paid", { id: "in_other", billing_reason: "subscription_cycle", parent: { subscription_details: { subscription: "sub_social", metadata: {} } } })),
      { handled: false, reason: "not_growth_plan" },
      "other billing domains are ignored",
    );
    const orphan = ev("evt_i_orphan", "invoice.paid", { id: "in_orphan", billing_reason: "subscription_create", parent: { subscription_details: { subscription: "sub_x", metadata: { ...meta, clientId: randomUUID() } } } });
    await assert.rejects(applyGrowthStripeEvent(orphan), /growth_invoice_unattributed/, "an unattributable Growth invoice fails so Stripe retries");
    await assert.rejects(applyGrowthStripeEvent(orphan), /growth_invoice_unattributed/, "and the retry is processed again, not dropped as a duplicate");
    await applyGrowthStripeEvent(ev("evt_d2", "customer.subscription.deleted", { id: "sub_a2", status: "canceled", metadata: meta, items: { data: [] } }));
    assert.deepEqual(await activeGrowthPlans(a.id), []);
    pass("out-of-order Stripe events: early invoices still credit once; stale subscriptions never replace the live one");

    const savedEnforced = process.env.GROWTH_ENTITLEMENTS_ENFORCED;
    try {
      delete process.env.GROWTH_ENTITLEMENTS_ENFORCED;
      assert.equal(await clientHasGrowthFeature(a.id, "ai_autopilot"), true, "pilot: everything unlocked");
      process.env.GROWTH_ENTITLEMENTS_ENFORCED = "true";
      assert.equal(await clientHasGrowthFeature(a.id, "ai_autopilot"), false);
      await saveAgentSetting(a.id, "seo_watchdog", { enabled: true, requireApproval: true, instructions: null });
      assert.deepEqual(await requestAgentRun(a.id, "seo_watchdog", {}, null), { ok: false, error: "plan_required" }, "agents need the plan when enforced");
      await applyGrowthStripeEvent(ev("evt_c2", "checkout.session.completed", { id: "cs_g2", mode: "subscription", status: "complete", client_reference_id: a.id, customer: "cus_a", subscription: "sub_bundle", metadata: { ...meta, planKey: "takatak_one" } }));
      assert.equal(await clientHasGrowthFeature(a.id, "ai_autopilot"), true, "bundle unlocks the agents");
      assert.equal(await clientHasGrowthFeature(b.id, "ai_autopilot"), false, "and only for its own workspace");
      assert.ok((await requestAgentRun(a.id, "seo_watchdog", {}, null)).ok);
    } finally {
      if (savedEnforced === undefined) delete process.env.GROWTH_ENTITLEMENTS_ENFORCED;
      else process.env.GROWTH_ENTITLEMENTS_ENFORCED = savedEnforced;
    }
    pass("with enforcement on, plans unlock exactly their features, per workspace");
  } finally {
      process.env = savedEnv;
    }
  } finally {
      await prisma.client.delete({ where: { id: c.id } });
    }
  } finally {
    await prisma.client.deleteMany({ where: { id: { in: [a.id, b.id] } } });
    if (reviewActorId) await prisma.profile.deleteMany({ where: { id: reviewActorId } });
    await disconnectPrisma();
  }
  console.log("\nGrowth Suite backend: all checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
