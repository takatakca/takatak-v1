import pg from "pg";

const { Client } = pg;
const TARGET = String(process.env.AUDIT_TARGET || "").trim();
const connectionString = String(
  process.env.CUSTOMER_INTELLIGENCE_AUDIT_DATABASE_URL || "",
).trim();
const EXPECTED_PROJECT_REF = "pcjfahhlozsseqqevimi";

function fail(message) {
  console.error("[customer-intelligence-audit] " + message);
  process.exitCode = 1;
}

if (!["production", "ephemeral"].includes(TARGET)) {
  fail("AUDIT_TARGET must be production or ephemeral.");
}
if (!connectionString) {
  fail("CUSTOMER_INTELLIGENCE_AUDIT_DATABASE_URL is missing.");
}
if (TARGET === "production" && !connectionString.includes(EXPECTED_PROJECT_REF)) {
  fail("Production database project reference does not match; refusing connection.");
}
if (process.exitCode) process.exit(1);

const isLocal =
  /localhost|127\.0\.0\.1/.test(connectionString);
const client = new Client({
  connectionString,
  ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
});

const TABLES = [
  "customer_profiles",
  "customer_reservations",
  "customer_source_evidence",
  "customer_interactions",
  "customer_import_batches",
];

async function countRows(sql, name) {
  const result = await client.query(sql);
  const raw = result.rows[0]?.count;
  if (result.rows.length !== 1 || !/^\d+$/.test(String(raw)) || !Number.isSafeInteger(Number(raw))) {
    throw new Error("Invalid aggregate count for " + name);
  }
  return { name, count: Number(raw) };
}

