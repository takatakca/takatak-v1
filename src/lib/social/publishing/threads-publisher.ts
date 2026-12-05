// Threads publishing adapter (Threads API, graph.threads.net).
//
// Text posts, and text with one image. Publishing is a two-step container flow:
//   1. POST /{threads-user-id}/threads          → { id: <container id> }
//   2. GET  /{container-id}?fields=status        until FINISHED (bounded)
//   3. POST /{threads-user-id}/threads_publish   → { id: <media id> }
//   4. GET  /{media-id}?fields=id,permalink,timestamp (verification only)
// Only step 3 can create a visible post, so only a step-3 transport failure is
// reported as ambiguous; the worker then reconciles before any retry.
// The token travels in the POST body, and in the query of GET requests the way
// the existing Threads connection code reads the API (server to Threads only).
// It is never logged and never returned.

import {
  THREADS_TEXT_LIMIT,
  canonicalCaption,
  type PublicationErrorCategory,
} from "@/lib/social/publishing/publication-model";

const GRAPH = "https://graph.threads.net/v1.0";
const REQUEST_TIMEOUT_MS = 20_000;
const RECONCILE_LIMIT = 25;
/** Container status polls before giving up (text is usually ready at once). */
export const THREADS_CONTAINER_MAX_POLLS = 12;
export const THREADS_CONTAINER_POLL_INTERVAL_MS = 5_000;

export type ThreadsTransportResponse = { status: number; body: unknown };

/** Same request shape as the Facebook and Instagram transports, so one fake serves all. */
export type ThreadsPublishTransport = (request: {
  method: "GET" | "POST";
  url: URL;
  headers: Record<string, string>;
  form?: URLSearchParams;
  timeoutMs: number;
}) => Promise<ThreadsTransportResponse>;

export type ThreadsPublishInput = {
  threadsUserId: string;
  accessToken: string;
  text: string;
  /** Optional single public HTTPS image. Video is not supported by this adapter yet. */
  imageUrl?: string | null;
  maxStatusPolls?: number;
  pollIntervalMs?: number;
};

export type ThreadsPublishResult =
  | { ok: true; remotePostId: string; permalinkUrl: string | null; verified: boolean; containerId: string }
  | {
      ok: false;
      category: PublicationErrorCategory;
      retryable: boolean;
      /** Safe for operators; never contains tokens. */
      message: string;
      /** True only when threads_publish may have reached Threads. */
      ambiguous: boolean;
    };

export type ThreadsReconcileResult =
  | { found: true; remotePostId: string; permalinkUrl: string | null; createdAt: string }
  | { found: false }
  | { found: "unknown"; category: PublicationErrorCategory; message: string };

const SAFE_URL = /^https:\/\/[^\s]{1,2000}$/;

function graphUrl(path: string): URL {
  return new URL(`${GRAPH}/${path.replace(/^\//, "")}`);
}

export const defaultThreadsPublishTransport: ThreadsPublishTransport = async (request) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), request.timeoutMs);
  try {
    const response = await fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.form,
      redirect: "error",
      cache: "no-store",
      signal: controller.signal,
    });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    return { status: response.status, body };
  } finally {
    clearTimeout(timer);
  }
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function readString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * Classify a Threads API failure. Threads uses Meta's Graph error envelope and
 * codes: 190 token, 10 / 200-299 permission, 4 / 17 / 32 / 613 rate limits
 * (the 250-posts-per-24h publishing quota included), 1 / 2 temporary,
 * 100 invalid parameter, 368 blocked.
 */
export function classifyThreadsPublishFailure(
  status: number,
  body: unknown,
): { category: PublicationErrorCategory; retryable: boolean; message: string } {
  const error = asRecord(asRecord(body).error);
  const code = typeof error.code === "number" ? error.code : null;
  const message = typeof error.message === "string" ? error.message.slice(0, 300) : `Threads returned HTTP ${status}.`;
  if (code === 190 || status === 401) return { category: "authorization_expired", retryable: false, message };
  if (code === 10 || (code !== null && code >= 200 && code <= 299) || status === 403) {
    return { category: "permission_denied", retryable: false, message };
  }
  if (code === 4 || code === 17 || code === 32 || code === 613 || status === 429) {
    return { category: "rate_limited", retryable: true, message };
  }
  if (code === 1 || code === 2 || status >= 500) return { category: "provider_unavailable", retryable: true, message };
  if (code === 100 || code === 368 || status === 400) return { category: "invalid_content", retryable: false, message };
  return { category: "unknown", retryable: false, message };
}

