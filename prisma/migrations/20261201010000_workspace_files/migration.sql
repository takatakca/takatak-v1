-- Dashboard › Files: client workspace file manager.
-- Additive only. Bytes live in a private Storage bucket; this table holds
-- the tenant-scoped index the server checks before every download.
CREATE TABLE "workspace_files" (
  "id" UUID NOT NULL,
  "clientId" UUID NOT NULL,
  "folder" TEXT NOT NULL DEFAULT '',
  "originalName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "storageBucket" TEXT NOT NULL,
  "storagePath" TEXT NOT NULL,
  "uploadedByProfileId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "workspace_files_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workspace_files_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workspace_files_size_check" CHECK ("sizeBytes" > 0 AND "sizeBytes" <= 26214400),
  CONSTRAINT "workspace_files_folder_check" CHECK (char_length("folder") <= 200),
  CONSTRAINT "workspace_files_name_check" CHECK (char_length("originalName") BETWEEN 1 AND 200)
);
CREATE UNIQUE INDEX "workspace_files_storageBucket_storagePath_key" ON "workspace_files"("storageBucket", "storagePath");
CREATE INDEX "workspace_files_clientId_folder_createdAt_idx" ON "workspace_files"("clientId", "folder", "createdAt");

-- Server-only access: Next.js checks the workspace and permission first.
ALTER TABLE "workspace_files" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "workspace_files" FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON TABLE "workspace_files" FROM %I', role_name);
    END IF;
  END LOOP;
END $$;

-- Private bucket (no public URL). 25 MB per file. Created only where the
-- Supabase storage schema exists (local Postgres CI has none).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'buckets') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit)
    VALUES ('workspace-files', 'workspace-files', false, 26214400)
    ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 26214400;
  END IF;
END $$;
