import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** OpenAPI 3.1 for the TAKATAK public Read API (Muse Raw API route). */
export async function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "TAKATAK Public Read API",
      version: "1.0.0",
      description:
        "Read-only public tools: instant Google review audit and TAKATAK services/pricing (CAD, before taxes). MCP endpoint: POST /api/mcp (JSON-RPC 2.0). No account, no writes, no payments.",
      contact: { name: "Groupe TAKATAK", url: "https://takatak.ca", email: "support@takatak.ca" },
    },
    servers: [{ url: "https://takatak.ca" }],
    paths: {
      "/api/mcp": {
        post: {
          operationId: "mcp",
          summary: "MCP Streamable HTTP endpoint (initialize, tools/list, tools/call)",
          requestBody: {
            required: true,
            content: { "application/json": { schema: { type: "object" } } },
          },
          responses: { "200": { description: "JSON-RPC 2.0 response" } },
        },
        get: {
          operationId: "mcpInfo",
          summary: "Connector info and tool names",
          responses: { "200": { description: "Connector metadata" } },
        },
      },
      "/api/public/review-audit": {
        post: {
          operationId: "reviewAudit",
          summary: "Instant Google review audit by business name",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { company: { type: "string" } },
                  required: ["company"],
                },
              },
            },
          },
          responses: { "200": { description: "Audit score, place, problems and actions" } },
        },
      },
    },
  });
}
