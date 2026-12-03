import "server-only";

import { getSupabaseAdminClient } from "@/lib/auth/supabase-admin";

export function workspaceFilesBucket() {
  return process.env.WEBSITE_LEADS_UPLOAD_BUCKET?.trim() || "website-lead-attachments";
}

/** The same private bucket can hold request attachments and a separate workspace-files prefix. */
export async function privateWorkspaceFileStorage(bucket: string) {
  const client = getSupabaseAdminClient();
  if (!client) return null;

  const result = await client.storage.getBucket(bucket);
  if (result.error || result.data?.public !== false) return null;
  return client.storage.from(bucket);
}
