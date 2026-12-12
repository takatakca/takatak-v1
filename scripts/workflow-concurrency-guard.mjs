import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const artifact = readFileSync(".github/workflows/validate-production-artifact.yml", "utf8");
const staging = readFileSync(".github/workflows/release-staging.yml", "utf8");

assert.match(
  artifact,
  /group: takatak-production-artifact-validation-\$\{\{ github\.event\.workflow_run\.head_branch/,
);
assert.match(
  staging,
  /group: takatak-staging-release-\$\{\{ github\.event\.workflow_run\.head_branch/,
);
// A run that only skips must not share main's group: a new run cancels the
// in-progress one (staging) or replaces the pending one (all groups).
const migrations = readFileSync(".github/workflows/reconcile-staging-migrations.yml", "utf8");
const production = readFileSync(".github/workflows/coolify-production-deploy.yml", "utf8");
const skipGroup = "&& format('-skip-{0}', github.run_id) || '' }}";
assert.match(staging, /group: takatak-staging-release-.*github\.event\.workflow_run\.conclusion != 'success'/);
for (const [name, source] of [["staging", staging], ["migrations", migrations], ["production", production]]) {
  const group = source.split("\n").find((line) => line.trim().startsWith("group:")) ?? "";
  assert.ok(group.endsWith(skipGroup), `${name}: a skipped run gets its own concurrency group`);
}
assert.match(migrations, /group: takatak-staging-migrations\$\{\{[^\n]*head_branch != 'main'/);
assert.match(production, /group: takatak-coolify-production\$\{\{[^\n]*head_branch != 'main'/);
assert.match(migrations, /cancel-in-progress: false/);
assert.match(production, /cancel-in-progress: false/);
assert.equal(artifact.includes("group: takatak-staging-release\n"), false);
assert.equal(staging.includes("group: takatak-production-artifact-validation\n"), false);
assert.equal(artifact.includes("group: takatak-production-artifact-validation\n"), false);
assert.equal(staging.includes("group: takatak-staging-release\n"), false);

console.log("PASS workflow concurrency groups are isolated by triggering branch, and skipped runs cannot cancel main");


/* Exercise the actual deployment shell block with fake git and curl: no network. */
import { mkdtempSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
const group = production.split("\n").find(l => l.trim().startsWith("group:"));
assert.match(group, /vars\.COOLIFY_TAKATAK_AUTODEPLOY_ENABLED != 'true'/);
assert.match(production, /if: >-\s+\$\{\{ vars\.COOLIFY_TAKATAK_AUTODEPLOY_ENABLED == 'true' &&\s+github\.event\.workflow_run\.conclusion == 'success' &&\s+github\.event\.workflow_run\.event == 'push' &&\s+github\.event\.workflow_run\.head_branch == 'main'/);
assert.match(production, /if: steps\.request_deploy\.outputs\.requested == 'true'/);
const block = production.split("      - name: Request Coolify deploy from exact main source\n")[1].split("\n      - name:")[0];
assert.match(block, /if: steps\.current\.outputs\.stale != 'true'/);
const shell = block.split("        run: |\n")[1].split("\n").map(l=>l.slice(10)).join("\n");
assert.ok(shell.indexOf("git ls-remote") < shell.indexOf("curl --fail"));
assert.doesNotMatch(shell, /--retry/);
const expected = "a".repeat(40);
const root = mkdtempSync(join(tmpdir(), "deploy-guard-"));
try {
  writeFileSync(join(root,"git"), '#!/bin/bash\nif [[ "$FAKE_GIT_FAIL" == 1 ]]; then exit 2; fi\nprintf "%s\\trefs/heads/main\\n" "$FAKE_MAIN"\n', {mode:0o700});
  writeFileSync(join(root,"curl"), '#!/bin/bash\nprintf "POST\\n" >> "$FAKE_POSTS"\nexit "$FAKE_CURL_STATUS"\n', {mode:0o700});
  const cases = [
    ["missing opt-in", "", expected, expected, 0, 0, 0, false],
    ["false opt-in", "false", expected, expected, 0, 0, 0, false],
    ["uppercase opt-in", "TRUE", expected, expected, 0, 0, 0, false],
    ["stale after artifact wait", "true", expected, "b".repeat(40), 0, 0, 0, false],
    ["malformed main", "true", expected, "bad", 0, 0, 1, false],
    ["git unavailable", "true", expected, expected, 1, 0, 1, false],
    ["invalid expected SHA", "true", "bad", expected, 0, 0, 1, false],
    ["current main", "true", expected, expected, 0, 0, 0, true],
    ["ambiguous POST failure", "true", expected, expected, 0, 28, 28, true],
  ];
  for (const [name, enabled, sha, main, gitFail, curlStatus, status, posted] of cases) {
    const output = join(root,"output"), posts = join(root,"posts");
    rmSync(output,{force:true}); rmSync(posts,{force:true});
    const result = spawnSync("bash",["-c",shell],{encoding:"utf8",env:{
      PATH:root+":"+process.env.PATH, GITHUB_OUTPUT:output,
      AUTODEPLOY_ENABLED:enabled, EXPECTED_SHA:sha, FAKE_MAIN:main,
      FAKE_GIT_FAIL:String(gitFail), FAKE_CURL_STATUS:String(curlStatus), FAKE_POSTS:posts,
      COOLIFY_DEPLOY_URL:"https://coolify.takatak.ca/api/v1/deploy?uuid=fixture",
      COOLIFY_DEPLOY_TOKEN:"fixture-not-a-secret"
    }});
    assert.equal(result.status,status,name+": "+result.stderr);
    assert.equal(existsSync(posts),posted,name);
    if(posted) assert.equal(readFileSync(posts,"utf8"),"POST\n",name+" single POST");
    assert.equal(readFileSync(output,"utf8").includes("requested=true"),posted && status===0,name);
    console.log("PASS deploy fixture: "+name);
  }
} finally { rmSync(root,{recursive:true,force:true}); }
