import { NextResponse } from "next/server";

import {
  getMarketplacePackages,
  searchMarketplacePackages,
} from "@/lib/website/marketplace-catalog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * TAKATAK MCP server (Read only) — Muse Developer Platform connector.
 * Streamable HTTP, stateless JSON-RPC 2.0. Public read tools only:
 * instant Google review audit + public services/pricing. No account,
 * no write, no payment, no email. Prices come from the live marketplace
 * catalog, unchanged (CAD, before taxes).
 */

const PROTOCOL_VERSION = "2025-03-26";

const TOOLS = [
  {
    name: "review_audit",
    description:
      "Run an instant Google review audit for a business by name (Québec/Canada). Returns score, rating, review count, problems and first actions. Read only, no account needed. / Audit instantané des avis Google d'une entreprise par son nom.",
    inputSchema: {
      type: "object",
      properties: {
        company: { type: "string", description: "Business name, e.g. 'PPP Montréal NDG'" },
        city: { type: "string", description: "Optional city to disambiguate" },
      },
      required: ["company"],
    },
    annotations: { readOnlyHint: true, destructiveHint: false },
  },
  {
    name: "list_services_pricing",
    description:
      "List TAKATAK public services/packages with CAD prices (before taxes), optionally filtered by search text or category. Read only. / Liste les services et prix publics TAKATAK en CAD, avant taxes.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional search text, e.g. 'logo', 'réseaux sociaux', 'hébergement'" },
        category: { type: "string", description: "Optional category slug" },
        limit: { type: "number", description: "Max results (default 12, max 40)" },
      },
    },
    annotations: { readOnlyHint: true, destructiveHint: false },
  },
];

function rpc(id: unknown, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result });
}
function rpcError(id: unknown, code: number, message: string) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
}
function toolText(payload: unknown) {
  return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }], structuredContent: payload };
}

async function callTool(name: string, args: Record<string, unknown>, origin: string) {
  if (name === "review_audit") {
    const company = typeof args.company === "string" ? args.company.trim() : "";
    if (!company) throw new Error("company is required");
    const city = typeof args.city === "string" ? args.city.trim() : "";
    const res = await fetch(`${origin}/api/public/review-audit`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ company: city ? `${company} ${city}` : company }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return { ...data, auditUrl: `${origin}/audit`, connector: "TAKATAK", readOnly: true };
  }
  if (name === "list_services_pricing") {
    const query = typeof args.query === "string" ? args.query.trim() : "";
    const category = typeof args.category === "string" ? args.category.trim() : undefined;
    const limit = Math.min(40, Math.max(1, Number(args.limit) || 12));
    const items = (query ? searchMarketplacePackages(query, category) : getMarketplacePackages(category))
      .slice(0, limit)
      .map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        categoryName: p.categoryName,
        blurb: p.blurb,
        currency: "CAD",
        pricesBeforeTaxes: true,
        tiers: p.tiers.map((t) => ({
          name: t.name,
          priceCad: t.priceCents / 100,
          deliveryDays: t.deliveryDays,
          revisions: t.revisions,
          includes: t.includes,
        })),
        url: `${origin}/marketplace`,
      }));
    return { ok: true, count: items.length, services: items, pricingUrl: `${origin}/pricing`, readOnly: true };
  }
  throw new Error(`Unknown tool: ${name}`);
}

export async function GET() {
  return NextResponse.json({
    name: "TAKATAK",
    description: "TAKATAK MCP server (Read only): instant Google review audit + public services/pricing.",
    protocol: "Model Context Protocol, Streamable HTTP (JSON-RPC 2.0, POST)",
    protocolVersion: PROTOCOL_VERSION,
    tools: TOOLS.map((t) => t.name),
    auth: "none (public read tools)",
    website: "https://takatak.ca",
    privacy: "https://takatak.ca/privacy",
    terms: "https://takatak.ca/terms",
    openapi: "https://takatak.ca/api/openapi.json",
  });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return rpcError(null, -32700, "Parse error");
  }
  const id = body.id;
  const method = typeof body.method === "string" ? body.method : "";
  const params = (body.params ?? {}) as Record<string, unknown>;
  const origin = new URL(request.url).origin;

  if (method === "initialize") {
    return rpc(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: { name: "TAKATAK", version: "1.0.0" },
      instructions:
        "Read-only TAKATAK connector. Use review_audit for an instant Google review audit by business name, and list_services_pricing for public TAKATAK services and CAD prices (before taxes). No account, no writes, no payments through this connector.",
    });
  }
  if (method === "ping") return rpc(id, {});
  if (method.startsWith("notifications/")) return new NextResponse(null, { status: 202 });
  if (method === "tools/list") return rpc(id, { tools: TOOLS });
  if (method === "tools/call") {
    const name = typeof params.name === "string" ? params.name : "";
    const args = (params.arguments ?? {}) as Record<string, unknown>;
    try {
      return rpc(id, toolText(await callTool(name, args, origin)));
    } catch (e) {
      return rpc(id, {
        content: [{ type: "text", text: e instanceof Error ? e.message : "Tool error" }],
        isError: true,
      });
    }
  }
  return rpcError(id, -32601, `Method not found: ${method}`);
}
