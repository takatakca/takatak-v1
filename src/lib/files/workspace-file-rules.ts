// Dashboard › Files — pure rules shared by the API, the screen and the tests.
// No I/O here: what may be stored, how names and folders are cleaned, and
// how much one workspace may keep.

export const WORKSPACE_FILES_BUCKET = "workspace-files";

/** 25 MB per file, the same limit as the Storage bucket and the table check. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

/** 2 GB per workspace. */
export const WORKSPACE_QUOTA_BYTES = 2 * 1024 * 1024 * 1024;

/** At most this many files per workspace. */
export const WORKSPACE_MAX_FILES = 5_000;

const MAX_NAME_LENGTH = 200;
const MAX_FOLDER_LENGTH = 200;
const MAX_FOLDER_DEPTH = 4;
const MAX_SEGMENT_LENGTH = 60;

/**
 * Types a workspace may keep, with the extensions each may carry. Anything
 * that can run code (executables, scripts, HTML, SVG) is refused.
 */
export const ALLOWED_FILE_TYPES: Readonly<Record<string, readonly string[]>> = {
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
  "image/heic": ["heic"],
  "image/heif": ["heif"],
  "text/plain": ["txt"],
  "text/csv": ["csv"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "application/vnd.ms-excel": ["xls"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
  "application/vnd.ms-powerpoint": ["ppt"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ["pptx"],
  "application/vnd.oasis.opendocument.text": ["odt"],
  "application/vnd.oasis.opendocument.spreadsheet": ["ods"],
  "application/vnd.oasis.opendocument.presentation": ["odp"],
  "video/mp4": ["mp4"],
  "video/quicktime": ["mov"],
  "audio/mpeg": ["mp3"],
};

const EXTENSION_TO_TYPE: Record<string, string> = Object.fromEntries(
  Object.entries(ALLOWED_FILE_TYPES).flatMap(([type, extensions]) => extensions.map((ext) => [ext, type])),
);

/** What the file picker should offer. */
export const FILE_INPUT_ACCEPT = Object.values(ALLOWED_FILE_TYPES)
  .flat()
  .map((ext) => `.${ext}`)
  .join(",");

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) return "";
  return name.slice(dot + 1).toLowerCase();
}

/**
 * The type the file is stored as. The extension decides; the browser's type
 * only has to agree when it is specific. Returns null when the file is not
 * allowed.
 */
export function resolveFileType(name: string, browserType: string): string | null {
  const ext = fileExtension(name);
  const fromExtension = EXTENSION_TO_TYPE[ext];
  if (!fromExtension) return null;
  const reported = browserType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  if (!reported || reported === "application/octet-stream") return fromExtension;
  // Browsers disagree on a few office and text types; accept any allowed
  // type for an allowed extension, but never a type outside the list.
  if (!ALLOWED_FILE_TYPES[reported]) return null;
  return fromExtension;
}

/** Strips paths, control characters and characters that break downloads. */
export function cleanFileName(raw: string): string | null {
  const base = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "");
  if (!cleaned || !fileExtension(cleaned)) return null;
  if (cleaned.length <= MAX_NAME_LENGTH) return cleaned;
  const ext = fileExtension(cleaned);
  return `${cleaned.slice(0, MAX_NAME_LENGTH - ext.length - 1).trimEnd()}.${ext}`;
}

/**
 * Folder paths are "" (top level) or up to 4 segments joined by "/".
 * Segments keep letters (any language), digits, spaces, "-", "_", "." and "&".
 * Returns null when the folder cannot be made valid.
 */
