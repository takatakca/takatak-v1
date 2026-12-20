// Mobile header must not flicker while scrolling: tucking the search row and
// the category rail must never change the header's height (a height change
// made Chrome shift the scroll position, which toggled the header back and
// forth), and the compact nav switch needs two thresholds.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");
let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok ${name}`);
}

const header = read("src/components/website/layout/SiteHeader.tsx");
const heightHook = read("src/components/website/premium/CategoryNavigator.tsx");

check("tucked extras fade out instead of collapsing the header", () => {
  assert.doesNotMatch(header, /grid-rows-\[0fr\]/, "no collapsing grid row");
  assert.match(header, /data-\[tucked=true\]:opacity-0/);
  assert.match(header, /inert=\{hideExtras \? true : undefined\}/);
  assert.match(header, /style=\{hideExtras \? \{ backgroundColor: "transparent" \} : undefined\}/);
  assert.match(header, /hideExtras \? "pointer-events-none" : ""/, "taps reach the page under the faded area");
  assert.match(header, /className=\{`pointer-events-auto mx-auto flex/, "the nav row stays usable");
});

check("the compact header keeps the menu and all language choices available at 320px", () => {
  assert.match(header, /<TakatakLogo wordmarkClassName="max-\[384px\]:hidden"/);
  assert.match(header, /<LanguageSwitcher [^>]*compact/);
  assert.match(header, /aria-controls="tk-site-menu"/);
  assert.match(header, /es: "Inicio de TAKATAK"/);
});

check("the compact nav switch has two thresholds", () => {
  assert.match(header, /setScrolled\(\(was\) => \(was \? y > 4 : y > 24\)\)/);
});

check("scroll work is coalesced to one animation frame and cancelled on cleanup", () => {
  assert.match(header, /let scrollFrame: number \| null = null/);
  assert.match(header, /window\.requestAnimationFrame/);
  assert.match(header, /if \(scrollFrame !== null\) return/);
  assert.match(header, /window\.cancelAnimationFrame\(scrollFrame\)/);
});

check("sticky section bars follow the visible header height", () => {
  assert.match(heightHook, /header\.dataset\.tuckedHeader === "true"/);
  assert.match(heightHook, /attributeFilter: \["data-tucked-header"\]/);
  assert.match(read("src/components/website/funnel/HomeSectionNav.tsx"), /transition: "top 300ms ease-out"/);
});

console.log(`\n${passed} header scroll checks passed`);
