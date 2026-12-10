import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { disconnectPrisma, getPrisma } from "../src/lib/db/prisma";

async function main() {
  const db = getPrisma();
  if (!db) throw new Error("workspace_files_db_tests_require_disposable_migrated_database");

  const clientA = randomUUID();
  const clientB = randomUUID();
  const brandA = randomUUID();
  const brandA2 = randomUUID();
  const brandB = randomUUID();
  const folderAId = randomUUID();
  const folderA2Id = randomUUID();
  const folderBId = randomUUID();

  try {
    await db.client.createMany({ data: [
      { id: clientA, name: "Workspace Files CI A" },
      { id: clientB, name: "Workspace Files CI B" },
    ] });
    await db.businessBrand.createMany({ data: [
      { id: brandA, clientId: clientA, name: "Brand A" },
      { id: brandA2, clientId: clientA, name: "Brand A2" },
      { id: brandB, clientId: clientB, name: "Brand B" },
    ] });

    const [folderA, folderA2, folderB] = await Promise.all([
      db.workspaceFileFolder.create({ data: { id: folderAId, clientId: clientA, businessBrandId: brandA, name: "Finance" } }),
      db.workspaceFileFolder.create({ data: { id: folderA2Id, clientId: clientA, businessBrandId: brandA2, name: "Finance" } }),
      db.workspaceFileFolder.create({ data: { id: folderBId, clientId: clientB, businessBrandId: brandB, name: "Finance" } }),
    ]);
    assert.ok(folderA.id && folderA2.id && folderB.id);

    await assert.rejects(
      () => db.workspaceFileFolder.create({ data: { clientId: clientA, businessBrandId: brandA, name: "Finance" } }),
      "same folder name is unique within a brand",
    );
    await assert.rejects(
      () => db.workspaceFileFolder.create({ data: { clientId: clientB, businessBrandId: brandA, name: "Foreign brand" } }),
      "a folder cannot point to a brand owned by another workspace",
    );

    const fileId = randomUUID();
    const filePath = `clients/${clientA}/brands/${brandA}/${fileId}.pdf`;
    const file = await db.workspaceFile.create({ data: {
      id: fileId, clientId: clientA, businessBrandId: brandA, folderId: folderA.id,
      storageBucket: "workspace-files", storagePath: filePath,
      originalName: "invoice.pdf", mimeType: "application/pdf", sizeBytes: 1024,
      sha256: "a".repeat(64),
    } });
    assert.equal(file.sha256, "a".repeat(64));

    await assert.rejects(
      () => db.workspaceFile.create({ data: {
        id: randomUUID(), clientId: clientA, businessBrandId: brandB, folderId: null,
        storageBucket: "workspace-files", storagePath: `clients/${clientA}/brands/${brandB}/foreign.pdf`,
        originalName: "foreign.pdf", mimeType: "application/pdf", sizeBytes: 100, sha256: "b".repeat(64),
      } }),
      "a file cannot claim another workspace's brand",
    );
    await assert.rejects(
      () => db.workspaceFile.create({ data: {
        id: randomUUID(), clientId: clientA, businessBrandId: brandA, folderId: folderA2.id,
        storageBucket: "workspace-files", storagePath: `clients/${clientA}/brands/${brandA}/wrong-folder.pdf`,
        originalName: "wrong-folder.pdf", mimeType: "application/pdf", sizeBytes: 100, sha256: "c".repeat(64),
      } }),
      "a file cannot use a folder from another brand",
    );
    await assert.rejects(
      () => db.workspaceFile.create({ data: {
        id: randomUUID(), clientId: clientA, businessBrandId: brandA, folderId: null,
        storageBucket: "workspace-files", storagePath: `clients/${clientA}/brands/${brandA}/too-large.pdf`,
        originalName: "too-large.pdf", mimeType: "application/pdf", sizeBytes: 10 * 1024 * 1024 + 1,
        sha256: "d".repeat(64),
      } }),
      "database rejects files over 10 MiB",
    );
    await assert.rejects(
      () => db.workspaceFile.create({ data: {
        id: randomUUID(), clientId: clientA, businessBrandId: brandA, folderId: null,
        storageBucket: "workspace-files", storagePath: `clients/${clientA}/brands/${brandA}/bad-hash.pdf`,
        originalName: "bad-hash.pdf", mimeType: "application/pdf", sizeBytes: 100, sha256: "not-a-hash",
      } }),
      "database rejects malformed SHA-256",
    );
    await assert.rejects(
      () => db.workspaceFile.create({ data: {
        id: randomUUID(), clientId: clientA, businessBrandId: brandA, folderId: null,
        storageBucket: "workspace-files", storagePath: filePath,
        originalName: "duplicate.pdf", mimeType: "application/pdf", sizeBytes: 100, sha256: "e".repeat(64),
      } }),
      "storage object keys are unique",
    );

    const rls = await db.$queryRaw<Array<{ table_name: string; rls: boolean }>>`
      SELECT c.relname::text AS table_name, c.relrowsecurity AS rls
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname='public' AND c.relname IN ('workspace_file_folders','workspace_brand_files')
      ORDER BY c.relname
    `;
    assert.equal(rls.length, 2);
    assert.ok(rls.every((row) => row.rls === true));

    const privileges = await db.$queryRaw<Array<{ anon_select: boolean; authenticated_select: boolean }>>`
      SELECT
        has_table_privilege('anon', 'public.workspace_brand_files', 'SELECT') AS anon_select,
        has_table_privilege('authenticated', 'public.workspace_brand_files', 'SELECT') AS authenticated_select
    `;
    assert.equal(privileges[0]?.anon_select, false);
    assert.equal(privileges[0]?.authenticated_select, false);

    console.log("Workspace files DB: brand/tenant foreign keys, folder uniqueness, size/hash/object key constraints and RLS PASS");
  } finally {
    await db.client.deleteMany({ where: { id: { in: [clientA, clientB] } } });
    await disconnectPrisma();
  }
}

void main();
