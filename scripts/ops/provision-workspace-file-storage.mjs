import { createClient } from "@supabase/supabase-js";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const bucket = process.env.WEBSITE_LEADS_UPLOAD_BUCKET?.trim() || "website-lead-attachments";
const apiUrl = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_SECRET_KEY?.trim();

function fail(message) {
  console.error(`[workspace-file-storage] ${message}`);
  process.exit(1);
}

if (!/^[a-z0-9][a-z0-9._-]{2,62}$/.test(bucket)) fail("The configured bucket name is invalid.");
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
  await storage.createBucket(bucket, { public: false, fileSizeLimit: MAX_UPLOAD_BYTES });
  // Another operator may have created it concurrently. Verify the final state
  // rather than trusting either the create response or an assumed default.
  result = await storage.getBucket(bucket);
}

if (!result.data) fail("Storage could not verify the bucket using the application's server credentials.");
if (result.data.public !== false) fail("The configured bucket is public. Use a private bucket for workspace files.");
if (result.data.file_size_limit != null && result.data.file_size_limit < MAX_UPLOAD_BYTES) {
  fail("The configured private bucket has a per-file limit below 10 MiB.");
}

console.log(`[workspace-file-storage] ${bucket} verified private with a bucket limit that allows 10 MiB.`);
