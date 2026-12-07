-- TAKATAK Intelligence OS — P1 tenant-safe experiment storage (additive).
-- Design: https://github.com/takatakca/TAKATAK-Intelligence-OS/blob/main/docs/DATA_MODEL.md
-- Source-only. NOT on the production deploy list (APPROVED_DEPLOY_MIGRATIONS):
-- the owner applies it only after a verified protected backup and review.
-- No existing table data is changed. Every new table is server-only (Prisma):
-- RLS enabled, no anon/authenticated grants, no PostgREST policy.
-- Signed: Taktak

CREATE TYPE "GrowthExperimentStatus" AS ENUM ('draft', 'approved', 'running', 'paused', 'completed');
CREATE TYPE "GrowthExperimentApprovalDecision" AS ENUM ('approved', 'revoked');
CREATE TYPE "GrowthExperimentEventType" AS ENUM ('exposure', 'conversion');

-- Composite target so experiments can bind (siteId, clientId) to the same tenant.
-- analytics_sites.id is already unique; this adds no new identity.
CREATE UNIQUE INDEX "analytics_sites_id_clientId_key" ON "analytics_sites"("id", "clientId");

-- ---------------------------------------------------------------------------
-- Experiments
-- ---------------------------------------------------------------------------
CREATE TABLE "growth_experiments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "siteId" UUID NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "hypothesis" TEXT,
  "status" "GrowthExperimentStatus" NOT NULL DEFAULT 'draft',
  "revision" INTEGER NOT NULL DEFAULT 1,
  "allocationBps" INTEGER NOT NULL DEFAULT 0,
  "primaryGoalKey" VARCHAR(64) NOT NULL,
  "attributionWindowHours" INTEGER NOT NULL DEFAULT 168,
  "createdByProfileId" UUID,
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "pausedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "growth_experiments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "growth_experiments_name_check" CHECK (char_length(btrim("name")) BETWEEN 1 AND 100),
  CONSTRAINT "growth_experiments_revision_check" CHECK ("revision" >= 1),
  CONSTRAINT "growth_experiments_allocation_check" CHECK ("allocationBps" BETWEEN 0 AND 10000),
  CONSTRAINT "growth_experiments_goal_key_check" CHECK ("primaryGoalKey" ~ '^[a-z0-9_]{1,64}$'),
  CONSTRAINT "growth_experiments_window_check" CHECK ("attributionWindowHours" BETWEEN 1 AND 2160),
  CONSTRAINT "growth_experiments_time_window_check" CHECK ("endsAt" IS NULL OR "startsAt" IS NULL OR "endsAt" > "startsAt")
);
CREATE UNIQUE INDEX "growth_experiments_id_clientId_key" ON "growth_experiments"("id", "clientId");
CREATE INDEX "growth_experiments_clientId_status_updatedAt_idx" ON "growth_experiments"("clientId", "status", "updatedAt");
CREATE INDEX "growth_experiments_siteId_status_idx" ON "growth_experiments"("siteId", "status");
ALTER TABLE "growth_experiments"
  ADD CONSTRAINT "growth_experiments_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "growth_experiments"
  ADD CONSTRAINT "growth_experiments_siteId_clientId_fkey"
  FOREIGN KEY ("siteId", "clientId") REFERENCES "analytics_sites"("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Variants (immutable rows; a content change is a new revision)
-- ---------------------------------------------------------------------------
CREATE TABLE "growth_experiment_variants" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "experimentId" UUID NOT NULL,
  "revision" INTEGER NOT NULL,
  "key" VARCHAR(32) NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "weightBps" INTEGER NOT NULL,
  "isControl" BOOLEAN NOT NULL DEFAULT false,
  "contentJson" JSONB NOT NULL DEFAULT '{}',
  "contentHash" CHAR(64) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "growth_experiment_variants_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "growth_experiment_variants_revision_check" CHECK ("revision" >= 1),
  CONSTRAINT "growth_experiment_variants_key_check" CHECK ("key" ~ '^[a-z0-9_-]{1,32}$'),
  CONSTRAINT "growth_experiment_variants_weight_check" CHECK ("weightBps" BETWEEN 1 AND 10000),
  CONSTRAINT "growth_experiment_variants_hash_check" CHECK ("contentHash" ~ '^[0-9a-f]{64}$'),
  CONSTRAINT "growth_experiment_variants_content_object_check" CHECK (jsonb_typeof("contentJson") = 'object')
);
CREATE UNIQUE INDEX "growth_experiment_variants_experimentId_revision_key_key" ON "growth_experiment_variants"("experimentId", "revision", "key");
CREATE UNIQUE INDEX "growth_experiment_variants_tenant_revision_key" ON "growth_experiment_variants"("id", "experimentId", "clientId", "revision");
-- Exactly one control per experiment revision is enforced here; the 2–5 variant
-- count and 10000 bps total are enforced by the launch service and the P0 policy.
CREATE UNIQUE INDEX "growth_experiment_variants_one_control_per_revision" ON "growth_experiment_variants"("experimentId", "revision") WHERE "isControl";
CREATE INDEX "growth_experiment_variants_clientId_idx" ON "growth_experiment_variants"("clientId");
ALTER TABLE "growth_experiment_variants"
  ADD CONSTRAINT "growth_experiment_variants_experimentId_clientId_fkey"
  FOREIGN KEY ("experimentId", "clientId") REFERENCES "growth_experiments"("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Approvals (append-only, revision-bound)
-- ---------------------------------------------------------------------------
CREATE TABLE "growth_experiment_approvals" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "experimentId" UUID NOT NULL,
  "revision" INTEGER NOT NULL,
  "approverProfileId" UUID NOT NULL,
  "decision" "GrowthExperimentApprovalDecision" NOT NULL,
  "reviewNote" VARCHAR(1000),
  "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "growth_experiment_approvals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "growth_experiment_approvals_revision_check" CHECK ("revision" >= 1)
);
CREATE INDEX "growth_experiment_approvals_lookup_idx" ON "growth_experiment_approvals"("clientId", "experimentId", "revision", "decidedAt");
ALTER TABLE "growth_experiment_approvals"
  ADD CONSTRAINT "growth_experiment_approvals_experimentId_clientId_fkey"
  FOREIGN KEY ("experimentId", "clientId") REFERENCES "growth_experiments"("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Sticky pseudonymous assignments (HMAC only; never a raw subject UUID)
-- ---------------------------------------------------------------------------
CREATE TABLE "growth_experiment_assignments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "experimentId" UUID NOT NULL,
  "variantId" UUID NOT NULL,
  "revision" INTEGER NOT NULL,
  "assignmentKeyHash" CHAR(64) NOT NULL,
  "consentVersion" VARCHAR(64) NOT NULL,
  "consentedAt" TIMESTAMP(3) NOT NULL,
  "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3),
  CONSTRAINT "growth_experiment_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "growth_experiment_assignments_hash_check" CHECK ("assignmentKeyHash" ~ '^[0-9a-f]{64}$'),
  CONSTRAINT "growth_experiment_assignments_consent_check" CHECK (char_length(btrim("consentVersion")) BETWEEN 1 AND 64 AND "consentedAt" <= "assignedAt"),
  CONSTRAINT "growth_experiment_assignments_expiry_check" CHECK ("expiresAt" IS NULL OR "expiresAt" > "assignedAt")
);
CREATE UNIQUE INDEX "growth_experiment_assignments_sticky_key" ON "growth_experiment_assignments"("experimentId", "revision", "assignmentKeyHash");
CREATE UNIQUE INDEX "growth_experiment_assignments_id_experimentId_clientId_key" ON "growth_experiment_assignments"("id", "experimentId", "clientId");
CREATE INDEX "growth_experiment_assignments_client_assigned_idx" ON "growth_experiment_assignments"("clientId", "experimentId", "assignedAt");
CREATE INDEX "growth_experiment_assignments_variantId_idx" ON "growth_experiment_assignments"("variantId");
ALTER TABLE "growth_experiment_assignments"
  ADD CONSTRAINT "growth_experiment_assignments_experimentId_clientId_fkey"
  FOREIGN KEY ("experimentId", "clientId") REFERENCES "growth_experiments"("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "growth_experiment_assignments"
  ADD CONSTRAINT "growth_experiment_assignments_variant_fkey"
  FOREIGN KEY ("variantId", "experimentId", "clientId", "revision")
  REFERENCES "growth_experiment_variants"("id", "experimentId", "clientId", "revision") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Exposure / conversion events (server-validated, idempotent)
-- ---------------------------------------------------------------------------
CREATE TABLE "growth_experiment_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "experimentId" UUID NOT NULL,
  "assignmentId" UUID NOT NULL,
  "type" "GrowthExperimentEventType" NOT NULL,
  "goalKey" VARCHAR(64),
  "idempotencyKey" VARCHAR(128) NOT NULL,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "growth_experiment_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "growth_experiment_events_goal_check" CHECK (
    ("type" = 'exposure' AND "goalKey" IS NULL) OR
    ("type" = 'conversion' AND "goalKey" IS NOT NULL AND "goalKey" ~ '^[a-z0-9_]{1,64}$')
  ),
  CONSTRAINT "growth_experiment_events_idempotency_check" CHECK ("idempotencyKey" ~ '^[A-Za-z0-9._:-]{16,128}$'),
  CONSTRAINT "growth_experiment_events_metadata_check" CHECK (jsonb_typeof("metadata") = 'object' AND octet_length("metadata"::text) <= 2048)
);
CREATE UNIQUE INDEX "growth_experiment_events_clientId_idempotencyKey_key" ON "growth_experiment_events"("clientId", "idempotencyKey");
-- One exposure per assignment: retries cannot double-count.
CREATE UNIQUE INDEX "growth_experiment_events_one_exposure_per_assignment" ON "growth_experiment_events"("assignmentId") WHERE "type" = 'exposure';
CREATE INDEX "growth_experiment_events_reporting_idx" ON "growth_experiment_events"("experimentId", "type", "goalKey", "occurredAt");
ALTER TABLE "growth_experiment_events"
  ADD CONSTRAINT "growth_experiment_events_experimentId_clientId_fkey"
  FOREIGN KEY ("experimentId", "clientId") REFERENCES "growth_experiments"("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "growth_experiment_events"
  ADD CONSTRAINT "growth_experiment_events_assignment_fkey"
  FOREIGN KEY ("assignmentId", "experimentId", "clientId")
  REFERENCES "growth_experiment_assignments"("id", "experimentId", "clientId") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Audit (append-only lifecycle history)
-- ---------------------------------------------------------------------------
CREATE TABLE "growth_experiment_audits" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "experimentId" UUID NOT NULL,
  "actorProfileId" UUID,
  "action" VARCHAR(40) NOT NULL,
  "fromStatus" "GrowthExperimentStatus",
  "toStatus" "GrowthExperimentStatus",
  "revision" INTEGER NOT NULL,
  "reason" VARCHAR(1000),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "growth_experiment_audits_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "growth_experiment_audits_action_check" CHECK ("action" ~ '^[a-z_]{1,40}$'),
  CONSTRAINT "growth_experiment_audits_revision_check" CHECK ("revision" >= 1)
);
CREATE INDEX "growth_experiment_audits_clientId_experimentId_createdAt_idx" ON "growth_experiment_audits"("clientId", "experimentId", "createdAt");
ALTER TABLE "growth_experiment_audits"
  ADD CONSTRAINT "growth_experiment_audits_experimentId_clientId_fkey"
  FOREIGN KEY ("experimentId", "clientId") REFERENCES "growth_experiments"("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Append-only / immutability guards.
-- Direct UPDATE is always refused. Direct DELETE is refused; a DELETE that
-- arrives through an ON DELETE CASCADE (trigger depth > 1, e.g. a tenant or
-- site removal) is allowed so tenant offboarding still works.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "growth_experiment_append_only_guard"() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION '% rows are immutable', TG_TABLE_NAME USING ERRCODE = 'check_violation';
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() <= 1 THEN
    RAISE EXCEPTION '% rows are append-only', TG_TABLE_NAME USING ERRCODE = 'check_violation';
  END IF;
  RETURN OLD;
END;
$$;

CREATE TRIGGER "growth_experiment_approvals_append_only"
  BEFORE UPDATE OR DELETE ON "growth_experiment_approvals"
  FOR EACH ROW EXECUTE FUNCTION "growth_experiment_append_only_guard"();
CREATE TRIGGER "growth_experiment_audits_append_only"
  BEFORE UPDATE OR DELETE ON "growth_experiment_audits"
  FOR EACH ROW EXECUTE FUNCTION "growth_experiment_append_only_guard"();

-- Variants: content is immutable once written (a change is a new revision).
CREATE OR REPLACE FUNCTION "growth_experiment_variant_immutable_guard"() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  RAISE EXCEPTION 'growth_experiment_variants rows are immutable; create a new revision' USING ERRCODE = 'check_violation';
END;
$$;
CREATE TRIGGER "growth_experiment_variants_immutable"
  BEFORE UPDATE ON "growth_experiment_variants"
  FOR EACH ROW EXECUTE FUNCTION "growth_experiment_variant_immutable_guard"();

REVOKE ALL ON FUNCTION "growth_experiment_append_only_guard"() FROM PUBLIC;
REVOKE ALL ON FUNCTION "growth_experiment_variant_immutable_guard"() FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- Server-only tables: no direct access from Supabase anon/authenticated roles.
-- ---------------------------------------------------------------------------
ALTER TABLE "growth_experiments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "growth_experiment_variants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "growth_experiment_approvals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "growth_experiment_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "growth_experiment_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "growth_experiment_audits" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "growth_experiments" FROM PUBLIC;
REVOKE ALL ON TABLE "growth_experiment_variants" FROM PUBLIC;
REVOKE ALL ON TABLE "growth_experiment_approvals" FROM PUBLIC;
REVOKE ALL ON TABLE "growth_experiment_assignments" FROM PUBLIC;
REVOKE ALL ON TABLE "growth_experiment_events" FROM PUBLIC;
REVOKE ALL ON TABLE "growth_experiment_audits" FROM PUBLIC;

DO $$
DECLARE
  r TEXT;
  t TEXT;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      FOREACH t IN ARRAY ARRAY[
        'growth_experiments', 'growth_experiment_variants', 'growth_experiment_approvals',
        'growth_experiment_assignments', 'growth_experiment_events', 'growth_experiment_audits'
      ] LOOP
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I', t, r);
      END LOOP;
    END IF;
  END LOOP;
END
$$;
