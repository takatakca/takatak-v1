import "server-only";

import { getApplicationOrigin, resolvePublicUrl } from "@/lib/config/app-origin";
import { ServiceError } from "@/lib/services/service-error";

export const THREADS_OAUTH_AUTHORIZE_HOST = "https://www.threads.net";

export const THREADS_OAUTH_CALLBACK_PATH =
  "/api/social/callback/threads";

export const THREADS_OAUTH_START_SCOPES = [
  "threads_basic",
  "threads_manage_insights",
] as const;

/** Scope that lets TAKATAK publish posts on the Threads profile. */
export const THREADS_OAUTH_PERMISSION_PUBLISH =
  "threads_content_publish" as const;

/**
 * Scopes requested by the "Grant publishing" action on an existing
 * connection (incremental authorization). The basic scopes stay listed so the
 * re-issued token keeps identity and insights access.
 */
export const THREADS_OAUTH_PUBLISHING_SCOPES = [
  ...THREADS_OAUTH_START_SCOPES,
  THREADS_OAUTH_PERMISSION_PUBLISH,
] as const;

/**
 * `threads_basic_insights` is the default for every new connection and stays
 * so until the owner confirms Meta approved `threads_content_publish` (or the
 * owner tests as an app admin or tester); `threads_publishing` is only used by
 * the explicit Grant publishing action on an existing connection.
 */
export type ThreadsOAuthScopeSet = "threads_basic_insights" | "threads_publishing";

export function resolveThreadsOAuthScopes(
  scopeSet: ThreadsOAuthScopeSet = "threads_basic_insights",
): readonly string[] {
  if (scopeSet === "threads_publishing") {
    return THREADS_OAUTH_PUBLISHING_SCOPES;
  }
  return THREADS_OAUTH_START_SCOPES;
}

function trimEnv(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function assertAbsoluteHttpsOrLocalhost(value: string): void {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ServiceError(
      "unavailable",
      "Threads authorization is not configured.",
      { status: 503 },
    );
  }

  const isLocalHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
  const isHttps = parsed.protocol === "https:";

  if (!isHttps && !isLocalHttp) {
    throw new ServiceError(
      "unavailable",
      "Threads authorization is not configured.",
      { status: 503 },
    );
  }
}

export function getThreadsAppId(): string {
  const appId = trimEnv("THREADS_APP_ID");

  if (!appId) {
    throw new ServiceError(
      "unavailable",
      "Threads authorization is not configured. Ask an administrator to configure the Threads API application.",
      { status: 503 },
    );
  }

  return appId;
}

export function getThreadsOAuthRedirectUri(): string {
  const explicit = trimEnv("THREADS_OAUTH_REDIRECT_URI");

  if (explicit) {
    let resolved: string;
    try {
      resolved = stripTrailingSlash(resolvePublicUrl(explicit).href);
    } catch {
      throw new ServiceError(
        "unavailable",
        "Threads authorization is not configured.",
        { status: 503 },
      );
    }
    assertAbsoluteHttpsOrLocalhost(resolved);
    return resolved;
  }

  const origin = getApplicationOrigin();
  assertAbsoluteHttpsOrLocalhost(origin);
  return `${origin}${THREADS_OAUTH_CALLBACK_PATH}`;
}

export function buildThreadsAuthorizationUrl(options: {
  state: string;
  scopeSet?: ThreadsOAuthScopeSet;
}): string {
  if (!options.state.trim()) {
    throw new ServiceError(
      "unavailable",
      "The Threads authorization request could not be prepared.",
      { status: 503 },
    );
  }

  const url = new URL(`${THREADS_OAUTH_AUTHORIZE_HOST}/oauth/authorize`);
  url.searchParams.set("client_id", getThreadsAppId());
  url.searchParams.set("redirect_uri", getThreadsOAuthRedirectUri());
  url.searchParams.set("state", options.state);
  url.searchParams.set("response_type", "code");
  url.searchParams.set(
    "scope",
    resolveThreadsOAuthScopes(options.scopeSet).join(","),
  );

  if (url.origin !== THREADS_OAUTH_AUTHORIZE_HOST) {
    throw new ServiceError(
      "unavailable",
      "The Threads authorization host is invalid.",
      { status: 503 },
    );
  }

  return url.toString();
}
