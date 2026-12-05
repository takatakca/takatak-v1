// Dashboard › Files: upload rules (types, names, folders, sizes, quota), the
// French and English screen, and source checks on every API route
// (permission, origin, workspace scoping, signed downloads, private bucket).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { FilesWorkspace } from "../src/components/files/files-workspace";
import { DashboardLanguageProvider } from "../src/components/layout/dashboard-language";
import {
  MAX_FILE_BYTES,
  WORKSPACE_QUOTA_BYTES,
  checkUpload,
  cleanFileName,
  folderTree,
  formatBytes,
  normalizeFolder,
  resolveFileType,
  storagePathFor,
} from "../src/lib/files/workspace-file-rules";
import { scanForMalware, EICAR_SIGNATURE } from "../src/lib/website-leads/malware-scan";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok ${name}`);
}
const read = (path: string) => readFileSync(path, "utf8");

check("allowed types come from the extension; scripts, HTML, SVG and executables are refused", () => {
  assert.equal(resolveFileType("Facture 2026.PDF", "application/pdf"), "application/pdf");
  assert.equal(resolveFileType("photo.jpeg", ""), "image/jpeg");
  assert.equal(resolveFileType("liste.csv", "application/vnd.ms-excel"), "text/csv");
  assert.equal(resolveFileType("rapport.docx", "application/octet-stream"), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  for (const name of ["page.html", "logo.svg", "run.exe", "x.js", "a.sh", "b.php", "c.bat", "archive.zip", "noextension"]) {
    assert.equal(resolveFileType(name, ""), null, name);
  }
  assert.equal(resolveFileType("fake.pdf", "text/html"), null, "a specific disallowed browser type is refused");
});

check("names lose paths and control characters, keep accents, and stay under 200 characters", () => {
  assert.equal(cleanFileName("C:\\Users\\moi\\Reçu café.pdf"), "Reçu café.pdf");
  assert.equal(cleanFileName("../../etc/passwd.txt"), "passwd.txt");
  assert.equal(cleanFileName('a<b>:"c|?*.png'), "abc.png");
  assert.equal(cleanFileName(".hidden"), null);
  assert.equal(cleanFileName("   "), null);
  const long = cleanFileName(`${"x".repeat(400)}.pdf`);
  assert.ok(long && long.length <= 200 && long.endsWith(".pdf"));
});

check("folders: up to 4 levels of letters, digits, spaces and - _ . &; no traversal", () => {
  assert.equal(normalizeFolder(""), "");
  assert.equal(normalizeFolder(undefined), "");
  assert.equal(normalizeFolder(" Factures / 2026 "), "Factures/2026");
  assert.equal(normalizeFolder("Équipe & RH/Contrats"), "Équipe & RH/Contrats");
  assert.equal(normalizeFolder("a/b/c/d"), "a/b/c/d");
  assert.equal(normalizeFolder("a/b/c/d/e"), null);
  assert.equal(normalizeFolder("../secret"), null);
  assert.equal(normalizeFolder("ok/<script>"), null);
  assert.equal(normalizeFolder("x".repeat(61)), null);
  assert.equal(normalizeFolder(42), null);
  assert.deepEqual(folderTree(["Factures/2026", "Photos", ""]), ["Factures", "Factures/2026", "Photos"]);
});

check("storage keys never contain the visitor's file name", () => {
  const path = storagePathFor("11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "pdf");
  assert.equal(path, "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.pdf");
});

check("size, count and 2 GB quota limits", () => {
  const base = { name: "a.pdf", browserType: "application/pdf", usedBytes: 0, fileCount: 0 };
  assert.deepEqual(checkUpload({ ...base, sizeBytes: 10 }), { ok: true, name: "a.pdf", mimeType: "application/pdf", ext: "pdf" });
  assert.deepEqual(checkUpload({ ...base, sizeBytes: 0 }), { ok: false, reason: "empty" });
  assert.deepEqual(checkUpload({ ...base, sizeBytes: MAX_FILE_BYTES + 1 }), { ok: false, reason: "too_large" });
  assert.deepEqual(checkUpload({ ...base, sizeBytes: 10, usedBytes: WORKSPACE_QUOTA_BYTES - 5 }), { ok: false, reason: "quota" });
  assert.deepEqual(checkUpload({ ...base, sizeBytes: 10, fileCount: 5_000 }), { ok: false, reason: "count" });
  assert.deepEqual(checkUpload({ ...base, name: "x.exe", sizeBytes: 10 }), { ok: false, reason: "type" });
});

check("executables and the EICAR test file are caught by the signature scan used on upload", () => {
  assert.equal(scanForMalware(new Uint8Array([0x4d, 0x5a, 0, 0])), "infected");
  assert.equal(scanForMalware(new TextEncoder().encode(EICAR_SIGNATURE)), "infected");
  assert.equal(scanForMalware(new TextEncoder().encode("%PDF-1.7 hello")), "clean");
});

check("sizes read naturally in French and English", () => {
  assert.equal(formatBytes(512, "en"), "512 B");
  assert.equal(formatBytes(1536, "fr"), "1,5 Ko");
  assert.equal(formatBytes(25 * 1024 * 1024, "en"), "25 MB");
});

check("the screen speaks the account language and hides write controls from read-only roles", () => {
  const fr = renderToStaticMarkup(
    createElement(DashboardLanguageProvider, { language: "fr", children: createElement(FilesWorkspace, { canUpload: true, canEdit: true }) }),
  );
  assert.match(fr, /Fichiers/);
  assert.match(fr, /Téléverser des fichiers/);
  assert.doesNotMatch(fr, /Upload files/);
  const en = renderToStaticMarkup(
    createElement(DashboardLanguageProvider, { language: "en", children: createElement(FilesWorkspace, { canUpload: false, canEdit: false }) }),
  );
  assert.match(en, /Your role can view and download files/);
  assert.doesNotMatch(en, /Upload files/);
  assert.doesNotMatch(en, /Done by the TAKATAK team/);
});

check("every API route checks the permission, the origin on writes, and scopes by the server-side workspace", () => {
  const list = read("src/app/api/files/route.ts");
  assert.match(list, /requireWorkspaceApiPermission\("view_dashboard"\)/);
  assert.match(list, /requireWorkspaceApiPermission\("create_content"\)/);
  assert.match(list, /hasValidWriteOrigin\(request\)/);
  assert.match(list, /gate\.access\.activeClientId/);
  const item = read("src/app/api/files/[fileId]/route.ts");
  assert.equal((item.match(/requireWorkspaceApiPermission\("edit_content"\)/g) ?? []).length, 2);
  assert.match(item, /readJsonBody\(request/);
  assert.match(item, /hasValidWriteOrigin\(request\)/);
  const download = read("src/app/api/files/[fileId]/download/route.ts");
  assert.match(download, /requireWorkspaceApiPermission\("view_dashboard"\)/);
  assert.match(download, /no-store/);
  assert.equal((item.match(/hasValidWriteOrigin\(request\)/g) ?? []).length, 2, "PATCH and DELETE both check the origin");
  for (const source of [list, item, download]) {
    assert.doesNotMatch(source, /searchParams\.get\("client/, "the workspace never comes from the browser");
  }
});

check("members limited to some brands cannot reach the shared drive, on the page or through the API", () => {
  const lib = read("src/lib/files/workspace-files.ts");
  assert.match(lib, /loadBrandRestriction\(access\)\) === null/);
  const routes = {
    "src/app/api/files/route.ts": 2,
    "src/app/api/files/[fileId]/route.ts": 2,
    "src/app/api/files/[fileId]/download/route.ts": 1,
  };
  for (const [path, count] of Object.entries(routes)) {
    assert.equal((read(path).match(/canUseSharedDrive\(gate\.access\)/g) ?? []).length, count, path);
  }
  const page = read("src/app/dashboard/files/page.tsx");
  assert.match(page, /const sharedDrive = restriction === null;/);
  assert.match(page, /sharedDrive \? \(\s*<FilesWorkspace/);
});

check("the data layer filters every query on the workspace and signs one-minute downloads", () => {
  const lib = read("src/lib/files/workspace-files.ts");
  assert.match(lib, /import "server-only"/);
  assert.match(lib, /findFirst\(\{ where: \{ id: fileId, clientId \} \}\)/);
  assert.match(lib, /createSignedUrl\(row\.storagePath, 60/);
  assert.match(lib, /scanForMalware\(bytes\)/);
  assert.match(lib, /upsert: false/);
  assert.doesNotMatch(lib, /getPublicUrl/);
});

check("the bucket is private and the table is server-only", () => {
  const sql = read("prisma/migrations/20261201010000_workspace_files/migration.sql");
  assert.match(sql, /VALUES \('workspace-files', 'workspace-files', false, 26214400\)/);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /REVOKE ALL ON TABLE "workspace_files" FROM PUBLIC/);
  assert.match(sql, /ARRAY\['anon','authenticated'\]/);
  assert.match(read("prisma/schema.prisma"), /model WorkspaceFile \{/);
});

check("the Files page is a real screen and keeps the request attachments list", () => {
  const page = read("src/app/dashboard/files/page.tsx");
  assert.doesNotMatch(page, /ModulePlaceholder/);
  assert.match(page, /requireWorkspacePermission\("view_dashboard", "\/dashboard\/files"\)/);
  assert.match(page, /prisma\.leadAttachment\.findMany/);
  assert.match(page, /businessBrandIdFilter\(restriction\)/);
  assert.match(page, /\/api\/leads\/attachments\//);
});

console.log(`\n${passed} Files checks passed.`);