function refuse(category: PublicationErrorCategory, message: string): ThreadsPublishResult {
  return { ok: false, category, retryable: false, message, ambiguous: false };
}

/** Validate before any network call. Exported for the worker and the tests. */
export function validateThreadsPublishInput(input: ThreadsPublishInput): ThreadsPublishResult | null {
  if (!input.threadsUserId.trim() || !input.accessToken.trim()) {
    return refuse("not_configured", "The Threads credential is missing.");
  }
  const text = canonicalCaption(input.text);
  if (!text) return refuse("invalid_content", "The post text is empty.");
  if (text.length > THREADS_TEXT_LIMIT) {
    return refuse("invalid_content", `Threads posts accept at most ${THREADS_TEXT_LIMIT} characters.`);
  }
  const image = input.imageUrl?.trim() || null;
  if (image && !SAFE_URL.test(image)) return refuse("invalid_content", "The image must be a public https URL.");
  return null;
}

function transportFailure(error: unknown, ambiguous: boolean): ThreadsPublishResult {
  const aborted = error instanceof Error && error.name === "AbortError";
  return {
    ok: false,
    category: aborted ? "timeout" : "provider_unavailable",
    retryable: true,
    message: aborted ? "Threads did not answer in time." : "Threads could not be reached.",
    ambiguous,
  };
}

function post(transport: ThreadsPublishTransport, url: URL, form: URLSearchParams) {
  return transport({ method: "POST", url, headers: { "content-type": "application/x-www-form-urlencoded" }, form, timeoutMs: REQUEST_TIMEOUT_MS });
}

function get(transport: ThreadsPublishTransport, url: URL, accessToken: string) {
  url.searchParams.set("access_token", accessToken);
  return transport({ method: "GET", url, headers: {}, timeoutMs: REQUEST_TIMEOUT_MS });
}

/**
 * Publish one Threads post (text, or text with one image). Returns the media
 * id and, when the follow-up read succeeds, the permalink. Container failures
 * are safe to retry because a container alone publishes nothing.
 */
export async function publishThreadsPost(
  input: ThreadsPublishInput,
  transport: ThreadsPublishTransport = defaultThreadsPublishTransport,
  sleep: (ms: number) => Promise<void> = defaultSleep,
): Promise<ThreadsPublishResult> {
  const invalid = validateThreadsPublishInput(input);
  if (invalid) return invalid;
  const text = canonicalCaption(input.text);
  const userPath = `/${encodeURIComponent(input.threadsUserId.trim())}`;

  // 1. Container.
  const createForm = new URLSearchParams();
  createForm.set("access_token", input.accessToken);
  createForm.set("text", text);
  const image = input.imageUrl?.trim() || null;
  if (image) {
    createForm.set("media_type", "IMAGE");
    createForm.set("image_url", image);
  } else {
    createForm.set("media_type", "TEXT");
  }
  let created: ThreadsTransportResponse;
  try {
    created = await post(transport, graphUrl(`${userPath}/threads`), createForm);
  } catch (error) {
    return transportFailure(error, false);
  }
  if (created.status < 200 || created.status >= 300) {
    return { ok: false, ...classifyThreadsPublishFailure(created.status, created.body), ambiguous: false };
  }
  const containerId = readString(asRecord(created.body), "id");
  if (!containerId) {
    return { ok: false, category: "unknown", retryable: true, message: "Threads accepted the post without a container id.", ambiguous: false };
  }

  // 2. Bounded status polling.
  const maxPolls = Math.max(1, Math.min(input.maxStatusPolls ?? THREADS_CONTAINER_MAX_POLLS, 60));
  const interval = Math.max(0, input.pollIntervalMs ?? THREADS_CONTAINER_POLL_INTERVAL_MS);
  let ready = false;
  for (let attempt = 0; attempt < maxPolls; attempt += 1) {
    let status: ThreadsTransportResponse;
    try {
      const url = graphUrl(`/${encodeURIComponent(containerId)}`);
      url.searchParams.set("fields", "status,error_message");
      status = await get(transport, url, input.accessToken);
    } catch (error) {
      return transportFailure(error, false);
    }
    if (status.status < 200 || status.status >= 300) {
      return { ok: false, ...classifyThreadsPublishFailure(status.status, status.body), ambiguous: false };
    }
    const state = (readString(asRecord(status.body), "status") ?? "").toUpperCase();
    if (state === "FINISHED") {
      ready = true;
      break;
    }
    if (state === "ERROR" || state === "EXPIRED") {
      const detail = readString(asRecord(status.body), "error_message");
      return refuse("invalid_content", detail ? `Threads could not process the post: ${detail.slice(0, 200)}` : "Threads could not process the post.");
    }
    if (state === "PUBLISHED") {
      return { ok: false, category: "unknown", retryable: true, message: "Threads reports the container as already published.", ambiguous: true };
    }
    if (attempt + 1 < maxPolls && interval > 0) await sleep(interval);
  }
  if (!ready) {
    return { ok: false, category: "timeout", retryable: true, message: "Threads is still processing the post; the attempt will be retried.", ambiguous: false };
  }

  // 3. Publish.
  const publishForm = new URLSearchParams();
  publishForm.set("access_token", input.accessToken);
  publishForm.set("creation_id", containerId);
  let published: ThreadsTransportResponse;
  try {
    published = await post(transport, graphUrl(`${userPath}/threads_publish`), publishForm);
  } catch (error) {
    return transportFailure(error, true);
  }
  if (published.status < 200 || published.status >= 300) {
    return { ok: false, ...classifyThreadsPublishFailure(published.status, published.body), ambiguous: false };
  }
  const remotePostId = readString(asRecord(published.body), "id");
  if (!remotePostId) {
    return { ok: false, category: "unknown", retryable: false, message: "Threads accepted the publication without a media id.", ambiguous: true };
  }

  // 4. Verify (never undoes a successful publish).
  const verification = await verifyThreadsPost({ remotePostId, accessToken: input.accessToken }, transport);
  return { ok: true, remotePostId, permalinkUrl: verification.ok ? verification.permalinkUrl : null, verified: verification.ok, containerId };
}

