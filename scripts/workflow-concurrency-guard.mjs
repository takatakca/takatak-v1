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


assert.ok(production.includes('workflows: ["CI"]'), "production deploy must follow CI only");
assert.ok(production.includes("github.event.workflow_run.conclusion == 'success'"), "production deploy requires successful CI");
assert.ok(production.includes("github.event.workflow_run.event == 'push'"), "production deploy excludes PR workflows");
assert.ok(production.includes("github.event.workflow_run.head_branch == 'main'"), "production deploy is main-only");
assert.ok(!production.includes("COOLIFY_TAKATAK_AUTODEPLOY_ENABLED"), "owner-authorized automatic delivery must not retain a second disabled-by-default switch");
assert.ok(production.includes("COOLIFY_TAKATAK_DEPLOY_WEBHOOK"), "production webhook remains required");
assert.ok(production.includes("COOLIFY_TAKATAK_API_TOKEN"), "production API token remains required");
assert.ok(production.includes("https://coolify.takatak.ca/api/v1/deploy"), "production webhook host remains allowlisted");
assert.ok(production.includes("VERIFIED_CI_SHA"), "deployment verifies the successful CI SHA");
assert.ok(production.includes("branch.data.commit.sha !== ciSha"), "deployment refuses stale main");

assert.ok(production.includes("actions/checkout@v4"), "deployment checks out exact source for readiness probe");
assert.ok(production.includes("github.event.workflow_run.head_sha"), "readiness probe is bound to exact triggering SHA");
assert.ok(production.includes("scripts/ops/live-readiness.mjs --origin https://takatak.ca --expect-sha"), "deployment waits for exact live release and strict health");
assert.ok(production.includes("actions: read"), "deployment may inspect exact artifact validation workflow");
assert.ok(production.includes("validate-production-artifact.yml"), "deployment waits for artifact validation");
assert.ok(production.includes("item.head_sha === expectedSha"), "artifact validation must match the exact CI SHA");
assert.ok(production.includes('run.conclusion !== "success"'), "failed artifact validation blocks production deployment");
assert.ok(production.includes("timeout-minutes: 20"), "deployment allows bounded artifact and Coolify readiness windows");

console.log("PASS workflow concurrency groups are isolated by triggering branch, and skipped runs cannot cancel main");
