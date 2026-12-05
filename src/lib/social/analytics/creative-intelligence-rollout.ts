/**
 * Creative Intelligence is live for workspaces already entitled to view social.
 * This is a server-only emergency kill switch, not a pilot or per-client allowlist.
 * Data remains scoped by the signed active workspace, active brand and selected
 * connected Meta ad account in the report route.
 */
export function isCreativeIntelligenceEnabled(config: string | undefined): boolean {
  return config?.trim().toLowerCase() !== "false";
}

export function isCreativeIntelligenceEnabledAtRuntime(): boolean {
  return isCreativeIntelligenceEnabled(process.env.TAKATAK_CREATIVE_INTELLIGENCE_ENABLED);
}
