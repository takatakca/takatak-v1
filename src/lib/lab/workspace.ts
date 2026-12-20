import "server-only";
import { TAKBOT_ENGINES } from "@/lib/takbot/catalog";
import { modelFor } from "@/lib/takbot/relay";
import { connectedEngines, premiumUnlocked } from "@/lib/takbot/server";
import { readTrialConfig, routeForWorkspace } from "@/lib/takbot/trial";
import { DEFAULT_LAB_ORIGIN } from "./config";
import type { LabProvider } from "./providers";

// Never forward cookies, keys or workspace data to the health endpoint.
// User-configured alternative hosts remain browser-only.
export async function labAvailable(origin: string): Promise<boolean> {
  if (origin !== DEFAULT_LAB_ORIGIN) return true;
  try {
    const response = await fetch(new URL("/health", origin), {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(3000),
    });
    return response.ok && (await response.json()).status === true;
  } catch {
    return false;
  }
}

export async function workspaceProviders(clientId: string): Promise<LabProvider[]> {
  const [connected, premium] = await Promise.all([connectedEngines(), premiumUnlocked(clientId)]);
  const route = routeForWorkspace({ premiumUnlocked: premium, config: readTrialConfig(), connected });
  return TAKBOT_ENGINES.filter((engine) => engine.modes.includes("chat")).map((engine) => {
    const key = engine.key;
    const name = key === "openai" ? "ChatGPT" : engine.name.replace(/ \(.*\)$/, "");
    const allowed = route.kind === "premium" || (route.kind === "trial" && route.engineKey === key);
    const current = route.kind === "trial" && route.engineKey === key ? route.model : null;
    const model = current || modelFor(engine);
    return {
      key, name,
      model: model && /^[a-zA-Z0-9][a-zA-Z0-9._:/+-]{0,199}$/.test(model) ? model : undefined,
      state: !connected.has(key) ? "unavailable" : engine.relay === "studio" ? "studio" :
        allowed ? "selectable" : "restricted",
    };
  });
}