async function main() {
  await client.connect();
  try {
    await client.query("BEGIN TRANSACTION READ ONLY");
    await client.query("SET LOCAL statement_timeout = '20s'");
    const readonly = await client.query("SHOW transaction_read_only");
    if (readonly.rows[0]?.transaction_read_only !== "on") {
      throw new Error("PostgreSQL did not confirm a read-only transaction.");
    }

    const missingTables = await client.query(
      `select name
         from unnest($1::text[]) as names(name)
        where to_regclass('public.' || name) is null
        order by name`,
      [TABLES],
    );
    if (missingTables.rowCount !== 0) {
      throw new Error("Required CRM tables are missing: " + missingTables.rows.map(r => r.name).join(", "));
    }

    // PostgreSQL raises an error instead of silently filtering audit counts
    // when RLS applies to this role. This grants no additional privileges.
    await client.query("SET LOCAL row_security = off");

    const rowCounts = [];
    for (const table of TABLES) {
      rowCounts.push(await countRows(
        `select count(*)::bigint as count from public."${table}"`,
        table,
      ));
    }

    const integrity = await Promise.all([
      countRows(
        `select count(*)::bigint as count
           from public.customer_reservations r
           join public.customer_profiles p on p.id = r."customerProfileId"
          where r."customerProfileId" is not null
            and r."clientId" <> p."clientId"`,
        "reservation_profile_client_mismatch",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_interactions i
           join public.customer_profiles p on p.id = i."customerProfileId"
          where i."customerProfileId" is not null
            and i."clientId" <> p."clientId"`,
        "interaction_profile_client_mismatch",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_source_evidence e
           join public.customer_profiles p on p.id = e."customerProfileId"
          where e."customerProfileId" is not null
            and e."clientId" <> p."clientId"`,
        "evidence_profile_client_mismatch",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_source_evidence e
           join public.customer_reservations r on r.id = e."customerReservationId"
          where e."customerReservationId" is not null
            and e."clientId" <> r."clientId"`,
        "evidence_reservation_client_mismatch",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_profiles p
           join public.business_brands b on b.id = p."businessBrandId"
          where p."businessBrandId" is not null
            and p."clientId" <> b."clientId"`,
        "profile_brand_client_mismatch",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_reservations r
           join public.business_brands b on b.id = r."businessBrandId"
          where r."businessBrandId" is not null
            and r."clientId" <> b."clientId"`,
        "reservation_brand_client_mismatch",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_import_batches i
           join public.business_brands b on b.id = i."businessBrandId"
          where i."businessBrandId" is not null
            and i."clientId" <> b."clientId"`,
        "import_batch_brand_client_mismatch",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_reservations r
           left join public.customer_profiles p on p.id = r."customerProfileId"
          where r."customerProfileId" is not null and p.id is null`,
        "orphan_reservation_profile",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_interactions i
           left join public.customer_profiles p on p.id = i."customerProfileId"
          where i."customerProfileId" is not null and p.id is null`,
        "orphan_interaction_profile",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_source_evidence e
           left join public.customer_profiles p on p.id = e."customerProfileId"
          where e."customerProfileId" is not null and p.id is null`,
        "orphan_evidence_profile",
      ),
      countRows(
        `select count(*)::bigint as count
           from public.customer_source_evidence e
           left join public.customer_reservations r on r.id = e."customerReservationId"
          where e."customerReservationId" is not null and r.id is null`,
        "orphan_evidence_reservation",
      ),
      countRows(
        `select count(*)::bigint as count from (
           select "clientId", "externalKey"
             from public.customer_profiles
            group by "clientId", "externalKey" having count(*) > 1
         ) duplicates`,
        "duplicate_profile_external_keys",
      ),
      countRows(
        `select count(*)::bigint as count from (
           select "clientId", "sourceSystem", "reservationNumber"
             from public.customer_reservations
            group by "clientId", "sourceSystem", "reservationNumber" having count(*) > 1
         ) duplicates`,
        "duplicate_reservation_keys",
      ),
      countRows(
        `select count(*)::bigint as count from (
           select "clientId", "externalKey"
             from public.customer_source_evidence
            group by "clientId", "externalKey" having count(*) > 1
         ) duplicates`,
        "duplicate_evidence_external_keys",
      ),
      countRows(
        `select count(*)::bigint as count from (
           select "clientId", "externalKey"
             from public.customer_interactions
            group by "clientId", "externalKey" having count(*) > 1
         ) duplicates`,
        "duplicate_interaction_external_keys",
      ),
      countRows(
        `select count(*)::bigint as count from (
           select "clientId", "sourceFileSha256"
             from public.customer_import_batches
            group by "clientId", "sourceFileSha256" having count(*) > 1
         ) duplicates`,
        "duplicate_import_batch_hashes",
      ),
    ]);

    const rls = await client.query(
      `select c.relname as table_name, c.relrowsecurity as rls_enabled,
              count(p.policyname)::int as policy_count,
              coalesce(bool_and(p.cmd = 'SELECT'), true) as all_policies_select_only,
              coalesce(array_agg(p.policyname order by p.policyname)
                filter (where p.policyname is not null), array[]::text[]) as policy_names
         from pg_class c
         join pg_namespace n on n.oid = c.relnamespace
         left join pg_policies p
           on p.schemaname = n.nspname and p.tablename = c.relname
        where n.nspname = 'public' and c.relname = any($1::text[])
        group by c.relname, c.relrowsecurity
        order by c.relname`,
      [TABLES],
    );

    const history = await client.query(
      `select migration_name,
              count(*)::int as attempts,
              count(*) filter (where finished_at is not null and rolled_back_at is null)::int as applied,
              count(*) filter (where finished_at is null and rolled_back_at is null)::int as unresolved,
              count(*) filter (where rolled_back_at is not null)::int as rolled_back
         from public."_prisma_migrations"
        group by migration_name
       having count(*) filter (where finished_at is null and rolled_back_at is null) > 0
          or migration_name = '20261007190000_customer_intelligence_foundation'
        order by migration_name`,
    );

    const result = {
      checkedAt: new Date().toISOString(),
      target: TARGET,
      transactionReadOnly: readonly.rows[0]?.transaction_read_only === "on",
      rowCounts,
      integrity,
      rls,
      migrationHistory: history.rows,
    };
    console.log(JSON.stringify(result, null, 2));

    const nonZeroIntegrity = integrity.filter(item => item.count !== 0);
    const badRls = rls.rows.filter(
      row => !row.rls_enabled || !row.all_policies_select_only || row.policy_count === 0,
    );
    const unresolvedHistory = history.rows.filter(row => Number(row.unresolved) !== 0);
    const targetHistory = history.rows.find(
      row => row.migration_name === "20261007190000_customer_intelligence_foundation",
    );
    const targetAppliedOnce = targetHistory && Number(targetHistory.applied) === 1 &&
      Number(targetHistory.unresolved) === 0;

    if (nonZeroIntegrity.length) {
      console.error("[customer-intelligence-audit] Integrity mismatches found; no rows were changed.");
    }
    if (badRls.length) {
      console.error("[customer-intelligence-audit] RLS policy coverage is missing or not SELECT-only.");
    }
    if (unresolvedHistory.length) {
      console.error("[customer-intelligence-audit] Unresolved Prisma migration history rows exist.");
    }
    if (!targetAppliedOnce) {
      console.error("[customer-intelligence-audit] CRM baseline migration is not applied exactly once.");
    }
    if (nonZeroIntegrity.length || badRls.length || unresolvedHistory.length || !targetAppliedOnce) {
      process.exitCode = 2;
    } else {
      console.log("[customer-intelligence-audit] READ-ONLY INTEGRITY PASS.");
    }

    await client.query("ROLLBACK");
  } finally {
    await client.end();
  }
}

main().catch(error => {
  console.error(
    "[customer-intelligence-audit] failed:",
    error instanceof Error ? error.message : "unknown error",
  );
  process.exitCode = 1;
});
