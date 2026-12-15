import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("the local inventory reports presence only and makes no deployment claim", () => {
  const script = fileURLToPath(new URL("./check-readiness.ts", import.meta.url));
  const output = execFileSync(process.execPath, ["--import", "tsx", script], {
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
      NEXT_PUBLIC_SUPABASE_URL: "https://fixture.example.test",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "synthetic-value-to-redact",
      DATABASE_URL: "  ",
    },
  });
  assert.match(output, /Supabase URL and public key present true/);
  assert.match(output, /Database URL present false/);
  assert.match(output, /No network checks performed/);
  assert.doesNotMatch(output, /fixture\.example|synthetic-value|BLOCKED|ENFORCED|CI:\s+ready/);
});
