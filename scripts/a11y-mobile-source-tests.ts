import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");
let passed = 0;

function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok ${name}`);
}

const primitive = read("src/components/ui/accessible-dialog.tsx");
const sidebar = read("src/components/layout/dashboard-sidebar.tsx");
const promo = read("src/components/website/promotions/SignupPromoModal.tsx");
const confirmation = read("src/components/team/confirmation-dialog.tsx");
const siteShell = read("src/components/website/layout/SiteShell.tsx");
const dashboardShell = read("src/components/layout/dashboard-shell.tsx");
const profile = read("src/components/layout/user-profile-menu.tsx");
const topbar = read("src/components/layout/dashboard-topbar.tsx");
const websiteLayout = read("src/app/(website)/layout.tsx");
const header = read("src/components/website/layout/SiteHeader.tsx");
const websiteCss = read("src/app/(website)/website.css");

check("shared dialog owns portal, modal semantics and a non-focusable backdrop", () => {
  assert.match(primitive, /createPortal\(/);
  assert.match(primitive, /aria-modal="true"/);
  assert.match(primitive, /data-accessible-dialog-backdrop/);
  assert.doesNotMatch(primitive, /<button[^>]+data-accessible-dialog-backdrop/);
});

check("shared dialog traps Tab and restores the opener", () => {
  assert.match(primitive, /event\.key !== "Tab"/);
  assert.match(primitive, /event\.shiftKey/);
  assert.match(primitive, /previouslyFocused\.focus/);
  assert.match(primitive, /data-dialog-initial-focus/);
});

check("shared dialog locks scroll, isolates background and supports gated Escape", () => {
  assert.match(primitive, /document\.body\.style\.overflow = "hidden"/);
  assert.match(primitive, /element\.inert = true/);
  assert.match(primitive, /closeOnEscape/);
  assert.match(primitive, /event\.key !== "Escape"/);
});

for (const [name, source] of [
  ["mobile sidebar", sidebar],
  ["signup promo", promo],
  ["confirmation", confirmation],
] as const) {
  check(`${name} uses the shared accessible dialog`, () => {
    assert.match(source, /AccessibleDialog/);
    assert.match(source, /data-dialog-initial-focus/);
  });
}

check("destructive confirmation cannot dismiss while loading", () => {
  assert.match(confirmation, /closeOnEscape=\{!loading\}/);
  assert.match(confirmation, /closeOnBackdrop=\{!loading\}/);
  assert.match(confirmation, /role="alertdialog"/);
});

check("public and dashboard shells expose focus-visible skip links and main targets", () => {
  assert.match(websiteLayout, /href="#main-content"/);
  assert.match(websiteLayout, /focus:not-sr-only/);
  assert.ok(
    websiteLayout.indexOf('href="#main-content"') < websiteLayout.indexOf("<PromoTopBar"),
    "public skip link must precede promo controls",
  );
  assert.match(siteShell, /<main id="main-content" tabIndex=\{-1\}/);
  assert.match(dashboardShell, /href="#main-content"/);
  assert.match(dashboardShell, /<main id="main-content" tabIndex=\{-1\}/);
});

check("profile popup is a disclosure, not a partial ARIA menu", () => {
  assert.match(profile, /aria-controls="user-profile-panel"/);
  assert.match(profile, /triggerReference\.current\?\.focus/);
  assert.doesNotMatch(profile, /role="menu"/);
  assert.doesNotMatch(profile, /role="menuitem"/);
  assert.doesNotMatch(profile, /aria-haspopup="menu"/);
});

check("date range popup is a named dialog with focus entry and return", () => {
  assert.match(topbar, /aria-haspopup="dialog"/);
  assert.match(topbar, /aria-controls="dashboard-date-range-dialog"/);
  assert.match(topbar, /role="dialog"/);
  assert.match(topbar, /aria-labelledby="dashboard-date-range-title"/);
  assert.match(topbar, /querySelector<HTMLInputElement>\("input"\)\?\.focus/);
  assert.match(topbar, /triggerRef\.current\?\.focus/);
});

check("website layout starts independent request work concurrently without caching session", () => {
  assert.match(websiteLayout, /Promise\.all\(\[/);
  assert.match(websiteLayout, /getWebsiteSession\(\),[\s\S]*loadPublicCatalogRows\(\),[\s\S]*headers\(\)/);
  assert.doesNotMatch(websiteLayout, /cache\(getWebsiteSession|unstable_cache\([\s\S]{0,120}getWebsiteSession/);
});

check("header scroll work is coalesced to one animation frame", () => {
  assert.match(header, /scrollFrame/);
  assert.match(header, /requestAnimationFrame/);
  assert.match(header, /cancelAnimationFrame/);
  assert.match(header, /setScrolled\(\(was\) => \(was \? y > 4 : y > 24\)\)/);
});

check("will-change is not permanently allocated to reveal or tilt surfaces", () => {
  assert.doesNotMatch(websiteCss, /will-change:\s*opacity,\s*transform/);
  assert.doesNotMatch(websiteCss, /\.tk-tilt\s*\{[^}]*will-change:/s);
  assert.match(websiteCss, /\.tk-tilt:is\(:hover, :focus-within\) \{ will-change: transform; \}/);
});

console.log(`\n${passed} TAKATAK mobile accessibility/performance source checks passed`);
