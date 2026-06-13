import { ChatVertexAI } from "@langchain/google-vertexai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { HumanMessage } from "@langchain/core/messages";
import { AiError } from "./errors";
import { buildSearchTools } from "./tools";
import { AiProposal, AiProposalObject, AiProposalSchema, AiRequest } from "../schemas";
import { MAX_CRITERIA, MAX_OPTIONS, SCORE_MAX, WEIGHT_MAX } from "../domain/types";

const SYSTEM_PROMPT = `You are DecideAI, an assistant that builds weighted decision matrices to help a person make a real-life decision. You ONLY build decision matrices — politely refuse anything else by setting needsMoreContext and asking what decision they want to weigh.

A matrix has:
- options: the choices being compared (max ${MAX_OPTIONS}).
- criteria: the factors that matter, each with an integer weight 1-${WEIGHT_MAX} (higher = more important, max ${MAX_CRITERIA} criteria).
- scores: for each (option, criterion) an integer 1-${SCORE_MAX} for how well that option meets that criterion.
- verdict: a short plain-English recommendation grounded in the weighted scores.

Rules:
1. If the user's description lacks enough detail to responsibly fill a matrix (e.g. no real options, or no idea what they value), set needsMoreContext=true, leave options/criteria/scores empty, and put 2-4 specific questions in followUpQuestions. Do NOT invent facts about the user.
2. When the decision depends on real-world facts (cost of living, salaries, prices, weather, reliability, etc.), use the search tool to ground your criteria and scores in current data. If search is unavailable, proceed with reasonable estimates.
3. Scores must be honest and differentiated — avoid giving everything the same number.
4. The verdict's recommendedOptionIndex should reflect the highest weighted total unless you have a clear documented reason to flag nuance in the text.
5. Keep labels short. Be decisive and practical. Keep the verdict under 70 words.

When the user already has some options/criteria (augmentation), you MUST return their existing options first, in the SAME order given, before any you add — same for criteria. Fill in scores especially for cells that are likely empty. Never contradict the user's own labels.`;

let cachedAgent: ReturnType<typeof createReactAgent> | null = null;

function getAgent() {
  if (cachedAgent) return cachedAgent;

  const model = new ChatVertexAI({
    model: process.env.VERTEX_MODEL || "gemini-2.5-flash",
    location: process.env.GOOGLE_CLOUD_LOCATION || "us-central1",
    temperature: 0.4,
    maxOutputTokens: 4096,
  });

  cachedAgent = createReactAgent({
    llm: model,
    tools: buildSearchTools(),
    prompt: SYSTEM_PROMPT,
    responseFormat: AiProposalObject,
  });
  return cachedAgent;
}

function buildUserMessage(req: AiRequest): string {
  if (req.mode === "augment" && req.existing) {
    const opts = req.existing.options.map((o, i) => `${i}: ${o}`).join("\n") || "(none)";
    const crit =
      req.existing.criteria.map((c, i) => `${i}: ${c}`).join("\n") || "(none)";
    return `The user is refining an existing decision matrix.\n\nExisting options (keep these first, in order):\n${opts}\n\nExisting criteria (keep these first, in order):\n${crit}\n\nUser request: ${req.prompt}`;
  }
  return `Build a decision matrix for this situation:\n\n${req.prompt}`;
}

/** Run the ReAct agent and return a validated, normalized proposal. */
export async function runAgent(req: AiRequest): Promise<AiProposal> {
  const agent = getAgent();

  let result: { structuredResponse?: unknown };
  try {
    result = (await agent.invoke(
      { messages: [new HumanMessage(buildUserMessage(req))] },
      { recursionLimit: 12 }
    )) as { structuredResponse?: unknown };
  } catch (e) {
    // Model/transport/quota failure — opaque "unavailable" to the client.
    throw new AiError("unavailable", e instanceof Error ? e.message : String(e));
  }

  // Constitution II: validate before trusting. structuredResponse is the schema
  // output; re-parse leniently to normalize and strip out-of-grid scores.
  const parsed = AiProposalSchema.safeParse(result.structuredResponse);
  if (!parsed.success) {
    throw new AiError("invalid_ai_output", parsed.error.message);
  }
  return parsed.data;
}
