"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const workflow = fs.readFileSync(".github/workflows/release-production.yml", "utf8");
const validationWorkflow = fs.readFileSync(".github/workflows/validate-production-artifact.yml", "utf8");
// Syntax-check every run block even when a native Coolify receipt skips the POST step.
const coolifyWorkflow = fs.readFileSync(".github/workflows/coolify-production-deploy.yml", "utf8");
const lines = [workflow, coolifyWorkflow].join("\n").split(/\r?\n/);
const bash = process.platform === "win32" ? "C:\\Program Files\\Git\\bin\\bash.exe" : "bash";
const scripts = [fs.readFileSync("deploy/linux/promote-production.sh", "utf8")];
for (let index = 0; index < lines.length; index += 1) {
  const match = lines[index].match(/^(\s*)run: (.*)$/);
  if (!match) continue;
  if (match[2] !== "|") { scripts.push(match[2]); continue; }
  const indent = match[1].length + 2;
  const block = [];
  while (index + 1 < lines.length && (!lines[index + 1].trim() || lines[index + 1].startsWith(" ".repeat(indent)))) {
    index += 1;
    block.push(lines[index].slice(indent));
  }
  scripts.push(block.join("\n"));
}
if (!workflow.includes("default: validate") || !workflow.includes("if: github.ref == 'refs/heads/main'") || !workflow.includes("environment: production") || !workflow.includes("cancel-in-progress: false")) throw new Error("Manual production safety contract is missing");
if (/^\s{2}(push|workflow_run|schedule):/m.test(workflow)) throw new Error("Production promotion must never run automatically");
if (!validationWorkflow.includes("workflow_run:") || !validationWorkflow.includes("head_branch == 'main'") || !validationWorkflow.includes("conclusion == 'success'")) throw new Error("Automatic artifact validation must require green main CI");
if (/environment:\s*production|TAKATAK_PRODUCTION_|promote-production\.sh|workflow_dispatch:/m.test(validationWorkflow)) throw new Error("Automatic artifact validation must remain read-only and provider-free");
if (!validationWorkflow.includes("validateCiEvidence") || !validationWorkflow.includes("validateArtifactFiles") || !validationWorkflow.includes("validate-production-archive.py")) throw new Error("Automatic artifact validation is missing provenance/archive checks");
if (/StrictHostKeyChecking\s+no|set -x|prisma migrate|npm install|npm ci/.test(workflow)) throw new Error("Production promotion contains a forbidden shortcut");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "takatak-workflow-"));
try {
  for (const [index, script] of scripts.entries()) {
    const file = path.join(temporary, `script-${index}.sh`);
    fs.writeFileSync(file, script);
    const result = spawnSync(bash, ["--noprofile", "--norc", "-n", file.replaceAll("\\", "/")], { encoding: "utf8" });
    if (result.status !== 0) throw new Error(`Bash syntax failed for production script ${index}: ${result.stderr || result.error?.message || "unknown failure"}`);
  }
  // Exercise the actual inline classifiers with local JSON. Never run the curl steps.
  const expected = "a".repeat(40);
  const input = path.join(temporary, "coolify.json");
  const output = path.join(temporary, "outputs");
  function checkReceipt(step, data, exitCode, decision) {
    const script = scripts.find(block => block.includes(step));
    const source = script?.match(/node --input-type=module <<'NODE'\r?\n([\s\S]*?)\r?\nNODE\b/)?.[1];
    if (!source) throw new Error("Missing Coolify classifier for " + step);
    fs.writeFileSync(input, JSON.stringify(data));
    fs.writeFileSync(output, "");
    const result = spawnSync(process.execPath, ["--input-type=module"], {
      input: source, encoding: "utf8", timeout: 5000,
      env: { HISTORY_FILE: input, DEPLOYMENT_FILE: input, EXPECTED_SHA: expected, GITHUB_OUTPUT: output },
    });
    const actual = fs.readFileSync(output, "utf8");
    if (result.status !== exitCode || (decision ? !actual.includes(decision) : actual !== "")) {
      throw new Error("Coolify fixture failed: " + JSON.stringify(data) + " " + result.stderr + " " + actual);
    }
  }
  const other = { deployment_uuid: "older", commit: "b".repeat(40), status: "cancelled-by-user" };
  const own = { ...other, deployment_uuid: "current", commit: expected };
  const history = (deployments, code, decision) => checkReceipt("preflight_reason=", { deployments }, code, decision);
  history([other], 0, "request_needed=true\n");
  history([other, { ...own, status: "queued" }], 0, "request_needed=false\ndeployment_uuid=current\npreflight_reason=follow-existing\n");
  history([other, { ...own, status: "finished" }], 0, "request_needed=false\ndeployment_uuid=current\npreflight_reason=reuse-success\n");
  for (const status of ["queued", "in_progress", "unknown"]) history([other, { ...other, status }], 1);
  const request = scripts.find((block) => block.includes("coolify-deploy-response.json"));
  const beforePost = request?.split('response_file="$RUNNER_TEMP/coolify-deploy-response.json"')[0];
  if (!beforePost?.includes("git ls-remote --exit-code origin refs/heads/main")) {
    throw new Error("The Coolify POST must recheck main after preflight.");
  }
  const fakeGit = path.join(temporary, "git");
  fs.writeFileSync(fakeGit, '#!/bin/sh\n[ "$GIT_FAILURE" = 0 ] || exit 2\nprintf "%s\\trefs/heads/main\\n" "$MAIN_TIP"\n', { mode: 0o700 });
  for (const [tip, failure, status] of [[expected, "0", 0], ["b".repeat(40), "0", 1], ["bad", "0", 1], [expected, "1", 2]]) {
    const result = spawnSync(bash, ["--noprofile", "--norc", "-c", beforePost], {
      encoding: "utf8",
      env: { ...process.env, PATH: temporary + path.delimiter + process.env.PATH, MAIN_TIP: tip, GIT_FAILURE: failure, EXPECTED_SHA: expected },
    });
    if (result.status !== status) throw new Error("Coolify POST freshness fixture failed: " + result.stderr + result.stdout);
  }
  checkReceipt("Receipt commit mismatch", own, 12);
  checkReceipt("Receipt commit mismatch", { ...own, status: "in_progress" }, 10);
  checkReceipt("Receipt commit mismatch", { ...own, status: "finished" }, 0);
  checkReceipt("Receipt commit mismatch", { ...other, status: "finished" }, 11);
  console.log(`Manual production contract and Coolify workflow checked. ${scripts.length} Bash scripts passed syntax checks.`);
} finally {
  const resolved = path.resolve(temporary);
  if (!resolved.startsWith(`${path.resolve(os.tmpdir())}${path.sep}takatak-workflow-`)) throw new Error("Refusing unrelated temporary cleanup");
  fs.rmSync(resolved, { recursive: true, force: true });
}
