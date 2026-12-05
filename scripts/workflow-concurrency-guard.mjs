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


assert.match(production, /workflow_run:\\s*\\n\\s*workflows:\\s*\\[["']CI["']\\]/, "production deploy must follow CI only");
assert.match(production, /github\\.event\\.workflow_run\\.conclusion == 'success'/, "production deploy requires successful CI");
assert.match(production, /github\\.event\\.workflow_run\\.event == 'push'/, "production deploy excludes PR workflows");
assert.match(production, /github\\.event\\.workflow_run\\.head_branch == 'main'/, "production deploy is main-only");
assert.doesNotMatch(production, /COOLIFY_TAKATAK_AUTODEPLOY_ENABLED/, "owner-authorized automatic delivery must not retain a second disabled-by-default switch");
assert.match(production, /COOLIFY_TAKATAK_DEPLOY_WEBHOOK/, "production webhook remains required");
assert.match(production, /COOLIFY_TAKATAK_API_TOKEN/, "production API token remains required");
assert.match(production, /coolify\\.takatak\\.ca\\/api\\/v1\\/deploy/, "production webhook host remains allowlisted");
assert.match(production, /VERIFIED_CI_SHA/, "deployment verifies the successful CI SHA");
assert.match(production, /branch\\.data\\.commit\\.sha !== ciSha/, "deployment refuses stale main");

console.log("PASS workflow concurrency groups are isolated by triggering branch, and skipped runs cannot cancel main");
