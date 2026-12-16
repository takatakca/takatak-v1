# TAKATAK MCP connector (Read) — Muse Developer Platform

Built 2026-12-16 (Matt order 10:31 EST). Nothing submitted to the portal
without Matt's yes on the exact text.

- **MCP endpoint:** `POST https://takatak.ca/api/mcp` — Streamable HTTP,
  stateless JSON-RPC 2.0 (`initialize`, `ping`, `tools/list`, `tools/call`).
  `GET /api/mcp` returns connector metadata.
- **Tools (Read only, no account, no write, no payment):**
  - `review_audit` {company, city?} — instant Google review audit
    (score, rating, problems, first actions) via the existing live
    `/api/public/review-audit`.
  - `list_services_pricing` {query?, category?, limit?} — public
    marketplace services with CAD prices before taxes, unchanged,
    from `src/lib/website/marketplace-catalog.ts`.
- **OpenAPI:** `GET https://takatak.ca/api/openapi.json` (Raw API route).
- **Domain verification:** `/.well-known/muse-challenge/<token>` echoes the
  portal-issued token segment.
- **Auth:** none for these public read tools — no OAuth/PKCE needed until
  write tools (campaign booking) are added; reviewer test account is
  therefore not required for v1 Read. Declare "Read Only / no auth" in
  Technical specs; add OAuth PKCE + reviewer account before any Write tool.
- Privacy https://takatak.ca/privacy · Terms https://takatak.ca/terms

Verify:
```
curl https://takatak.ca/api/mcp
curl -X POST https://takatak.ca/api/mcp -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
curl -X POST https://takatak.ca/api/mcp -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"list_services_pricing","arguments":{"query":"logo","limit":3}}}'
```
— Taktak
