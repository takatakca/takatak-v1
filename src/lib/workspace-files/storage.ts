import "server-only";

import { getSupabaseAdminClient } from "@/lib/auth/supabase-admin";
import { isWorkspaceFilesBucketUsable, workspaceFilesBucketName } from "@/lib/workspace-files/policy";

export function workspaceFilesBucket(): string {
  try {
    return workspaceFilesBucketName(process.env.WORKSPACE_FILES_BUCKET);
  } catch {
    return "";
  }
}

/** Private workspace files are accessed only by server routes using the admin client. */
export async function privateWorkspaceFileStorage(bucket: string) {
  const configuredBucket = workspaceFilesBucket();
  if (!configuredBucket || bucket !== configuredBucket) return null;

  const client = getSupabaseAdminClient();
  if (!client) return null;

  const result = await client.storage.getBucket(bucket);
  if (result.error || !isWorkspaceFilesBucketUsable(result.data)) return null;
  return client.storage.from(bucket);
}
