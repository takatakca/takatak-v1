// Static contract checks for account-gated TAKATAK SEO free tools.
// Run with: npm run qa:seo-free-tools
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SEO_CATEGORIES, SEO_FREE_TOOLS } from "../src/lib/seo/free-tools-catalog";
import { parsePublicSitemap } from "../src/lib/web-hosting/sitemap";

const source = (path:string)=>readFileSync(path,"utf8");
assert.equal(SEO_CATEGORIES.length,4,"All required groups should be present.");
assert.equal(SEO_FREE_TOOLS.length,23,"All 23 requested free tools should be represented.");
assert.equal(new Set(SEO_FREE_TOOLS.map(t=>t.id)).size,23,"Tool ids are unique.");
for(const tool of SEO_FREE_TOOLS){
 assert.ok(tool.title.length>4&&tool.description.length>15,tool.id+" has clear copy");
 assert.ok(SEO_CATEGORIES.includes(tool.category),tool.id+" is in a valid category");
 assert.ok(["live","generator","text","provider"].includes(tool.mode),tool.id+" has an honest execution mode");
}
assert.equal(SEO_FREE_TOOLS.filter(t=>t.mode==="live").length,9);
assert.equal(SEO_FREE_TOOLS.filter(t=>t.mode==="generator").length,4);
assert.equal(SEO_FREE_TOOLS.filter(t=>t.mode==="text").length,2);
assert.equal(SEO_FREE_TOOLS.filter(t=>t.mode==="provider").length,8);

