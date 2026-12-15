-- Tenant-scoped plugin enablement. Credentials and provider tokens must never be stored here.
CREATE TABLE "workspace_plugins" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "pluginKey" VARCHAR(100) NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "config" JSONB,
  "enabledByProfileId" UUID,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workspace_plugins_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workspace_plugins_clientId_fkey"
    FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workspace_plugins_pluginKey_format_check"
    CHECK ("pluginKey" ~ '^[a-z0-9][a-z0-9._:-]{0,99}$'),
  CONSTRAINT "workspace_plugins_config_object_check"
    CHECK ("config" IS NULL OR jsonb_typeof("config") = 'object'),
  CONSTRAINT "workspace_plugins_clientId_pluginKey_key"
    UNIQUE ("clientId", "pluginKey")
);

CREATE INDEX "workspace_plugins_clientId_enabled_idx"
  ON "workspace_plugins"("clientId", "enabled");

COMMENT ON TABLE "workspace_plugins" IS
  'Tenant-scoped plugin enablement metadata. Credentials and tokens are prohibited; provider credentials stay server-side.';
COMMENT ON COLUMN "workspace_plugins"."config" IS
  'Non-secret plugin settings only. Never store API keys, tokens, passwords, or webhook secrets.';

-- Server-only table: RLS enabled, no policies and no Data API grants.
-- Application access is through the trusted Prisma server connection.
ALTER TABLE "workspace_plugins" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "workspace_plugins" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "workspace_plugins" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE "workspace_plugins" FROM authenticated;
  END IF;
END $$;
