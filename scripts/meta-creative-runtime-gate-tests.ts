import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { isCreativeIntelligenceEnabled } from "../src/lib/social/analytics/creative-intelligence-rollout";

assert.equal(isCreativeIntelligenceEnabled(undefined), true, "default production rollout is enabled");
assert.equal(isCreativeIntelligenceEnabled(""), true, "unset/blank env remains enabled");
assert.equal(isCreativeIntelligenceEnabled("true"), true);
assert.equal(isCreativeIntelligenceEnabled(" TRUE "), true);
assert.equal(isCreativeIntelligenceEnabled("false"), false, "server-only emergency kill switch");
assert.equal(isCreativeIntelligenceEnabled(" FALSE "), false, "kill switch is case/whitespace tolerant");
assert.equal(isCreativeIntelligenceEnabled("0"), true, "only explicit false disables");

const route = readFileSync("src/app/api/social/meta-ads/creatives/route.ts", "utf8");
const capability = readFileSync("src/app/api/social/meta-ads/creative-intelligence/capability/route.ts", "utf8");
const ui = readFileSync("src/components/social/platforms/meta-ads-subscribed-dashboard.tsx", "utf8");
const panel = readFileSync("src/components/social/platforms/meta-ad-creative-report-panel.tsx", "utf8");
const env = readFileSync(".env.example", "utf8");

assert(route.includes("isCreativeIntelligenceEnabledAtRuntime()"), "ad report uses server-only global kill switch");
assert(route.includes('requireWorkspaceApiPermission("view_social")'), "ad report requires existing Social permission");
assert(route.includes("clientId: gate.access.activeClientId"), "data uses signed active workspace, never request input");
assert(route.includes("businessBrandId: brand.activeBrandId"), "data uses selected active brand");
assert(route.includes("resolveCanonicalMetaAdsDashboard"), "data uses the canonical workspace-scoped connected ad account");
assert(route.includes("fetchMetaAdsCreativeReport"), "data comes from the read-only Meta report service");
assert(!route.includes("request.nextUrl.searchParams.get(\"clientId\""), "client cannot select another tenant");
assert(!route.includes("request.nextUrl.searchParams.get(\"brandId\""), "client cannot select another brand");

assert(capability.includes('requireWorkspaceApiPermission("view_social")'), "capability requires Social permission");
assert(capability.includes("isCreativeIntelligenceEnabledAtRuntime()"), "capability reads server runtime kill switch");
assert(capability.includes("resolveBrandSessionContextFromRequest"), "capability requires active brand");
assert(!capability.includes("fetchMetaAds") && !capability.includes("graph.facebook.com"), "capability performs no provider request");
assert(!capability.includes("request.nextUrl.searchParams"), "browser cannot choose tenant or brand");
assert(capability.includes("jsonResponse({ ok: true, enabled: false }"), "global kill switch safely hides feature");

assert(ui.includes("/api/social/meta-ads/creative-intelligence/capability"), "dashboard checks server runtime availability");
assert(ui.includes('cache: "no-store"'), "capability response is not cached");
assert(ui.includes("creativeIntelligenceEnabled ? ("), "panel is rendered only after capability succeeds");
assert(!ui.includes("NEXT_PUBLIC_TAKATAK_CREATIVE_INTELLIGENCE_ENABLED"), "no build-time public feature flag");
assert(panel.includes("onClick={load}"), "Meta report is fetched only after an explicit user click");
assert(panel.includes("/api/social/meta-ads/creatives?"), "report UI uses authenticated read-only route");

assert(env.includes("TAKATAK_CREATIVE_INTELLIGENCE_ENABLED=true"), "production feature defaults on");
assert(!env.includes("TAKATAK_CREATIVE_INTELLIGENCE_CANARY_CLIENT_IDS"), "no per-client pilot allowlist");
console.log("PASS Creative Intelligence global production gate, Social entitlement, workspace/brand isolation and on-demand Meta reads.");
