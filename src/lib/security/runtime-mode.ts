import { isSupabaseConfigured } from "@/lib/auth/env";

export type RuntimeMode =
  | "development_foundation"
  | "staging_configured"
  | "production_configured"
  | "production_blocked";

export interface RuntimeInfo {
  mode: RuntimeMode;
  foundationAllowed: boolean;      // may the dashboard render without auth?
}

export function getRuntimeInfo(): RuntimeInfo {
  const isProduction = process.env.NODE_ENV === "production";
  const authConfigured = isSupabaseConfigured();

  if (authConfigured) {
    return {
      mode: isProduction ? "production_configured" : "staging_configured",
      foundationAllowed: false,
    };
  }
  if (!isProduction) {
    return { mode: "development_foundation", foundationAllowed: true };
  }
  return { mode: "production_blocked", foundationAllowed: false };
}
