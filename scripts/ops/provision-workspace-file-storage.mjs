import { createClient } from "@supabase/supabase-js";

import { WORKSPACE_FILES_BUCKET_DEFAULT, WORKSPACE_FILE_MAX_BYTES } from "../../src/lib/workspace-files/policy.js";

const bucket = process.env.WORKSPACE_FILES_BUCKET?.trim() || WORKSPACE_FILES_BUCKET_DEFAULT;
const apiUrl = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_SECRET_KEY?.trim();

function fail(message) {
  console.error(`[workspace-file-storage] ${message}`);
  process.exit(1);
}

if (!/^[a-z0-9][a-z0-9._-]{2,62}$/.test(bucket)) fail("The configured workspace files bucket name is invalid.");
if (!apiUrl || !key) fail("The application Supabase URL and server key must be configured.");

let url;
try {
  url = new URL(apiUrl);
} catch {
  fail("The application Supabase URL is invalid.");
}
if (url.protocol !== "https:" || url.username || url.password) fail("The application Supabase URL must use HTTPS without embedded credentials.");

const { storage } = createClient(url.href, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: {
    fetch: (input, options) => fetch(input, {
      ...options, redirect: "error", signal: AbortSignal.timeout(12_000),
    }),
  },
});

let result = await storage.getBucket(bucket);
if (result.error &&
    (result.error.status === 404 || result.error.statusCode === "404" || result.error.code === "NoSuchBucket")) {
  await storage.createBucket(bucket, { public: false, fileSizeLimit: WORKSPACE_FILE_MAX_BYTES });
  result = await storage.getBucket(bucket);
}

if (!result.data) fail("Storage could not verify the bucket using the application's server credentials.");
if (result.data.public !== false) fail("The workspace files bucket is public. Use a private bucket.");
if (result.data.file_size_limit != null && result.data.file_size_limit < WORKSPACE_FILE_MAX_BYTES) {
  fail("The private bucket has a per-file limit below 10 MiB.");
}

console.log(`[workspace-file-storage] ${bucket} verified private; the application enforces the 10 MiB and MIME limits.`);
