import { NextResponse } from "next/server";
import { runAgent } from "@/lib/server/agent";
import { AiError, safeError } from "@/lib/server/errors";
import { checkRateLimit, clientIp } from "@/lib/server/rateLimit";
import { AiProposal, AiRequestSchema, AiResponse } from "@/lib/schemas";

// Vertex ADC + the LangChain SDK need the Node runtime (not Edge).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE = Number(process.env.AI_RATE_LIMIT_PER_MIN || 6);
const MAX_PROMPT = Number(process.env.AI_MAX_PROMPT_CHARS || 1500);

/** Deterministic canned proposal for E2E tests — bypasses the LLM. */
function stubProposal(): AiProposal {
  return {
    options: [{ label: "Berlin offer" }, { label: "Lisbon offer" }],
    criteria: [
      { label: "Salary", weight: 5 },
      { label: "Closeness to family", weight: 4 },
    ],
    scores: [
      { optionIndex: 0, criterionIndex: 0, value: 9 },
      { optionIndex: 0, criterionIndex: 1, value: 3 },
      { optionIndex: 1, criterionIndex: 0, value: 6 },
      { optionIndex: 1, criterionIndex: 1, value: 9 },
    ],
    verdict: {
      recommendedOptionIndex: 1,
      text: "Lisbon comes out ahead — closeness to family outweighs Berlin's salary edge once weights are applied.",
    },
    followUpQuestions: [],
    needsMoreContext: false,
  };
}

export async function POST(request: Request): Promise<NextResponse<AiResponse>> {
  try {
    // 1. Rate limit per IP (in-memory, abuse-resistant).
    const ip = clientIp(request.headers);
    const rl = checkRateLimit(ip, RATE);
    if (!rl.allowed) {
      const env = safeError(new AiError("rate_limited"));
      return NextResponse.json(env.body, {
        status: env.status,
        headers: { "Retry-After": String(rl.retryAfterSec) },
      });
    }

    // 2. Validate input strictly.
    let json: unknown;
    try {
      json = await request.json();
    } catch {
      throw new AiError("bad_input", "invalid JSON body");
    }
    const parsed = AiRequestSchema.safeParse(json);
    if (!parsed.success) throw new AiError("bad_input", parsed.error.message);
    if (parsed.data.prompt.length > MAX_PROMPT) {
      throw new AiError("bad_input", "prompt too long");
    }

    // 3. Test stub path (deterministic E2E; never enabled in production).
    if (process.env.DECIDEAI_AI_STUB === "1") {
      const wantsBad =
        process.env.DECIDEAI_AI_STUB_BAD === "1" ||
        request.headers.get("x-decideai-stub-bad") === "1";
      if (wantsBad) {
        // Simulate malformed model output reaching validation.
        throw new AiError("invalid_ai_output", "stubbed bad output");
      }
      return NextResponse.json({ ok: true, proposal: stubProposal() });
    }

    // 4. Run the agent; output is already schema-validated inside runAgent.
    const proposal = await runAgent(parsed.data);
    return NextResponse.json({ ok: true, proposal });
  } catch (err) {
    const env = safeError(err);
    return NextResponse.json(env.body, { status: env.status });
  }
}
