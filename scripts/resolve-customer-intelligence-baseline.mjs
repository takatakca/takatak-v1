import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import pg from "pg";

const { Client } = pg;
const TARGET = "20261007190000_customer_intelligence_foundation";
const EMPLOIDIRECT = "20261212141500_emploidirect_manage_employment";
const EXPECTED_PROJECT_REF = "pcjfahhlozsseqqevimi";
const TARGET_TABLES = [
  "customer_profiles",
  "customer_reservations",
  "customer_source_evidence",
  "customer_interactions",
  "customer_import_batches",
];

function fail(message) {
  console.error("[customer-intelligence-baseline] " + message);
  process.exit(1);
}

function clientFor(url, production = false) {
  return new Client({
    connectionString: url,
    ...(production ? { ssl: { rejectUnauthorized: false } } : {}),
  });
}

async function fingerprint(client) {
  const columns = await client.query(
    `select table_name, ordinal_position, column_name, data_type, udt_name,
            is_nullable, coalesce(column_default, '') as column_default
       from information_schema.columns
      where table_schema = 'public'
        and table_name = any($1::text[])
      order by table_name, ordinal_position`,
    [TARGET_TABLES],
  );
  const indexes = await client.query(
    `select tablename, indexname,
            replace(indexdef, ' ON public.', ' ON ') as indexdef
       from pg_indexes
      where schemaname = 'public'
        and tablename = any($1::text[])
      order by tablename, indexname`,
    [TARGET_TABLES],
  );
  const constraints = await client.query(
    `select rel.relname as table_name, con.conname, con.contype,
            replace(pg_get_constraintdef(con.oid, true), 'public.', '') as definition
       from pg_constraint con
       join pg_class rel on rel.oid = con.conrelid
       join pg_namespace n on n.oid = rel.relnamespace
      where n.nspname = 'public'
        and rel.relname = any($1::text[])
      order by rel.relname, con.conname`,
    [TARGET_TABLES],
  );
  const policies = await client.query(
    `select tablename, policyname, cmd, roles::text, qual, coalesce(with_check, '') as with_check
       from pg_policies
      where schemaname = 'public'
        and tablename = any($1::text[])
      order by tablename, policyname`,
    [TARGET_TABLES],
  );
  const rls = await client.query(
    `select c.relname as table_name, c.relrowsecurity
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relname = any($1::text[])
      order by c.relname`,
    [TARGET_TABLES],
  );
  const functions = await client.query(
    `select
       to_regprocedure('private.has_client_access(uuid)') is not null as private_access_exists,
       to_regprocedure('public.customer_intelligence_has_access(uuid)') is not null as legacy_access_exists`,
  );
  return {
    columns: columns.rows,
    indexes: indexes.rows,
    constraints: constraints.rows,
    policies: policies.rows,
    rls: rls.rows,
    functions: functions.rows[0],
  };
}

function canonical(value) {
  return JSON.stringify(value);
}

function runPrismaResolve(databaseUrl) {
  const result = spawnSync(
    "npx",
    ["prisma", "migrate", "resolve", "--applied", TARGET],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
        DIRECT_URL: databaseUrl,
      },
    },
  );
  if (result.status !== 0) fail("prisma migrate resolve --applied failed.");
}

const productionUrl = String(process.env.TAKATAK_PRODUCTION_DATABASE_URL || "").trim();
const referenceUrl = String(process.env.BASELINE_REFERENCE_DATABASE_URL || "").trim();

if (!productionUrl || !productionUrl.includes(EXPECTED_PROJECT_REF)) {
  fail("Production database connection is unavailable or project ref does not match.");
}
if (!referenceUrl || !/localhost|127\.0\.0\.1/.test(referenceUrl)) {
  fail("Ephemeral reference database must be local.");
}

const reference = clientFor(referenceUrl);
const production = clientFor(productionUrl, true);

await reference.connect();
await production.connect();

