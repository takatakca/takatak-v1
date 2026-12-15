// New challenges keep the address in this tab, out of URLs and access logs.
// Older inbound links can still supply an explicit address.
export type EmailProvider = "supabase-email" | "recovery-email";

export function emailChallengeHref(provider: EmailProvider, nextPath: string) {
  const params = new URLSearchParams({ provider });
  if (nextPath !== "/dashboard") params.set("next", nextPath);
  return `/otp?${params}`;
}

export function challengeEmail(
  params: Pick<URLSearchParams, "get">,
  storedEmail: string | null,
) {
  const explicit = params.get("email");
  if (explicit !== null) return explicit.trim();
  const provider = params.get("provider");
  if (params.get("phone") || (provider !== "supabase-email" && provider !== "recovery-email")) {
    return "";
  }
  return storedEmail?.trim() ?? "";
}
