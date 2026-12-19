import { browserDashboardLocale, isDashboardLocale } from "../src/lib/dashboard/ui-language";
import { NAV_ES } from "../src/lib/dashboard/nav-es";
import { labText } from "../src/lib/lab/copy";
import { modelUrl, webUiModels } from "../src/lib/lab/providers";
// Owner's order (Nov 2026): no prototype in front of a client. These checks
// keep build-phase labels, dead "Coming soon" buttons and developer notes out
// of the client dashboard.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { clientBadges, isBuildPhaseLabel, LIVE_DATA_LABEL } from "../src/lib/dashboard/client-labels";
import { MODULE_PLACEHOLDERS, NAV_SECTIONS, QUICK_ACTIONS, STAFF_ONLY_ROUTES } from "../src/lib/dashboard/dashboard-config";
import { asDashboardLanguage, HOME_FR, homeText, NAV_FR, navLabel } from "../src/lib/dashboard/nav-fr";
import { ACCOUNT_LANGUAGES } from "../src/lib/account/account-settings-validation";
import { bestTimeScores } from "../src/lib/social/planning/planning-types";
import { blockedPlanning, planningReadState } from "../src/lib/social/planning/planning-read-state";
import { AUDIT_CHECK_LABEL_FR, frenchAuditText } from "../src/lib/seo/site-audit-fr";
import { SEO_FREE_TOOLS } from "../src/lib/seo/free-tools-catalog";
import { SEO_TOOL_FR } from "../src/lib/seo/free-tools-fr";
import { DASHBOARD_WORDS_FR, dashboardWord } from "../src/lib/dashboard/words-fr";
import { LEAD_PRIORITY_FR, LEAD_PRIORITY_LABELS, LEAD_STATUS_FR, LEAD_STATUS_LABELS, leadStatusPair } from "../src/lib/leads/status";
import * as reportStatus from "../src/lib/reports/status";
import * as listingStatus from "../src/lib/local-listings/status";
import * as leadStatus from "../src/lib/leads/status";
import * as webStatus from "../src/lib/web-hosting/status";
import { inLanguage } from "../src/components/dashboard/module-placeholder";
import { GROWTH_FR, growthFr } from "../src/lib/growth/growth-fr";
import { GROWTH_MODULES } from "../src/lib/growth/modules";
import { ALL_IN_BUNDLE, GROWTH_STAGES, SERVICE_PLANS } from "../src/lib/growth/plans";
import { CONNECTORS, CONNECTOR_CATEGORY_LABELS } from "../src/lib/growth/connectors";
import { AI_AGENTS } from "../src/lib/growth/ai-engine";
import { resolveDashboardRange, unavailableConversionsKpi } from "../src/lib/dashboard/home-data";
import { formatChangePct, formatChangePoints, formatCompactNumber, formatRelativeTime } from "../src/components/dashboard/home/format";
import { daysLeft, daysUntil, daysUntilCalendarDate, formatCalendarDate, isExpiringSoon } from "../src/lib/web-hosting/display";
import type { DomainSummary } from "../src/lib/web-hosting/types";

// 1. Build-phase labels are recognised; real statuses are kept.
for (const label of ["Foundation", "Future phase", "Coming soon", "Phase 6/7", "Phase 12", "Internal demo", "Mock data", "No automation"]) {
  assert.ok(isBuildPhaseLabel(label), `${label} must be hidden from clients`);
}
for (const label of ["Connected", "Drafts only", "PDF", "Active", "Generation unavailable", "Managed by MIMT"]) {
  assert.ok(!isBuildPhaseLabel(label), `${label} is a real status`);
}
assert.deepEqual(
  clientBadges([{ label: "Foundation" }, { label: "PDF" }, { label: "Phase 9" }]).map((b) => b.label),
  ["PDF"],
);
assert.deepEqual(clientBadges(["Planned", "Connected"]), ["Connected"]);
assert.ok(!/foundation|mock/i.test(LIVE_DATA_LABEL));

// 2. Every home quick action opens a working screen a client can use.
for (const action of QUICK_ACTIONS) {
  assert.ok(action.href && !action.comingSoon, `${action.label} must link somewhere real`);
  assert.ok(!STAFF_ONLY_ROUTES.has(action.href), `${action.label} must not open a staff-only screen`);
}

// 3. Client screens carry no developer notes or dead buttons.
const ROOT = join(__dirname, "..");
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith(".tsx") ? [path] : [];
  });
}
const FORBIDDEN = [
  /note:\s*"(Coming soon|Future phase|Planned)"/,
  /(subtitle|description)="[^"]*(later phase|future phase|Phase \d|CRUD|foundation placeholder|Foundation counts)/i,
  /Actions activate with CRUD/,
];
const clientPages = files(join(ROOT, "src/app/dashboard")).filter((path) => !relative(ROOT, path).startsWith("src/app/dashboard/admin/"));
const offenders: string[] = [];
for (const path of clientPages) {
  const source = readFileSync(path, "utf8");
  const route = "/" + relative(join(ROOT, "src/app"), path).replace(/\/page\.tsx$/, "");
  // Staff-only screens are replaced by the "done by the TAKATAK team" page for clients.
  if (STAFF_ONLY_ROUTES.has(route)) {
    assert.ok(
      /StaffOnly|ModulePlaceholder|platform_admin|requirePlatformAdmin|requireAdminAccess/.test(source),
      `${route} is staff-only and must hide its screen from clients`,
    );
    continue;
  }
  for (const pattern of FORBIDDEN) {
    if (pattern.test(source)) offenders.push(`${relative(ROOT, path)} ~ ${pattern}`);
  }
}
// Shared components shown on client screens: no build-phase sentences either.
// (Planning panels and FoundationNotice are only used on staff-only screens.)
const COMPONENT_FORBIDDEN = /not connected yet|arrives? in (a )?later phases?|in a future phase|Some actions arrive/i;
const sharedComponents = files(join(ROOT, "src/components")).filter((path) => {
  const rel = relative(ROOT, path);
  return !rel.startsWith("src/components/website/") && !rel.startsWith("src/components/admin/") && !/prep-panel|foundation-notice/.test(rel);
});
for (const path of sharedComponents) {
  if (COMPONENT_FORBIDDEN.test(readFileSync(path, "utf8"))) offenders.push(`${relative(ROOT, path)} ~ ${COMPONENT_FORBIDDEN}`);
}
for (const path of clientPages) {
  const route = "/" + relative(join(ROOT, "src/app"), path).replace(/\/page\.tsx$/, "");
  if (!STAFF_ONLY_ROUTES.has(route) && COMPONENT_FORBIDDEN.test(readFileSync(path, "utf8"))) {
    offenders.push(`${relative(ROOT, path)} ~ ${COMPONENT_FORBIDDEN}`);
  }
}
assert.deepEqual(offenders, [], `developer notes on client screens:\n${offenders.join("\n")}`);

