import { TavilySearch } from "@langchain/tavily";
import type { StructuredToolInterface } from "@langchain/core/tools";

/**
 * Web-search tool for grounding (US3 / FR-010). Returns null when no Tavily key
 * is configured so the agent still runs, just ungrounded — never a hard failure.
 */
export function buildSearchTools(): StructuredToolInterface[] {
  const key = process.env.TAVILY_API_KEY;
  if (!key) return [];
  const search = new TavilySearch({
    maxResults: 4,
    tavilyApiKey: key,
    topic: "general",
  });
  return [search as unknown as StructuredToolInterface];
}