try {
  await reference.query("drop schema public cascade; create schema public; drop schema if exists private cascade; create schema private;");
  await reference.query("do $reference_role$ begin create role authenticated nologin; exception when duplicate_object then null; end; $reference_role$;");
  await reference.query('create table public.clients (id uuid primary key); create table public.business_brands (id uuid primary key);');
  await reference.query("create function private.has_client_access(uuid) returns boolean language sql stable as 'select true';");
  const migrationSql = readFileSync(
    new URL("../prisma/migrations/" + TARGET + "/migration.sql", import.meta.url),
    "utf8",
  );
  await reference.query("begin");
  try {
    await reference.query(migrationSql);
    await reference.query("commit");
  } catch (error) {
    await reference.query("rollback");
    throw error;
  }

  const expected = await fingerprint(reference);
  const actual = await fingerprint(production);
  if (canonical(actual) !== canonical(expected)) {
    fail("Production customer_intelligence schema fingerprint differs from the repository migration; refusing history mutation.");
  }

  const enumHistory = await production.query(
    `select count(*)::int as count
       from public._prisma_migrations
      where migration_name = $1`,
    [EMPLOIDIRECT],
  );
  if (Number(enumHistory.rows[0]?.count) !== 0) {
    fail("EMPLOIDIRECT enum migration already has a history row; refusing to baseline out of order.");
  }

  const history = await production.query(
    `select id, migration_name, started_at, finished_at, rolled_back_at,
            applied_steps_count, coalesce(logs, '') as logs
       from public._prisma_migrations
      where migration_name = $1
      order by started_at`,
    [TARGET],
  );

  const applied = history.rows.filter(row => row.finished_at && !row.rolled_back_at);
  const unresolved = history.rows.filter(row => !row.finished_at && !row.rolled_back_at);

  if (applied.length > 1) fail("Baseline has multiple completed history rows; review the ledger.");
  if (applied.length === 1) {
    if (unresolved.length > 0) fail("Baseline has both applied and unresolved history rows.");
    console.log("[customer-intelligence-baseline] Already reconciled; fingerprint still matches.");
    process.exit(0);
  }

  if (unresolved.length !== 1) {
    fail("Expected exactly one unresolved failed baseline attempt.");
  }
  const failed = unresolved[0];
  if (
    Number(failed.applied_steps_count) !== 0 ||
    !failed.logs.includes("42P07") ||
    !failed.logs.includes('relation \\"customer_profiles\\" already exists')
  ) {
    fail("Unresolved baseline failure is not the known zero-step relation-exists failure.");
  }

  const enumState = await production.query(
    `select exists (
       select 1 from pg_type t
       join pg_enum e on e.enumtypid = t.oid
       where t.typname = 'PermissionKey' and e.enumlabel = 'manage_employment'
     ) as exists`,
  );
  if (enumState.rows[0]?.exists) {
    fail("manage_employment already exists before baseline reconciliation; refusing to reorder history.");
  }

  console.log("[customer-intelligence-baseline] Fingerprint matches exactly; resolving only " + TARGET + ".");
  runPrismaResolve(productionUrl);

  const post = await production.query(
    `select
       count(*) filter (where finished_at is not null and rolled_back_at is null) as applied_count,
       count(*) filter (where finished_at is null and rolled_back_at is null) as unresolved_count
       from public._prisma_migrations
      where migration_name = $1`,
    [TARGET],
  );
  if (Number(post.rows[0]?.applied_count) !== 1 || Number(post.rows[0]?.unresolved_count) !== 0) {
    fail("Baseline history did not converge after targeted resolve.");
  }

  const enumPost = await production.query(
    `select exists (
       select 1 from pg_type t
       join pg_enum e on e.enumtypid = t.oid
       where t.typname = 'PermissionKey' and e.enumlabel = 'manage_employment'
     ) as exists`,
  );
  if (enumPost.rows[0]?.exists) {
    fail("manage_employment changed during baseline-only reconciliation.");
  }

  console.log("[customer-intelligence-baseline] BASELINE PASS. No migration SQL or EMPLOIDIRECT enum was applied.");
} finally {
  await production.end().catch(() => {});
  await reference.end().catch(() => {});
}