const hostedPages = readFileSync(join(ROOT, "src/app/dashboard/web-hosting/pages/page.tsx"), "utf8");
assert.ok(!STAFF_ONLY_ROUTES.has("/dashboard/web-hosting/pages"), "Authorized clients can open Pages");
assert.match(hostedPages, /requireWorkspacePermission\("view_reports"/);
assert.match(hostedPages, /clientId: access\.activeClientId, \.\.\.businessBrandIdFilter\(restriction\)/);
assert.match(hostedPages, /active: true, domainVerifiedAt: \{ not: null \}/);
assert.match(hostedPages, /readPublishedSitemap\(site\.domain\)/);

// 4. Screens that duplicate a working one lead to it instead of a placeholder.
for (const [page, target] of [
  ["src/app/dashboard/web-hosting/analytics/page.tsx", "/dashboard/growth/analytics"],
  ["src/app/dashboard/web-hosting/performance/page.tsx", "/dashboard/seo"],
  ["src/app/dashboard/settings/page.tsx", "/dashboard/profile"],
]) {
  const source = readFileSync(join(ROOT, page), "utf8");
  assert.ok(source.includes(`redirect("${target}")`), `${page} must lead to ${target}`);
  assert.ok(!/ModulePlaceholder/.test(source), `${page} must not show a placeholder`);
}

// 5. French first: every menu section and item has a French name; French can be chosen in Account settings.
type MenuItem = { label: string; children?: MenuItem[] };
const menuLabels = (items: MenuItem[]): string[] => items.flatMap((item) => [item.label, ...menuLabels(item.children ?? [])]);
for (const section of NAV_SECTIONS) {
  if (section.title) assert.ok(NAV_FR[section.title], `French name missing for the section "${section.title}"`);
  for (const label of menuLabels(section.items as MenuItem[])) assert.ok(NAV_FR[label], `French name missing for the menu item "${label}"`);
}
assert.equal(navLabel("Monthly Reports", "fr"), "Rapports mensuels");
assert.equal(navLabel("Monthly Reports", "en"), "Monthly Reports");
assert.equal(asDashboardLanguage("fr"), "fr");
assert.equal(asDashboardLanguage("de"), "en");
for (const label of Object.keys(NAV_FR)) assert.ok(NAV_ES[label], `Spanish name missing for "${label}"`);
assert.equal(navLabel("Monthly Reports", "es"), "Informes mensuales");
assert.equal(labText.es.open, "Abrir en otra pestaña");
// The Lab lists only the current user's visible models, with one target per
// model. "openai" may just be the transport for an unrelated provider.
const labProviders = ["openai", "anthropic", "groq", "zai"].map((key) => ({
  key, name: key, state: "unavailable" as const,
}));
const labModels = webUiModels({ data: [
  { id: "gpt-5-mini", name: "Mini", owned_by: "openai" },
  { id: "gpt-5-mini" }, { id: "openai/second" },
  { id: "claude-example", owned_by: "openai" },
  { id: "groq/llama", owned_by: "openai" },
  { id: "z.ai/example" }, { id: "gpt-oss-120b", owned_by: "openai" },
  { id: "gpt-hidden", info: { meta: { hidden: true } } },
  { id: "disabled", is_active: false }, { id: "x&q=send" }, { id: "a,b" }, null,
] }, labProviders);
assert.deepEqual(labModels?.map((m) => m.provider), ["openai", "openai", "anthropic", "groq", "zai", "other"]);
assert.equal(webUiModels({ error: "denied" }, labProviders), null);
// Catalogue rejection must discard any previous visible list, while an obsolete
// request cannot mutate the current session after cleanup.
const labWorkspaceSource = readFileSync(join(ROOT, "src/components/lab/lab-workspace.tsx"), "utf8");
const labCatalogueCatch = labWorkspaceSource.match(/\}\)\.catch\(\(\) => \{([\s\S]*?)\}\)\.finally\(\(\) => clearTimeout\(timeout\)\);/)?.[1];
assert.ok(labCatalogueCatch, "Lab catalogue failure handler exists");
assert.match(labCatalogueCatch, /if \(active\)\s*\{[\s\S]*setModels\(\[\]\);[\s\S]*setStatus\("session"\);/, "failed catalogue request clears stale models");
assert.match(labWorkspaceSource, /return \(\) => \{ active = false; clearTimeout\(timeout\); abort\.abort\(\); \};/, "obsolete requests cannot change a newer session");

assert.equal(modelUrl("https://lab.takatak.ca", "groq/llama"), "https://lab.takatak.ca/?model=groq%2Fllama");
assert.equal(isDashboardLocale("es"), true);
assert.equal(isDashboardLocale("de"), false);
assert.equal(browserDashboardLocale("de, es-MX;q=0.9, fr;q=0.7"), "es");
assert.equal(browserDashboardLocale("es;q=0, fr-CA;q=0.9"), "fr");
assert.equal(browserDashboardLocale(null), "en");
assert.equal(browserDashboardLocale("it", "fr"), "fr");
assert.ok(ACCOUNT_LANGUAGES.includes("es"));

assert.ok((ACCOUNT_LANGUAGES as readonly string[]).includes("fr"), "French is offered in Account settings");
assert.match(readFileSync(join(ROOT, "src/components/account/account-settings-view.tsx"), "utf8"), /<option value="fr">Français<\/option>/);
// The dashboard home and its quick actions follow the account language too.
for (const action of QUICK_ACTIONS) assert.ok(HOME_FR[action.label], `French text missing for the quick action "${action.label}"`);
const homeData = readFileSync(join(ROOT, "src/lib/dashboard/home-data.ts"), "utf8");
for (const match of homeData.matchAll(/(?:label|detail): "([^"]+)"/g)) {
  assert.ok(HOME_FR[match[1]], `French text missing for the dashboard home text "${match[1]}"`);
}
// Each KPI hint and the data-source line too ("No reviews yet." read in English before).
for (const match of homeData.matchAll(/(?:hint: |hint = |sourceLabel: |\? |: |emptyKpi\("[^"]+", )"([A-Z][^"]+\.)"/g)) {
  assert.ok(HOME_FR[match[1]], `French text missing for the dashboard home hint "${match[1]}"`);
}
assert.equal(homeText("Total Reach", "fr"), "Portée totale");
// Real workspaces never see sample (internal_mock) social analytics rows.
assert.match(readFileSync(join(ROOT, "src/lib/security/data-scope.ts"), "utf8"), /scope\.allowMockFallback \? \{\} : \{ source: \{ not: "internal_mock" as const \} \}/);
assert.match(readFileSync(join(ROOT, "src/lib/social/social-data.ts"), "utf8"), /const analyticsWhere = socialAnalyticsWhere\(scope\)/);
assert.equal([...homeData.matchAll(/prisma\.socialAnalyticsDaily\.(?:aggregate|findMany)\(\{\s*where: \{ \.\.\.socialWhere,/g)].length, 3);
// Seed report templates ("… Foundation") stay in the local demo.
assert.match(readFileSync(join(ROOT, "src/lib/reports/reporting-data.ts"), "utf8"), /scope\.allowMockFallback \? all : all\.filter\(\(t\) => !isSeedTemplate\(t\)\)/);
// One-click FR / EN switch: only supported locales, only the caller's own profile.
const switchAction = readFileSync(join(ROOT, "src/app/dashboard/language-actions.ts"), "utf8");
assert.match(switchAction, /if \(!isDashboardLocale\(raw\)\) return;/);
assert.match(switchAction, /where: \{ id: profileDetails\.id \}/, "the switch changes the caller's own profile only");
assert.match(readFileSync(join(ROOT, "src/components/layout/dashboard-topbar.tsx"), "utf8"), /<LanguageSwitch \/>/);
assert.equal(homeText("Total Reach", "en"), "Total Reach");

// No sample records on Services, Jobs or Integrations: staff open the real
// admin screens, a client sees its own services (scoped to its workspace).
const servicesLoader = readFileSync(join(ROOT, "src/lib/services/client-services.ts"), "utf8");
assert.match(servicesLoader, /where: \{ clientId, status: \{ not: "cancelled" \} \}/, "services are read for the one workspace only");
for (const [route, target] of [
  ["services", "/dashboard/admin/services"],
  ["jobs", "/dashboard/admin/jobs"],
  ["integrations", "/dashboard/admin/integrations"],
] as const) {
  const source = readFileSync(join(ROOT, `src/app/dashboard/${route}/page.tsx`), "utf8");
  assert.ok(source.includes(`redirect("${target}")`), `${route}: platform staff go to ${target}`);
  assert.doesNotMatch(source, /mock-data|FoundationNotice|DisabledActionButton/, `${route}: no sample records or dead buttons`);
}
assert.ok(!STAFF_ONLY_ROUTES.has("/dashboard/services"), "Services is a real client screen now");
// A real workspace (client or platform staff) never reaches a sample-data
// return: without a database its data scope is "unavailable".
const dataScope = readFileSync(join(ROOT, "src/lib/security/data-scope.ts"), "utf8");
for (const mode of ["platform_admin", "client_scoped"]) {
  const block = dataScope.slice(dataScope.indexOf(`case "${mode}":`), dataScope.indexOf(`case "${mode}":`) + 400);
  assert.match(block, /if \(!getPrisma\(\)\) return \{ kind: "unavailable"/, `${mode}: no database means unavailable, never sample rows`);
}
assert.match(readFileSync(join(ROOT, "src/lib/admin/admin-data.ts"), "utf8"), /function dbGateOrUnavailable\(\): AdminGate \{\n  if \(!getPrisma\(\)\) return \{ kind: "unavailable"/);
assert.match(readFileSync(join(ROOT, "src/lib/db/dashboard-data.ts"), "utf8"), /integrations\.length \|\| !scope\.allowMockFallback/);
// The Social inbox shows only Google reviews explicitly mapped to the selected brand.
const inboxData = readFileSync(join(ROOT, "src/lib/social/inbox/inbox-data.ts"), "utf8");
assert.match(inboxData, /businessBrandId, active: true/);
assert.match(inboxData, /reviewProfileId: \{ in: profileIds \}/);
assert.match(inboxData, /source: "google", locationId: \{ in: locationIds \}/);
assert.match(inboxData, /state: "unavailable"/);
assert.match(readFileSync(join(ROOT, "src/app/dashboard/social/inbox/page.tsx"), "utf8"), /getSocialInboxData\(access, brand\)/);
{
  const inboxView = readFileSync(join(ROOT, "src/components/social/inbox/social-inbox-view.tsx"), "utf8");
  assert.match(inboxView, /data.state !== "ready"/, "unresolved and unavailable inbox states are not rendered as empty");
  assert.match(inboxView, /data.mappingRequired/, "missing brand mapping is explicit");
  assert.match(inboxView, /markResolved\(ids\)/, "mark all as resolved works");
  assert.match(inboxView, /markRead\(ids\)/, "mark all as read works");
  assert.doesNotMatch(inboxView, /not available yet|pas encore offert/i);
}
{
  const service = readFileSync(join(ROOT, "src/lib/integrations/google-business/service.ts"), "utf8");
  assert.match(service, /businessBrandId: restriction === null \? \{ not: null \} : \{ in: \[\.\.\.restriction\] \}/);
  assert.match(service, /locationId: \{ in: visibleReviewLocationIds \?\? \[\] \}/);
  assert.match(service, /isBrandAllowed\(input\.restriction, target\.businessBrandId\)/);
  const action = readFileSync(join(ROOT, "src/app/dashboard/growth/reviews/actions.ts"), "utf8");
  assert.match(action, /loadBrandRestriction\(access\)/);
  const panel = readFileSync(join(ROOT, "src/components/reputation/google-business-panel.tsx"), "utf8");
  assert.match(panel, /assignGoogleBusinessLocationReviewProfileAction/);
  assert.match(panel, /Unassigned — hidden from brand inboxes/);
}
assert.match(readFileSync(join(ROOT, "src/app/dashboard/services/page.tsx"), "utf8"), /listClientServices\(access\.activeClientId\)/);

// Planning "best times" come from the brand's own measured posts, never a fixed pattern.
{
  const tuesday10 = (week: number) => ({ publishedAt: new Date(Date.UTC(2026, 10, 3 + week * 7, 15, 0)), engagement: 40 }); // Tue 10:00 Toronto
  const friday20 = (week: number) => ({ publishedAt: new Date(Date.UTC(2026, 10, 7 + week * 7, 1, 30)), engagement: 10 }); // Fri 20:30 Toronto
  const scores = bestTimeScores([0, 1, 2].map(tuesday10).concat([0, 1].map(friday20)), "America/Toronto");
  assert.ok(scores, "five measured posts are enough");
  assert.equal(scores!.sample, 5);
  assert.equal(scores!.scores[2][10], 1, "the best slot scores 1");
  assert.equal(scores!.scores[5][20], 0.25, "Friday 20:00 in Toronto");
  assert.equal(scores!.scores[0][3], 0, "an empty slot stays 0, nothing is invented");
  assert.equal(bestTimeScores([tuesday10(0)], "America/Toronto"), null, "too few posts: no best times");
  assert.equal(bestTimeScores([{ publishedAt: new Date(), engagement: null }, tuesday10(0)], "America/Toronto"), null);
  const planningView = readFileSync(join(ROOT, "src/components/social/planning/social-planning-view.tsx"), "utf8");
  assert.doesNotMatch(planningView, /not available yet/i, "every planning control works");
  assert.match(planningView, /heatFromScore\(data\.bestTimes\.scores/);
}


// Planning read state: no empty calendar, zero usage, or write/export controls
// when the active authorized brand or its data cannot be established.
{
  const states = [
    [false, null, [], "unavailable"],
    [false, "A", ["A"], "unavailable"],
    [true, null, [], "brand_unresolved"],
    [true, "A", [], "brand_unresolved"],
    [true, null, ["A"], "selection_required"],
    [true, "B", ["A"], "selection_required"],
    [true, "B", ["A", "C"], "selection_required"],
    [true, "A", ["A"], "ready"],
    [true, "B", ["A", "B"], "ready"],
    [true, "A", ["B", "A"], "ready"],
    [true, null, ["A", "B"], "selection_required"],
    [false, "B", ["A", "B"], "unavailable"],
  ] as const;
  for (const [database, active, allowed, expected] of states) {
    assert.equal(planningReadState(database, active, [...allowed]), expected);
  }
  for (const state of ["unavailable", "selection_required", "brand_unresolved"] as const) {
    assert.deepEqual(blockedPlanning(state), {
      state, posts: [], connectedPlatforms: [], postsUsedThisMonth: null,
      monthlyPostAllowance: null, bestTimes: null,
    });
  }
  const loader = readFileSync(join(ROOT, "src/lib/social/planning/planning-data.ts"), "utf8");
  const calendar = readFileSync(join(ROOT, "src/app/dashboard/social/calendar/page.tsx"), "utf8");
  const view = readFileSync(join(ROOT, "src/components/social/planning/social-planning-view.tsx"), "utf8");
  assert.match(calendar, /getSocialPlanningData\(access, brand\)/);
  assert.match(calendar, /requireWorkspacePermission\(\s*"view_social"/);
  assert.match(loader, /if \(state !== "ready"\) return blockedPlanning\(state\)/);
  assert.ok(loader.indexOf('if (state !== "ready")') < loader.indexOf("Promise.all("));
  assert.equal([...loader.matchAll(/clientId: access\.activeClientId,\s*businessBrandId: active\.id,/g)].length, 2);
  assert.match(loader, /return blockedPlanning\("unavailable"\)/);
  assert.doesNotMatch(loader, /postsUsedThisMonth: 0|emptyPlanning/);
  assert.ok(view.indexOf('if (data.state !== "ready")') < view.indexOf("return <ReadySocialPlanningView"));
  assert.match(view, /onClick=\{\(\) => router\.refresh\(\)\}/);
  console.log("planning read state: 15/15 fixtures and source guards passed");
}

// Growth plans: draft prices and the developer note are never shown to a client.
{
  const pricing = readFileSync(join(ROOT, "src/app/dashboard/growth/pricing/page.tsx"), "utf8");
  assert.doesNotMatch(pricing, /ModulePlaceholder/, "pricing renders the real catalog with an activation request, never a placeholder");
  assert.match(pricing, /demande=growth-plan/, "each plan carries a prefilled activation request when checkout is closed");
  assert.match(pricing, /const showPrices = checkoutEnabled \|\| access\.mode === "platform_admin"/);
  assert.doesNotMatch(pricing, /During the pilot|Prices are draft values|Prix provisoires/);
}

// Growth: every text built from its data has French, and the pages show one language.
{
  const missing: string[] = [];
  const needFrench = (text: string) => {
    // Words that are the same in French (Marketing, SEO) are listed as such.
    if (growthFr(text, true) === text && !(text in GROWTH_FR)) missing.push(text);
  };
  for (const stage of GROWTH_STAGES) [stage.title, stage.summary].forEach(needFrench);
  for (const plan of SERVICE_PLANS) plan.includes.forEach(needFrench);
  needFrench(ALL_IN_BUNDLE.summary);
  for (const module of GROWTH_MODULES) [module.title, module.summary].forEach(needFrench);
  for (const connector of CONNECTORS) needFrench(connector.purpose);
  Object.values(CONNECTOR_CATEGORY_LABELS).forEach(needFrench);
  for (const agent of AI_AGENTS) needFrench(agent.mission);
  assert.deepEqual(missing, [], "Growth texts without French");
  assert.equal(growthFr("Connecteurs · Connectors", true), "Connecteurs");
  assert.equal(growthFr("Connecteurs · Connectors", false), "Connectors");
  assert.equal(growthFr("Daily backups", false), "Daily backups", "English accounts keep English");
  assert.equal(growthFr("21 AI engines, autopilot agents and credit pricing.", true), "21 moteurs IA, agents en pilote automatique et prix des crédits.");
  for (const page of [
    "page.tsx",
    "connectors/page.tsx",
    "ai-engine/page.tsx",
    "pricing/page.tsx",
    "reviews/page.tsx",
    "conversations/page.tsx",
    "ads-manager/page.tsx",
    "audiences/page.tsx",
    "analytics/page.tsx",
  ]) {
    const source = readFileSync(join(ROOT, "src/app/dashboard/growth", page), "utf8");
    assert.match(source, /const fr = await growthReadsFrench\(access\);/, page);
    assert.match(source, /<GrowthHeader\s+fr=\{fr\}/, `${page}: header in one language`);
    // Text moved into a string must not keep an HTML entity ("&amp;" would show as is).
    assert.doesNotMatch(source, /(?:bi|growthFr)\("[^"]*&(?:amp|apos|quot|nbsp);/, `${page}: no HTML entity inside a string`);
  }
  for (const text of [
    "Listen to every customer, follow up thoughtfully, and manage your reputation through the TAKATAK ecosystem.",
    "Quick link builder",
    "Workspace selection required",
  ]) needFrench(text);
  assert.deepEqual(missing, [], "Growth page texts without French");
}

// Client screens show fixed texts in the account's language (French audit of 2026-11-30).
{
  const accountText = readFileSync(join(ROOT, "src/components/dashboard/account-text.tsx"), "utf8");
  assert.match(accountText, /inLanguage\(text, useDashboardLanguage\(\)\)/);
  for (const [file, text] of [
    ["src/app/dashboard/leads/campaigns/page.tsx", "Les campagnes qui vous amènent des prospects"],
    ["src/app/dashboard/leads/inbox/page.tsx", "Chaque demande et commande envoyée depuis votre site"],
    ["src/app/dashboard/local-listings/citations/audit/page.tsx", "Comparez les mentions des annuaires"],
    ["src/app/dashboard/customers/page.tsx", "Une fiche par client"],
    ["src/app/dashboard/beh4vior/page.tsx", "Recopiez les visages de la feuille"],
    ["src/app/dashboard/academy/page.tsx", "Votre compte TAKATAK reste la référence"],
  ] as const) {
    const source = readFileSync(join(ROOT, file), "utf8");
    assert.ok(source.includes(`<AccountText text="${text}`), `${file}: French first, one language shown`);
  }
  {
    const key = "files";
    const def = MODULE_PLACEHOLDERS[key];
    assert.equal(def.title.split(" · ").length, 2, `${key}: title in French and English`);
    assert.equal(def.purpose.split(" · ").length, 2, `${key}: purpose in French and English`);
  }
  const backups = readFileSync(join(ROOT, "src/app/dashboard/web-hosting/backups/page.tsx"), "utf8");
  assert.ok(!STAFF_ONLY_ROUTES.has("/dashboard/web-hosting/backups"), "Authorized clients can open backup requests");
  assert.match(backups, /say\("Sauvegardes et restauration · Backups and restoration"\)/);
  assert.match(backups, /say\("Demander une restauration · Request a restoration"\)/);
  const staging = readFileSync(join(ROOT, "src/app/dashboard/web-hosting/staging/page.tsx"), "utf8");
  assert.ok(!STAFF_ONLY_ROUTES.has("/dashboard/web-hosting/staging"), "Authorized clients can request staging");
  assert.match(staging, /say\("Préproduction · Staging"\)/);
  assert.match(staging, /say\("Demander un environnement de préproduction · Request a staging environment"\)/);
  const email = readFileSync(join(ROOT, "src/app/dashboard/hosting/email/page.tsx"), "utf8");
  assert.ok(!STAFF_ONLY_ROUTES.has("/dashboard/hosting/email"), "Authorized clients can open email accounts");
  assert.match(email, /say\("Comptes courriel · Email accounts"\)/);
  assert.match(email, /say\("Ouvrir le portail Upmind · Open the Upmind portal"\)/);
  for (const product of ["beh4vior", "sc4nner"]) {
    const source = readFileSync(join(ROOT, `src/app/dashboard/${product}/page.tsx`), "utf8");
    assert.doesNotMatch(source, /en test privé|in private testing/i);
    assert.match(source, /\/auth\/start/, `${product}: opens the connected experience`);
  }
}

// The "done by the team" box speaks the account's language only, never both at once.
{
  assert.equal(inLanguage("Mise en service · Setup timeline", "fr"), "Mise en service");
  assert.equal(inLanguage("Mise en service · Setup timeline", "en"), "Setup timeline");
  assert.equal(inLanguage("Brand Voice", "fr"), "Brand Voice", "a single-language title is kept");
  const placeholder = readFileSync(join(ROOT, "src/components/dashboard/module-placeholder.tsx"), "utf8");
  assert.match(placeholder, /const lang = useDashboardLanguage\(\);/);
  assert.match(placeholder, /\{inLanguage\(def\.title, lang\)\}/);
  assert.match(placeholder, /\{COPY\.notice\[lang\]\}/);
  assert.doesNotMatch(placeholder, /Fait par l’équipe TAKATAK · Done by the TAKATAK team/);
}

// Client screens never show a "français · English" pair as is: fixed pairs go through
// say() (server pages) or AccountText (client parts), so one language is shown.
{
  const INLINE_PAIR = />[^<{>]*[a-zà-ÿ’] · [A-Z][^<{]*</;
  const PROP_PAIR = /\b(title|subtitle|description|label|placeholder)="[^"]*[a-zà-ÿ’] · [A-Z][^"]*"/;
  // The "dashboard unavailable" screen shows before any account language can be read.
  const BOTH_ON_PURPOSE = new Set(["src/app/dashboard/layout.tsx"]);
  const shown: string[] = [];
  for (const path of clientPages) {
    const rel = relative(ROOT, path);
    if (!rel.endsWith(".tsx") || BOTH_ON_PURPOSE.has(rel)) continue;
    readFileSync(path, "utf8").split("\n").forEach((line, index) => {
      if (INLINE_PAIR.test(line) || PROP_PAIR.test(line)) shown.push(`${rel}:${index + 1}`);
    });
  }
  assert.deepEqual(shown, [], `pairs shown as is (wrap them with say() or AccountText):\n${shown.join("\n")}`);
  const helper = readFileSync(join(ROOT, "src/lib/dashboard/account-language.ts"), "utf8");
  assert.match(helper, /getServerAccessContext\(\)/, "say() reads the signed-in account, like the layout");
  assert.match(helper, /cache\(/, "one language read per request");
  const reports = readFileSync(join(ROOT, "src/app/dashboard/reports/page.tsx"), "utf8");
  assert.match(reports, /const say = await accountSay\(\);/);
  assert.ok(reports.includes('title={say("Rapports · Reports")}'));
  const quickLinks = readFileSync(join(ROOT, "src/components/dashboard/quick-links.tsx"), "utf8");
  assert.ok(quickLinks.includes('<AccountText text={link.label} />'), "quick links in the account's language");
  const home = readFileSync(join(ROOT, "src/components/dashboard/home/dashboard-home-view.tsx"), "utf8");
  for (const kpi of ["reach", "engagement", "conversions"]) {
    assert.ok(home.includes(`t(data.kpis.${kpi}.hint)`), `home: ${kpi} hint in the account's language`);
  }
  assert.ok(home.includes("t(data.kpis.avgRating.hint)") && home.includes("t(data.sourceLabel)"));
}

// SEO in the account's language: the site audit, the free tools and the provider pages.
{
  assert.equal(frenchAuditText("Responded with HTTP 200."), "Réponse HTTP 200.");
  assert.equal(frenchAuditText("57 characters. Aim for 20–65."), "57 caractères. Visez 20 à 65.");
  assert.equal(frenchAuditText("3 of 12 images have no alt attribute."), "3 image(s) sur 12 n’ont pas d’attribut alt.");
  assert.equal(frenchAuditText("Could not resolve exemple.ca. Check the domain and DNS."), "Impossible de trouver exemple.ca. Vérifiez le domaine et le DNS.");
  assert.equal(frenchAuditText("Unknown sentence."), "Unknown sentence.", "unknown text is kept");
  const auditSource = readFileSync(join(ROOT, "src/lib/seo/site-audit.ts"), "utf8");
  for (const match of auditSource.matchAll(/check\("([a-z0-9]+)", "/g)) {
    assert.ok(AUDIT_CHECK_LABEL_FR[match[1]], `French name missing for the audit check "${match[1]}"`);
  }
  for (const tool of SEO_FREE_TOOLS) assert.ok(SEO_TOOL_FR[tool.id], `French missing for the free SEO tool "${tool.id}"`);
  const tools = readFileSync(join(ROOT, "src/app/dashboard/seo/free-tools/tools-client.tsx"), "utf8");
  assert.ok(tools.includes("{name(t)}") && tools.includes("{about(t)}"), "free tools: names and descriptions in the account's language");
  const gated = readFileSync(join(ROOT, "src/components/growth/provider-gated-module.tsx"), "utf8");
  assert.match(gated, /fr: boolean;/, "provider pages need the account's language");
  for (const page of ["keywords", "backlinks"]) {
    const source = readFileSync(join(ROOT, `src/app/dashboard/seo/${page}/page.tsx`), "utf8");
    assert.match(source, /const fr = await growthReadsFrench\(access\);/);
    for (const match of source.matchAll(/\{ name: "([^"]+)", detail: "([^"]+)" \}/g)) {
      assert.equal(match[1].split(" · ").length, 2, `${page}: "${match[1]}" in French and English`);
      assert.equal(match[2].split(" · ").length, 2, `${page}: feature detail in French and English`);
    }
  }
  for (const file of ["src/components/growth/site-audit-form.tsx", "src/components/growth/pagespeed-form.tsx"]) {
    const source = readFileSync(join(ROOT, file), "utf8");
    assert.match(source, /const fr = useDashboardLanguage\(\) === "fr";/, `${file}: account language`);
    assert.doesNotMatch(source, /PAGESPEED_API_KEY/, `${file}: no setting names in front of a client`);
  }
}

// Leads, local listings, reports and Rentauto in the account's language.
{
  for (const key of Object.keys(LEAD_STATUS_LABELS)) assert.ok(LEAD_STATUS_FR[key], `French missing for the lead status "${key}"`);
  for (const key of Object.keys(LEAD_PRIORITY_LABELS)) assert.ok(LEAD_PRIORITY_FR[key], `French missing for the lead priority "${key}"`);
  assert.equal(leadStatusPair("won_internal"), "Gagné (interne) · Won (internal only)");
  // Every status/type label of these lists has its French (shown through <AccountWord>).
  for (const mod of [reportStatus, listingStatus, leadStatus, webStatus] as Array<Record<string, unknown>>) {
    for (const [name, value] of Object.entries(mod)) {
      if (!name.endsWith("_LABELS") || /^LEAD_(STATUS|PRIORITY)_LABELS$/.test(name) || typeof value !== "object" || !value) continue;
      for (const label of Object.values(value as Record<string, string>)) {
        assert.ok(DASHBOARD_WORDS_FR[label], `French missing for the dashboard label "${label}" (${name})`);
      }
    }
  }
  assert.equal(dashboardWord("Draft", "fr"), "Brouillon");
  // A component never ends up pasted inside a string ("$<AccountWord …").
  for (const path of [...clientPages, ...sharedComponents]) {
    assert.doesNotMatch(readFileSync(path, "utf8"), /\$<Account(Word|Text)/, `${relative(ROOT, path)}: component inside a template string`);
  }
  assert.equal(dashboardWord("Draft", "en"), "Draft");
  for (const file of ["src/components/reports/report-draft-card.tsx", "src/components/local-listings/review-card.tsx", "src/components/leads/lead-source-card.tsx"]) {
    assert.match(readFileSync(join(ROOT, file), "utf8"), /<AccountWord text=\{/, `${file}: labels in the account's language`);
  }
  const rentauto = readFileSync(join(ROOT, "src/app/dashboard/rentauto/page.tsx"), "utf8");
  assert.match(rentauto, /const lang = await getAccountLanguage\(\);/);
  assert.doesNotMatch(rentauto, /\{(money|when|dateRange|sentenceStatus)\([^{}]*[^g]\)\}/, "Rentauto: every date, amount and status gets the account's language");
}

// Every client screen: every fixed text given to w() or say() is a pair or has its French.
{
  const FRENCH = /[àâçéèêëîïôûùüÿœæ«»]|\b(le|la|les|des|du|une|et|pour|avec|vos|votre|aucun|aucune|pas|est|sont|dans|sur|aux|ici|cette|ces)\b/i;
  // An English sentence with an accented name ("Montréal time") still needs its French.
  const READS_ENGLISH = (text: string) =>
    (text.match(/\b(the|and|your|with|by|of|to|for|from|before|after|is|are|not|this|each|every|per|in|on)\b/gi) ?? []).length >= 2 &&
    !/\b(le|la|les|des|du|une|et|pour|avec|vos|votre|est|sont|dans|sur|aux)\b/i.test(text);
  // Names that read the same in both languages (brands, products, models).
  const PROPER_NAMES = new Set([
    "GROUPE TAKATAK / LEARNING HUB", "TAKATAK Academy", "TAKATAK ADS", "AI Studio", "GROUPE TAKATAK / FAMILY",
    "TAKATAK Community Content Engine", "TAK-TAK", "Aofa USB plug-and-play scanner variant", "U20 USB/2.4 GHz 2D scanner",
    "Canon PIXMA TR4720", "Brother HL-L2405W", "MUNBYN RW403B", "Rentauto", "Stripe Connect", "GROUPE TAKATAK / ATELIER", "← TAKATAKSTUDIO", "ALKAO — Billetterie",
  ]);
  const missing: string[] = [];
  for (const path of [...files(join(ROOT, "src/components")), ...files(join(ROOT, "src/app/dashboard"))]) {
    for (const match of readFileSync(path, "utf8").matchAll(/\b(?:w|say)\(("(?:[^"\\]|\\.)*")\)/g)) {
      const text = JSON.parse(match[1]) as string;
      if (text.split(" · ").length === 2 || DASHBOARD_WORDS_FR[text] || NAV_FR[text] || PROPER_NAMES.has(text) || (FRENCH.test(text) && !READS_ENGLISH(text))) continue;
      missing.push(`${relative(ROOT, path)}: ${text}`);
    }
  }
  assert.deepEqual(missing, [], `French missing for:\n${missing.join("\n")}`);
  assert.equal(dashboardWord("Actif · Active", "fr"), "Actif");
  assert.equal(dashboardWord("Close", "fr"), "Fermer");
  assert.equal(dashboardWord("Close", "en"), "Close");
  assert.equal(dashboardWord("No", "fr"), "Non", "Yes / No answers");
  // styled-jsx blocks stay template literals (never w(...)).
  for (const path of files(join(ROOT, "src/components"))) {
    assert.doesNotMatch(readFileSync(path, "utf8"), /<style jsx[^>]*>\{w\(/, `${relative(ROOT, path)}: CSS inside w()`);
  }
}

// A sentence is never cut around a value into "français · English" pieces: the
// French and English sides each stay one whole sentence (a template pair).
{
  const split: string[] = [];
  for (const path of [...files(join(ROOT, "src/components")), ...files(join(ROOT, "src/app/dashboard"))]) {
    const source = readFileSync(path, "utf8");
    if (/\{(w|say)\("[^"]* · [^"]*"\)\}\{" "\}\{[^{}]+\}\{" "\}\{(w|say)\("[^"]* · /.test(source)) split.push(relative(ROOT, path));
    if (/\{(w|say)\("[^"]*· ·[^"]*"\)\}/.test(source)) split.push(relative(ROOT, path));
  }
  assert.deepEqual(split, [], `pair split around a value:\n${split.join("\n")}`);
  // Menu tooltips show the translated label, and dashboardWord() knows the menu names.
  assert.doesNotMatch(readFileSync(join(ROOT, "src/components/layout/dashboard-sidebar.tsx"), "utf8"), /title=\{item\.label\}/);
  assert.equal(dashboardWord("Analytics", "fr"), "Statistiques");
  // No server setting name reaches a Food Hub client.
  assert.doesNotMatch(readFileSync(join(ROOT, "src/app/dashboard/food-hub/layout.tsx"), "utf8"), /FOOD_HUB_OWNER_EMAILS/);
  assert.doesNotMatch(readFileSync(join(ROOT, "src/lib/food-hub/access.ts"), "utf8"), /message: "[^"]*DATABASE_URL/);
  // Browser tab titles follow the account's language ("Food Hub — TAKATAK" reads the same in both).
  for (const path of files(join(ROOT, "src/app/dashboard")).filter((p) => !relative(ROOT, p).startsWith("src/app/dashboard/admin/") && !p.endsWith("food-hub/layout.tsx"))) {
    assert.doesNotMatch(readFileSync(path, "utf8"), /export const metadata\s*=\s*\{[^}]*title:/, `${relative(ROOT, path)}: fixed tab title`);
  }
}

// Metric labels are localized and zero baselines are not assigned a false percentage.
assert.equal(formatChangePct(1, 0, "fr-CA")?.label, "Nouveau", "zero baseline is not presented as a false 100% increase");
assert.equal(formatChangePct(0, 0, "en-CA")?.label, "0%");
assert.equal(
  formatChangePct(1.5, 1, "fr-CA")?.label,
  new Intl.NumberFormat("fr-CA", { style: "percent", maximumFractionDigits: 0 }).format(0.5),
);
assert.equal(
  formatCompactNumber(1500, "fr-CA"),
  new Intl.NumberFormat("fr-CA", { notation: "compact", maximumFractionDigits: 1 }).format(1500),
);
assert.equal(
  formatChangePoints(4.2, 3.7, "fr-CA")?.label,
  new Intl.NumberFormat("fr-CA", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(0.5),
);

// Date-only expiries use UTC calendar days, not elapsed 24-hour periods.
const lateUtcToday = new Date("2026-11-21T23:59:59.000Z");
assert.equal(daysUntilCalendarDate("2026-11-21", lateUtcToday), 0);
assert.equal(daysLeft("2026-11-21", "en-CA", lateUtcToday), "0 days left");
assert.equal(daysLeft("2026-11-22", "en-CA", lateUtcToday), "1 day left");
assert.equal(daysLeft("2026-11-20", "en-CA", lateUtcToday), "Expired");
assert.equal(daysLeft("2026-11-21", "fr-CA", lateUtcToday), "0 jours restants");
assert.equal(daysLeft("2026-11-21", "es-CA", lateUtcToday), "0 días restantes");
assert.equal(daysUntil("2026-11-22", "fr-CA", lateUtcToday), "dans 1 jour");
assert.equal(daysUntil("2026-11-20", "es-CA", lateUtcToday), "hace 1 día");
const expiryDomain = (expiresAt: string): DomainSummary => ({
  id: "expiry-test", domainName: "example.ca", brandName: null, brandWebsite: null,
  brandCategory: null, brandTimezone: "UTC", brandImageUrl: null, registrar: "test",
  status: "tracked", dnsStatus: "valid", sslStatus: "valid", autoRenew: false,
  expiresAt, createdAt: null,
});
assert.equal(isExpiringSoon(expiryDomain("2026-11-21"), lateUtcToday), true);
assert.equal(formatCalendarDate("2026-12-17", "en-CA").includes("17"), true);
assert.equal(formatCalendarDate("2026-12-17", "fr-CA").includes("17"), true);
assert.equal(formatCalendarDate("2026-12-17", "fr-CA").includes("16"), false);
assert.equal(
  formatRelativeTime("2026-12-17T11:57:00.000Z", "fr-CA", new Date("2026-12-17T12:00:00.000Z")).includes("3"),
  true,
  "relative time uses the requested locale",
);

// Core dashboard data integrity: impossible calendar dates are rejected and
// intent/internal lead statuses are never presented as confirmed conversions.
assert.deepEqual(
  resolveDashboardRange("2026-02-31", "2026-03-10"),
  { from: "2026-02-08", to: "2026-03-10" },
  "an impossible date falls back to the 30-day window",
);
assert.deepEqual(
  resolveDashboardRange("2024-02-29", "2024-03-01"),
  { from: "2024-02-29", to: "2024-03-01" },
  "a valid leap day is preserved",
);
assert.deepEqual(
  resolveDashboardRange("2026-03-10", "2026-03-09"),
  { from: "2026-02-07", to: "2026-03-09" },
  "a reversed range falls back to the default window",
);
const unavailableConversions = unavailableConversionsKpi();
assert.equal(unavailableConversions.value, null);
assert.equal(unavailableConversions.previous, null);
assert.equal(unavailableConversions.available, false);
assert.equal(unavailableConversions.href, "/dashboard/leads/inbox");
assert.equal(
  unavailableConversions.hint,
  "Confirmed conversions are unavailable until a server-confirmed receipt is connected.",
);
assert.equal(
  HOME_FR[unavailableConversions.hint],
  "Les conversions confirmées seront affichées lorsqu’un reçu de conversion validé par le serveur sera branché.",
  "conversion availability copy is translated into French",
);

console.log(
  `dashboard client labels: ok (${clientPages.length} client screens and ${sharedComponents.length} shared components scanned, ${STAFF_ONLY_ROUTES.size} staff-only)`,
);