export function normalizeFolder(raw: unknown): string | null {
  if (raw === undefined || raw === null) return "";
  if (typeof raw !== "string") return null;
  const segments = raw
    .normalize("NFC")
    .split("/")
    .map((segment) => segment.replace(/\s+/g, " ").trim())
    .filter((segment) => segment.length > 0);
  if (segments.length > MAX_FOLDER_DEPTH) return null;
  for (const segment of segments) {
    if (segment.length > MAX_SEGMENT_LENGTH) return null;
    if (segment === "." || segment === "..") return null;
    if (!/^[\p{L}\p{N} _.&-]+$/u.test(segment)) return null;
  }
  const folder = segments.join("/");
  return folder.length <= MAX_FOLDER_LENGTH ? folder : null;
}

/** Storage key: never contains the client-supplied name. */
export function storagePathFor(clientId: string, fileId: string, ext: string): string {
  return `${clientId}/${fileId}${ext ? `.${ext}` : ""}`;
}

export type UploadCheck =
  | { ok: true; name: string; mimeType: string; ext: string }
  | { ok: false; reason: "name" | "type" | "empty" | "too_large" | "quota" | "count" };

export function checkUpload(input: {
  name: string;
  browserType: string;
  sizeBytes: number;
  usedBytes: number;
  fileCount: number;
}): UploadCheck {
  const name = cleanFileName(input.name);
  if (!name) return { ok: false, reason: "name" };
  const mimeType = resolveFileType(name, input.browserType);
  if (!mimeType) return { ok: false, reason: "type" };
  if (!Number.isSafeInteger(input.sizeBytes) || input.sizeBytes <= 0) return { ok: false, reason: "empty" };
  if (input.sizeBytes > MAX_FILE_BYTES) return { ok: false, reason: "too_large" };
  if (input.fileCount >= WORKSPACE_MAX_FILES) return { ok: false, reason: "count" };
  if (input.usedBytes + input.sizeBytes > WORKSPACE_QUOTA_BYTES) return { ok: false, reason: "quota" };
  return { ok: true, name, mimeType, ext: fileExtension(name) };
}

export const UPLOAD_REFUSAL_MESSAGES: Record<Exclude<UploadCheck, { ok: true }>["reason"] | "infected", { fr: string; en: string }> = {
  name: { fr: "Nom de fichier invalide (il faut une extension, par exemple .pdf).", en: "Invalid file name (it needs an extension, for example .pdf)." },
  type: {
    fr: "Ce type de fichier n’est pas accepté. Formats acceptés : PDF, images, documents Office et OpenDocument, TXT, CSV, MP4, MOV, MP3.",
    en: "This file type is not accepted. Accepted: PDF, images, Office and OpenDocument files, TXT, CSV, MP4, MOV, MP3.",
  },
  empty: { fr: "Le fichier est vide.", en: "The file is empty." },
  too_large: { fr: "Le fichier dépasse 25 Mo.", en: "The file is larger than 25 MB." },
  quota: { fr: "L’espace de 2 Go de votre compte est plein. Supprimez des fichiers pour continuer.", en: "Your 2 GB workspace space is full. Delete files to continue." },
  count: { fr: "Votre compte a atteint 5 000 fichiers.", en: "Your workspace has reached 5,000 files." },
  infected: { fr: "Le fichier a été refusé : il contient un programme ou un code malveillant connu.", en: "The file was refused: it contains a program or known malicious code." },
};

/** "1,5 Mo" / "1.5 MB". */
export function formatBytes(bytes: number, lang: "fr" | "en"): string {
  const units = lang === "fr" ? ["o", "Ko", "Mo", "Go"] : ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 10 ? 0 : 1;
  const formatted = new Intl.NumberFormat(lang === "fr" ? "fr-CA" : "en-CA", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value);
  return `${formatted} ${units[unit]}`;
}

/** Folder list with every parent folder, sorted, for the folder picker. */
export function folderTree(folders: readonly string[]): string[] {
  const all = new Set<string>();
  for (const folder of folders) {
    if (!folder) continue;
    const parts = folder.split("/");
    for (let i = 1; i <= parts.length; i += 1) all.add(parts.slice(0, i).join("/"));
  }
  return [...all].sort((a, b) => a.localeCompare(b, "fr-CA"));
}
