// Input accepted by POST /api/integrations/knowledgeai/search.
//
// The query limit must equal the one of the private KnowledgeAI service
// (takatakca/knowledgeAI, private-knowledge/src/service.cjs). A longer query is
// refused there, and the browser would then see "Unavailable" instead of
// "Invalid request".
export const KNOWLEDGEAI_SEARCH_MAX_QUERY_LENGTH = 120;
export const KNOWLEDGEAI_SEARCH_MAX_LIMIT = 20;

export interface KnowledgeAISearchInput {
  q: string;
  limit: number;
}

export function parseKnowledgeAISearchInput(
  body: unknown,
): KnowledgeAISearchInput | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const input = body as Record<string, unknown>;
  if (Object.keys(input).some((key) => key !== "q" && key !== "limit")) {
    return null;
  }
  const q = input.q;
  const limit =
    input.limit === undefined ? KNOWLEDGEAI_SEARCH_MAX_LIMIT : input.limit;
  if (typeof q !== "string" || q.length > KNOWLEDGEAI_SEARCH_MAX_QUERY_LENGTH) {
    return null;
  }
  if (
    typeof limit !== "number" || !Number.isInteger(limit) ||
    limit < 1 || limit > KNOWLEDGEAI_SEARCH_MAX_LIMIT
  ) {
    return null;
  }
  return { q, limit };
}
