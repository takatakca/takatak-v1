import assert from "node:assert/strict";

import { checkAttachment } from "../src/lib/website-leads/attachments";
import { EICAR_SIGNATURE, scanForMalware } from "../src/lib/website-leads/malware-scan";
import {
  WORKSPACE_FILE_MAX_BYTES,
  isWorkspaceFilesBucketUsable,
  normalizeWorkspaceFolderName,
  workspaceFileStoragePath,
  workspaceFilesBucketName,
} from "../src/lib/workspace-files/policy";

const clientId = "11111111-1111-4111-8111-111111111111";
const brandId = "22222222-2222-4222-8222-222222222222";
const fileId = "33333333-3333-4333-8333-333333333333";

assert.equal(workspaceFilesBucketName(undefined), "workspace-files");
assert.equal(workspaceFilesBucketName("workspace-files"), "workspace-files");
assert.throws(() => workspaceFilesBucketName("bad bucket"));
assert.throws(() => workspaceFilesBucketName("../public"));

assert.equal(
  workspaceFileStoragePath({ clientId, businessBrandId: brandId, fileId, extension: "pdf" }),
  `clients/${clientId}/brands/${brandId}/${fileId}.pdf`,
);
assert.throws(() => workspaceFileStoragePath({ clientId, businessBrandId: brandId, fileId, extension: "../pdf" }));
assert.throws(() => workspaceFileStoragePath({ clientId: "../tenant", businessBrandId: brandId, fileId, extension: "pdf" }));

assert.equal(isWorkspaceFilesBucketUsable({ public: false, file_size_limit: 25 * 1024 * 1024 }), true);
assert.equal(isWorkspaceFilesBucketUsable({ public: false, file_size_limit: WORKSPACE_FILE_MAX_BYTES - 1 }), false);
assert.equal(isWorkspaceFilesBucketUsable({ public: true, file_size_limit: 25 * 1024 * 1024 }), false);
assert.equal(isWorkspaceFilesBucketUsable(null), false);

assert.equal(normalizeWorkspaceFolderName("  Finance  "), "Finance");
assert.equal(normalizeWorkspaceFolderName(""), null);
assert.equal(normalizeWorkspaceFolderName("folder/name"), null);
assert.equal(normalizeWorkspaceFolderName("folder\\name"), null);
assert.equal(normalizeWorkspaceFolderName("bad\nname"), null);
assert.equal(normalizeWorkspaceFolderName("x".repeat(101)), null);

const pdf = Buffer.from("%PDF-1.7\nsynthetic");
assert.equal(checkAttachment("invoice.pdf", pdf).ok, true);
assert.equal(checkAttachment("invoice.png", pdf).ok, false);
assert.equal(checkAttachment("invoice.exe", pdf).ok, false);
assert.equal(checkAttachment("large.pdf", Buffer.alloc(WORKSPACE_FILE_MAX_BYTES + 1)).ok, false);
assert.equal(scanForMalware(Buffer.from(EICAR_SIGNATURE)), "infected");

console.log("Workspace files policy: private bucket, tenant paths, folder names, type/size and known-signature checks PASS");
