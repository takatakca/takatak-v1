BEGIN;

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
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "workspace_brand_files_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workspace_brand_files_object_key" UNIQUE ("storageBucket", "storagePath"),
  CONSTRAINT "workspace_brand_files_size_check" CHECK ("sizeBytes" BETWEEN 1 AND 10485760),
  CONSTRAINT "workspace_brand_files_businessBrandId_clientId_fkey"
    FOREIGN KEY ("businessBrandId", "clientId")
    REFERENCES "business_brands" ("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workspace_brand_files_folderId_clientId_businessBrandId_fkey"
    FOREIGN KEY ("folderId", "clientId", "businessBrandId")
    REFERENCES "workspace_file_folders" ("id", "clientId", "businessBrandId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "workspace_brand_files_list_idx"
  ON "workspace_brand_files" ("clientId", "businessBrandId", "folderId", "createdAt", "id");

ALTER TABLE "workspace_file_folders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workspace_brand_files" ENABLE ROW LEVEL SECURITY;

COMMIT;
