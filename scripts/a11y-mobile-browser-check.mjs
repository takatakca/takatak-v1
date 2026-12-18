#!/usr/bin/env node

import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = process.cwd();
const toolsRoot = process.env.A11Y_BROWSER_TOOLS_ROOT;
if (!toolsRoot) {
  throw new Error("A11Y_BROWSER_TOOLS_ROOT must point to a temporary install containing playwright, axe-core and esbuild.");
}

const toolRequire = createRequire(path.join(toolsRoot, "package.json"));
const { chromium } = toolRequire("playwright");
const { build } = toolRequire("esbuild");
const axeSource = await readFile(toolRequire.resolve("axe-core/axe.min.js"), "utf8");
const temp = await mkdtemp(path.join(os.tmpdir(), "takatak-a11y-mobile-"));
const bundlePath = path.join(temp, "harness.js");

const entry = String.raw`
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { AccessibleDialog } from "./src/components/ui/accessible-dialog";

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button id="dialog-trigger" type="button" onClick={() => setOpen(true)}>Open dialog</button>
      <a id="background-link" href="#background-target">Background destination</a>
      <p id="background-target">Background target</p>
      <AccessibleDialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="harness-dialog-title"
        describedBy="harness-dialog-description"
        overlayClassName="harness-overlay"
        backdropClassName="harness-backdrop"
        panelClassName="harness-panel"
      >
        <h1 id="harness-dialog-title">Confirm action</h1>
        <p id="harness-dialog-description">Keyboard focus stays inside until the dialog closes.</p>
        <button id="dialog-first" data-dialog-initial-focus type="button" onClick={() => setOpen(false)}>Cancel</button>
        <button id="dialog-last" type="button">Proceed</button>
      </AccessibleDialog>
    </>
  );
}

createRoot(document.getElementById("app")).render(<Harness />);
`;

await build({
  stdin: {
    contents: entry,
    resolveDir: ROOT,
    sourcefile: "a11y-mobile-harness.tsx",
    loader: "tsx",
  },
  bundle: true,
  platform: "browser",
  format: "iife",
  outfile: bundlePath,
  logLevel: "silent",
});

const bundle = await readFile(bundlePath);
const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>TAKATAK accessibility harness</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: #0f172a; background: #fff; }
    #app { padding: 16px; }
    #background-link { margin-left: 12px; color: #0645ad; }
    .harness-overlay { position: fixed; inset: 0; z-index: 10; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .harness-backdrop { position: absolute; inset: 0; background: rgba(15, 23, 42, .72); }
    .harness-panel { position: relative; z-index: 1; width: min(100%, 28rem); max-width: calc(100vw - 32px); border: 1px solid #cbd5e1; border-radius: 12px; background: #fff; padding: 20px; box-shadow: 0 20px 60px rgba(15,23,42,.3); }
    .harness-panel button { margin-right: 8px; min-height: 44px; padding: 8px 14px; }
    :focus-visible { outline: 3px solid #1565d8; outline-offset: 3px; }
  </style>
</head>
<body>
  <div id="app"></div>
  <script src="/harness.js"></script>
</body>
</html>`;

const server = createServer((request, response) => {
  if (request.url === "/harness.js") {
    response.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
    response.end(bundle);
    return;
  }
  response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  response.end(html);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
assert.ok(address && typeof address === "object");
const base = `http://127.0.0.1:${address.port}`;

const browser = await chromium.launch({ headless: true });
let checks = 0;

async function expectActive(page, id, message) {
  await page.waitForFunction((expected) => document.activeElement?.id === expected, id);
  const active = await page.evaluate(() => document.activeElement?.id ?? "");
  assert.equal(active, id, message);
  checks += 1;
}

async function runViewport(width, height) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "networkidle" });
  await page.addScriptTag({ content: axeSource });

  await page.locator("#dialog-trigger").focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector("[data-accessible-dialog-panel]");

  await expectActive(page, "dialog-first", `${width}px: focus enters the dialog`);

  assert.equal(await page.locator("#app").evaluate((element) => element.inert), true, `${width}px: app background is inert`);
  checks += 1;
  assert.equal(await page.evaluate(() => document.body.style.overflow), "hidden", `${width}px: body scroll is locked`);
  checks += 1;

  await page.keyboard.press("Tab");
  await expectActive(page, "dialog-last", `${width}px: Tab advances inside dialog`);
  await page.keyboard.press("Tab");
  await expectActive(page, "dialog-first", `${width}px: Tab wraps to first control`);
  await page.keyboard.press("Shift+Tab");
  await expectActive(page, "dialog-last", `${width}px: Shift+Tab wraps to last control`);

  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return result.violations
      .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
      .map((violation) => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.length }));
  });
  assert.deepEqual(violations, [], `${width}px: axe critical/serious violations`);
  checks += 1;

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 0, `${width}px: no horizontal overflow (delta ${overflow})`);
  checks += 1;

  await page.keyboard.press("Escape");
  await page.waitForSelector("[data-accessible-dialog-panel]", { state: "detached" });
  await expectActive(page, "dialog-trigger", `${width}px: Escape restores opener focus`);
  assert.equal(await page.locator("#app").evaluate((element) => element.inert), false, `${width}px: background inert is restored`);
  checks += 1;

  await page.keyboard.press("Enter");
  await page.waitForSelector("[data-accessible-dialog-panel]");
  await page.locator("[data-accessible-dialog-backdrop]").click({ position: { x: 4, y: 4 } });
  await page.waitForSelector("[data-accessible-dialog-panel]", { state: "detached" });
  await expectActive(page, "dialog-trigger", `${width}px: backdrop close restores opener focus`);

  await context.close();
  console.log(`ok ${width}x${height}: focus entry/trap/Escape/restore, inert background, axe, overflow`);
}

try {
  await runViewport(320, 568);
  await runViewport(360, 800);
  await runViewport(390, 844);
  console.log(`\n${checks} browser accessibility checks passed across 320/360/390px`);
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
  await rm(temp, { recursive: true, force: true });
}