/** Read the published post back for its permalink. */
export async function verifyThreadsPost(
  input: { remotePostId: string; accessToken: string },
  transport: ThreadsPublishTransport = defaultThreadsPublishTransport,
): Promise<{ ok: true; permalinkUrl: string | null; createdAt: string | null } | { ok: false }> {
  try {
    const url = graphUrl(`/${encodeURIComponent(input.remotePostId)}`);
    url.searchParams.set("fields", "id,permalink,timestamp");
    const response = await get(transport, url, input.accessToken);
    if (response.status < 200 || response.status >= 300) return { ok: false };
    const body = asRecord(response.body);
    if (readString(body, "id") !== input.remotePostId) return { ok: false };
    return { ok: true, permalinkUrl: readString(body, "permalink"), createdAt: readString(body, "timestamp") };
  } catch {
    return { ok: false };
  }
}

/**
 * After an ambiguous attempt, look for a post with the same text created since
 * `since` on the profile. Used before any retry so a timeout on threads_publish
 * never duplicates a post.
 */
export async function reconcileThreadsPost(
  input: { threadsUserId: string; accessToken: string; text: string; since: Date },
  transport: ThreadsPublishTransport = defaultThreadsPublishTransport,
): Promise<ThreadsReconcileResult> {
  const wanted = canonicalCaption(input.text);
  if (!wanted) return { found: false };
  try {
    const url = graphUrl(`/${encodeURIComponent(input.threadsUserId.trim())}/threads`);
    url.searchParams.set("fields", "id,text,timestamp,permalink");
    url.searchParams.set("since", String(Math.floor(input.since.getTime() / 1000)));
    url.searchParams.set("limit", String(RECONCILE_LIMIT));
    const response = await get(transport, url, input.accessToken);
    if (response.status < 200 || response.status >= 300) {
      const failure = classifyThreadsPublishFailure(response.status, response.body);
      return { found: "unknown", category: failure.category, message: failure.message };
    }
    const data = asRecord(response.body).data;
    const rows = Array.isArray(data) ? data : [];
    const sinceMs = input.since.getTime();
    for (const item of rows) {
      const row = asRecord(item);
      const id = readString(row, "id");
      const text = typeof row.text === "string" ? canonicalCaption(row.text) : "";
      const timestamp = readString(row, "timestamp");
      const createdMs = timestamp ? Date.parse(timestamp) : NaN;
      if (Number.isFinite(createdMs) && createdMs < sinceMs) continue;
      if (id && text === wanted) {
        return { found: true, remotePostId: id, permalinkUrl: readString(row, "permalink"), createdAt: timestamp ?? new Date().toISOString() };
      }
    }
    return { found: false };
  } catch {
    return { found: "unknown", category: "provider_unavailable", message: "Threads could not be reached for reconciliation." };
  }
}
