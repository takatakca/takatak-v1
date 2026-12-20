// Keep the two catalogues separate. A TAKATAK key does not confer access to
// an Open WebUI model, and a model id is never an endpoint or a prompt.
export type LabProvider = {
  key: string;
  name: string;
  model?: string;
  state: "selectable" | "restricted" | "unavailable" | "studio";
};

export type LabModel = { id: string; name: string; provider: string };

const aliases: Record<string, string> = {
  chatgpt: "openai", claude: "anthropic", google: "gemini", grok: "xai",
  kimi: "moonshot", glm: "zai", "z.ai": "zai", "together.ai": "together",
};
const families: [RegExp, string][] = [
  [/^(?:gpt-(?!oss)|chatgpt-|o[134](?:-|$))/, "openai"],
  [/^claude-/, "anthropic"], [/^gemini-/, "gemini"], [/^grok-/, "xai"],
  [/^(?:mistral|codestral|magistral|ministral|pixtral)-/, "mistral"],
  [/^command-/, "cohere"], [/^sonar(?:-|$)/, "perplexity"],
];

function groupFor(id: string, owner: string, known: Set<string>) {
  const lower = id.toLowerCase();
  // Open WebUI uses "openai" for compatible transports too. Connection
  // prefixes take precedence. Do not call every Llama/GPT-OSS model ChatGPT.
  const prefix = lower.startsWith("z.ai/") ? "z.ai" : lower.split(/[/:.]/, 1)[0];
  const connection = aliases[prefix] ?? prefix;
  if (prefix !== lower && known.has(connection)) return connection;
  const vendor = aliases[owner] ?? owner;
  if (vendor !== "openai" && known.has(vendor)) return vendor;
  return families.find(([match]) => match.test(lower))?.[1] ?? "other";
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

export function webUiModels(payload: unknown, providers: LabProvider[]): LabModel[] | null {
  const rows = record(payload).data;
  if (!Array.isArray(rows)) return null;
  const known = new Set(providers.map((p) => p.key));
  const result = new Map<string, LabModel>();
  for (const item of rows) {
    const { id, name, owned_by, info, hidden, active } = record(item);
    const details = record(info);
    if (active === false || details.is_active === false || hidden || record(details.meta).hidden || record(item).is_active === false) continue;
    if (typeof id !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._:/+-]{0,199}$/.test(id) || result.has(id)) continue;
    const owner = typeof owned_by === "string" ? owned_by.toLowerCase() : "";
    result.set(id, {
      id, name: typeof name === "string" && name.trim() ? name.trim().slice(0, 140) : id,
      provider: groupFor(id, owner, known),
    });
  }
  return [...result.values()];
}

export function modelUrl(origin: string, id: string) {
  const url = new URL("/", origin);
  url.searchParams.set("model", id);
  return url.href;
}
