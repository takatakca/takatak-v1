export const WORKSPACE_FILES_BUCKET_DEFAULT = "workspace-files";
export const WORKSPACE_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const WORKSPACE_BRAND_MAX_BYTES = 1024 * 1024 * 1024;
export const WORKSPACE_BRAND_MAX_FILES = 1000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUCKET_PATTERN = /^[a-z0-9][a-z0-9._-]{2,62}$/;
const ALLOWED_EXTENSIONS = new Set(["pdf", "png", "jpg", "jpeg", "webp", "gif", "docx", "xlsx", "pptx", "txt"]);

export function workspaceFilesBucketName(value: unknown): string {
  if (value === undefined || value === null || value === "") return WORKSPACE_FILES_BUCKET_DEFAULT;
  if (typeof value !== "string") throw new Error("invalid_workspace_files_bucket");
  const name = value.trim();
  if (!BUCKET_PATTERN.test(name)) throw new Error("invalid_workspace_files_bucket");
  return name;
}

export function workspaceFileStoragePath(input: {
  clientId: string;
  businessBrandId: string;
  fileId: string;
  extension: string;
}): string {
  if (!UUID_PATTERN.test(input.clientId) || !UUID_PATTERN.test(input.businessBrandId) ||
      !UUID_PATTERN.test(input.fileId) || !ALLOWED_EXTENSIONS.has(input.extension)) {
    throw new Error("invalid_workspace_file_storage_path");
  }
  return `clients/${input.clientId}/brands/${input.businessBrandId}/${input.fileId}.${input.extension}`;
}

export function isWorkspaceFilesBucketUsable(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const bucket = value as { public?: unknown; file_size_limit?: unknown };
  if (bucket.public !== false) return false;
  if (bucket.file_size_limit === null || bucket.file_size_limit === undefined) return true;
  return typeof bucket.file_size_limit === "number" &&
    Number.isSafeInteger(bucket.file_size_limit) &&
    bucket.file_size_limit >= WORKSPACE_FILE_MAX_BYTES;
}

export function normalizeWorkspaceFolderName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (!name || name.length > 100 || /[\\/\p{Cc}]/u.test(name)) return null;
  return name;
}
