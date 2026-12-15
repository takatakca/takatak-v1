import test from "node:test";
import assert from "node:assert/strict";
import { auditConnection } from "./customer-audit-connection.mjs";

const ref = "fixture";
const options = (target, url) => auditConnection(target, url, ref);

test("ephemeral addresses require loopback, independent of URL parameters", () => {
  const config = options("ephemeral", "postgres://reader@127.0.0.1:54322/ci?host=test.invalid");
  assert.equal(config.host, "127.0.0.1");
  assert.equal(config.port, 54322);
  assert.equal(config.ssl, false);
  assert.throws(() => options("ephemeral", "postgres://reader@test.invalid/ci?name=localhost"));
});

test("only the configured direct or pooled project is eligible, always with TLS verification", () => {
  for (const url of [
    "postgres://reader@db.fixture.supabase.co/postgres?sslmode=disable",
    "postgresql://reader.fixture@region.pooler.supabase.com:6543/postgres",
  ]) {
    assert.equal(options("production", url).ssl.rejectUnauthorized, true);
  }
  for (const url of [
    "postgres://reader@db.other.supabase.co/fixture",
    "postgres://reader.other@region.pooler.supabase.com/postgres?app=fixture",
    "postgres://reader.fixture@localhost/postgres",
    "https://reader@db.fixture.supabase.co/postgres",
  ]) {
    assert.throws(() => options("production", url));
  }
  assert.throws(() => options("unknown", "postgres://reader@localhost/ci"));
});
