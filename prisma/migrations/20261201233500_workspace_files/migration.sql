BEGIN;

-- The legacy client-level public.workspace_files table is intentionally untouched.
-- This brand-scoped library has a separate Prisma model and composite ownership keys.
CREATE TABLE "workspace_file_folders" (
  "id" UUID NOT NULL,
  "clientId" UUID NOT NULL,
  "businessBrandId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "workspace_file_folders_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workspace_folders_scope_key" UNIQUE ("id", "clientId", "businessBrandId"),
  CONSTRAINT "workspace_folders_name_key" UNIQUE ("clientId", "businessBrandId", "name"),
  CONSTRAINT "workspace_folders_name_length" CHECK (char_length(btrim("name")) BETWEEN 1 AND 100),
  CONSTRAINT "workspace_file_folders_businessBrandId_clientId_fkey"
    FOREIGN KEY ("businessBrandId", "clientId")
    REFERENCES "business_brands" ("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "workspace_brand_files" (
  "id" UUID NOT NULL,
  "clientId" UUID NOT NULL,
  "businessBrandId" UUID NOT NULL,
  "folderId" UUID,
  "storageBucket" TEXT NOT NULL,
  "storagePath" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "sha256" CHAR(64) NOT NULL,
  "uploadedByProfileId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "workspace_brand_files_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workspace_brand_files_object_key" UNIQUE ("storageBucket", "storagePath"),
  CONSTRAINT "workspace_brand_files_size_check" CHECK ("sizeBytes" BETWEEN 1 AND 10485760),
  CONSTRAINT "workspace_brand_files_name_check" CHECK (char_length("originalName") BETWEEN 1 AND 200),
  CONSTRAINT "workspace_brand_files_mime_check" CHECK ("mimeType" IN (
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain'
  )),
  CONSTRAINT "workspace_brand_files_sha256_check" CHECK ("sha256" ~ '^[0-9a-f]{64}$'),
  CONSTRAINT "workspace_brand_files_businessBrandId_clientId_fkey"
    FOREIGN KEY ("businessBrandId", "clientId")
    REFERENCES "business_brands" ("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workspace_brand_files_folderId_clientId_businessBrandId_fkey"
    FOREIGN KEY ("folderId", "clientId", "businessBrandId")
    REFERENCES "workspace_file_folders" ("id", "clientId", "businessBrandId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workspace_brand_files_uploadedByProfileId_fkey"
    FOREIGN KEY ("uploadedByProfileId") REFERENCES "profiles" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "workspace_brand_files_list_idx"
  ON "workspace_brand_files" ("clientId", "businessBrandId", "folderId", "createdAt", "id");
CREATE INDEX "workspace_brand_files_uploaded_by_idx"
  ON "workspace_brand_files" ("uploadedByProfileId");

-- The browser never accesses these tables directly. The server uses Prisma
-- with its private database connection and enforces workspace/brand access.
ALTER TABLE "workspace_file_folders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workspace_brand_files" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "workspace_file_folders" FROM PUBLIC;
REVOKE ALL ON TABLE "workspace_brand_files" FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON TABLE "workspace_file_folders" FROM %I', role_name);
      EXECUTE format('REVOKE ALL ON TABLE "workspace_brand_files" FROM %I', role_name);
    END IF;
  END LOOP;
END $$;

COMMIT;