const privatePage=source("src/app/dashboard/seo/free-tools/page.tsx");
// The public page renders FreeToolsBoard (French and English copy).
const publicPage=source("src/app/(website)/free-tools/page.tsx")+source("src/components/website/seo/FreeToolsBoard.tsx");
const action=source("src/app/dashboard/seo/free-tools/actions.ts");
const portfolio=source("src/lib/seo/seotakatak-bridge.ts");
assert.match(privatePage,/requireGrowthAccess\(/,"Dashboard route uses existing TAKATAK Auth");
assert.match(privatePage,/access.mode!=="client_scoped"/,"Dashboard requires a selected tenant");
assert.match(publicPage,/href="\/register"/,"Public directory links to TAKATAK registration");
assert.match(action,/access.mode!=="client_scoped"/,"Server action rechecks tenant");
assert.match(action,/fetchPublicPage\(/,"Live scanning reuses pinned-address fetch");
assert.match(action,/listGoogleLinkedSites\(access.activeClientId, await loadBrandRestriction\(access\)\)/,"Google inspection uses verified properties scoped to the workspace and brands");
assert.match(portfolio,/tenant_id:input.tenantId/,"SEO API token derives tenant from trusted access");
assert.match(portfolio,/manage_integrations/,"Portfolio writes require authorization");
const portfolioActions=source("src/app/dashboard/seo/portfolio/actions.ts");
const portfolioPage=source("src/app/dashboard/seo/portfolio/page.tsx");
const evidencePage=source("src/app/dashboard/seo/portfolio/[siteId]/page.tsx");
const csvRoute=source("src/app/api/seo/sites/[siteId]/opportunities.csv/route.ts");
assert.match(portfolio,/permissions:input.ingest\?\["seo:import"\]/,"Ingest-only scope is separate from a manager token");
assert.match(portfolio,/getSeoEvidenceSummary/,"Evidence is requested from server-side backend");
assert.match(portfolio,/downloadSeoOpportunities/,"CSV download stays server side");
assert.match(portfolioActions,/listGoogleLinkedSites\(access.activeClientId, await loadBrandRestriction\(access\)\)/,"Google queries scoped to active client and brands");
assert.match(portfolioActions,/fetchSearchQueries\(/,"Importer reads actual Google Search Console");
assert.match(portfolioActions,/hostname\(s.domain\)===hostname\(site.domain\)/,"Imported property must match managed site domain");
assert.match(portfolioPage,/importSeoSearchConsoleQueries/,"Portfolio exposes real import action");
assert.match(evidencePage,/view_reports/,"Evidence requires report permission");
assert.match(csvRoute,/downloadSeoOpportunities/,"CSV route uses signed secure server adapter");
assert.match(csvRoute,/Cache-Control.*private, no-store/,"CSV is never publicly cached");
const backlinkActions=source("src/app/dashboard/seo/portfolio/[siteId]/actions.ts");
const backlinkPage=source("src/app/dashboard/seo/portfolio/[siteId]/page.tsx");
assert.match(portfolio,/getSeoProspects/,"Backlink prospects are sourced from scoped SEO backend");
assert.match(portfolio,/updateSeoProspectStatus/,"Backlink status changes pass through signed server bridge");
assert.match(backlinkActions,/addSeoProspect/,"Editorial prospects have a real create action");
assert.match(backlinkPage,/changeBacklinkProspectStatus/,"Editorial status updates are live");
assert.doesNotMatch(backlinkPage,/<option value="earned">/,"Unverified backlinks must not be marked earned");
const domainActions=source("src/app/dashboard/seo/portfolio/[siteId]/actions.ts");
assert.match(portfolio,/getSeoDomainVerification/,"DNS challenges are requested via TAKATAK signed backend");
assert.match(portfolio,/manageSeoDomainVerification/,"Domain verification action uses the server-only bridge");
assert.match(backlinkPage,/Verify domain ownership \(DNS TXT\)/,"Client dashboard offers real DNS verification instructions");
assert.match(domainActions,/changeSeoDomainVerification/,"DNS verification uses authenticated server action");
const contentActions=source("src/app/dashboard/seo/portfolio/[siteId]/actions.ts");
assert.match(portfolio,/getSeoContentBriefs/,"Draft briefs are read from the tenant-scoped backend");
assert.match(portfolio,/addSeoContentBrief/,"Draft briefs are saved through signed TAKATAK service");
assert.match(contentActions,/createSeoContentBrief/,"Client can submit a brief through a real server action");
assert.match(backlinkPage,/Draft only — not published/,"Content brief UI does not claim automated publishing");
assert.match(portfolio,/removeSeoManagedSite/,"Domain-confirmed deletion uses only the signed tenant-scoped SEO backend");
assert.match(portfolioActions,/deleteSeoManagedSite/,"SEO site deletion is a real server action");
assert.match(portfolioPage,/approveDeletion/,"Destructive action requires separate affirmative confirmation");
assert.match(portfolioPage,/confirmDomain/,"Destructive action requires the exact site domain");
assert.match(portfolio,/decideSeoContentBrief/,"Human review decision goes through signed backend");
assert.match(contentActions,/reviewSeoContentBrief/,"Human review submission has a real server action");
assert.match(backlinkPage,/Approved for editorial planning — not published/,"Approval never misrepresents CMS publication");
const seoJsonExport=source("src/app/api/seo/sites/[siteId]/snapshot.json/route.ts");
assert.match(portfolio,/downloadSeoSiteSnapshot/,"SEO snapshot is requested from server-only signed bridge");
assert.match(portfolio,/view_reports/,"Data export requires active report access");
assert.match(evidencePage,/snapshot\.json/,"Client report offers honest, capped SEO JSON export");
assert.match(seoJsonExport,/Cache-Control.*private, no-store/,"Client SEO export is never cached publicly");
assert.match(seoJsonExport,/downloadSeoSiteSnapshot/,"JSON export route verifies tenant-scoped backend access");

const auditHistoryListRoute=source("src/app/api/seo/sites/[siteId]/audit/history/route.ts");
const auditHistoryCsvRoute=source("src/app/api/seo/sites/[siteId]/audit/history/[snapshotId]/export/route.ts");
assert.match(portfolio,/auditHistoryPath=/,"Snapshot history uses an exact route allowlist");
assert.match(portfolio,/getSeoAuditHistorySnapshots/,"Snapshot history listing uses the signed tenant bridge");
assert.match(portfolio,/downloadSeoAuditHistoryCsv/,"Snapshot CSV uses a dedicated raw-response bridge");
assert.match(portfolio,/maxBytes=2_000_000/,"Snapshot CSV is bounded to two megabytes");
assert.match(portfolio,/getReader\(\)/,"Snapshot CSV is size-limited while streaming");
assert.match(portfolio,/redirect:"error"/,"Snapshot CSV refuses redirects");
assert.match(portfolio,/contentType!=="text\/csv"/,"Snapshot CSV validates its response media type");
assert.match(evidencePage,/audit\/history/,"Client SEO report exposes stored audit snapshot downloads");
assert.ok(portfolio.includes('if((workspaceExportPath||auditHistoryPath||path.endsWith("/summary"))&&!hasEffectivePermission(access,"view_reports"))'),"Snapshot listing requires the active workspace report permission");
assert.ok(portfolio.includes("SEO_AUDIT_HISTORY_TIMEOUT_MS=28_000"),"History bridge timeout is 28 seconds.");
assert.ok(portfolio.includes("SEO_AUDIT_CSV_TIMEOUT_MS=38_000"),"CSV bridge timeout is 38 seconds.");
assert.ok(portfolio.includes("createSeoAuditHistoryClient"),"Snapshot operations use the injectable production bridge.");
const historyClientSource = portfolio.slice(portfolio.indexOf("export function createSeoAuditHistoryClient"));
assert.ok(!historyClientSource.includes("listSeoManagedSites("),"History and CSV rely on backend signed site ownership without a duplicate portfolio request.");
const interrepoTest = source("scripts/seotakatak-interrepo-tests.ts");
assert.ok(interrepoTest.includes("real SEO HTTP route"),"Inter-repo test exercises the signed bridge against real SEO HTTP.");
assert.ok(interrepoTest.includes("2_000_000"),"Inter-repo test checks the CSV size boundary.");
assert.ok(interrepoTest.includes("Tenant A cannot read Tenant B site"),"Inter-repo test checks tenant isolation.");
const ciSource = source(".github/workflows/ci.yml");
assert.ok(ciSource.includes("b1483573422d7fe0e3dc7699ea56515336ce2ead"),"CI pins the exact SEO harness commit.");
assert.ok(ciSource.includes("SEOTAKATAK V1 inter-repo HTTP integration"),"CI runs the inter-repo HTTP suite.");
assert.match(auditHistoryListRoute,/private, no-store/,"Snapshot listing is private and never cached");
assert.match(auditHistoryCsvRoute,/downloadSeoAuditHistoryCsv/,"CSV route calls the dedicated raw-response bridge");
assert.match(auditHistoryCsvRoute,/text\/csv/,"CSV route serves only CSV output");
assert.match(auditHistoryCsvRoute,/private, no-store/,"Audit CSV downloads are private and never cached");

const exportsPage=source("src/app/dashboard/seo/exports/page.tsx");
const exportsRoute=source("src/app/api/seo/workspace/export/[collection]/route.ts");
assert.match(portfolio,/getSeoWorkspaceExportPage/,"Workspace export stays server-side and signed");
assert.match(portfolioPage,/\/dashboard\/seo\/exports/,"Portfolio links to paginated client export");
assert.match(exportsPage,/requireGrowthAccess/,"Workspace export dashboard requires TAKATAK session");
assert.match(exportsPage,/view_reports/,"Workspace export dashboard requires report permission");
assert.match(exportsRoute,/getSeoWorkspaceExportPage/,"JSON download route uses authorized backend");
assert.match(exportsRoute,/Cache-Control.*private, no-store/,"Workspace exports must not be cached");
const deletionPage=source("src/app/dashboard/seo/deletions/page.tsx");
assert.match(portfolio,/getSeoDeletionReceipts/,"Server-only bridge reads scoped deletion receipts");
assert.match(portfolio,/deletionReceiptsPath/,"Audit API paths must be strictly allowlisted");
assert.match(portfolio,/manage_integrations/,"Audit requires client-scoped manage permission");
assert.match(portfolioPage,/\/dashboard\/seo\/deletions/,"Portfolio links to deletion receipts");
assert.match(deletionPage,/requireGrowthAccess/,"Deletion receipts require TAKATAK Auth");
assert.match(deletionPage,/operational database receipts/,"Audit UI does not claim regulatory erasure certification");
const origins = new Set(["https://example.com", "https://www.example.com"]);
assert.deepEqual(parsePublicSitemap(`<?xml version="1.0"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/page?a=1&amp;b=2</loc></url>
  <url><loc>https://example.com/page?a=1&#38;b=2#same-page</loc></url>
  <url><loc>https://www.example.com/autre</loc></url>
  <url><loc>https://other.example.com/other</loc></url>
  <url><loc>https://user@example.com/private</loc></url>
  <url><loc:extension>https://example.com/extension</loc:extension></url>
  <!-- <url><loc>https://example.com/comment</loc></url> -->
</urlset>`, origins), {
  kind: "pages", urls: ["https://example.com/page?a=1&b=2", "https://www.example.com/autre"], scopedOut: true,
});
assert.deepEqual(parsePublicSitemap(`<sitemapindex>
  <sitemap><loc>https://example.com/pages.xml</loc></sitemap>
  <sitemap><loc>http://example.com/plain.xml</loc></sitemap>
</sitemapindex>`, origins), {
  kind: "index", urls: ["https://example.com/pages.xml"], scopedOut: true,
});
assert.equal(parsePublicSitemap("<!DOCTYPE urlset><urlset></urlset>", origins), null);
assert.equal(parsePublicSitemap("<html><body><urlset></urlset></body></html>", origins), null);
console.log("SEO free tools: 23 catalog entries, TAKATAK access contracts, and sitemap parsing PASS");
