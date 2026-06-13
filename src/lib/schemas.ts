import { z } from "zod";
import {
  MAX_CRITERIA,
  MAX_OPTIONS,
  SCORE_MAX,
  SCORE_MIN,
  WEIGHT_MAX,
  WEIGHT_MIN,
} from "./domain/types";

// ---------------------------------------------------------------------------
// The single contract between the AI agent and the UI. Constitution principle
// II: nothing the model produces reaches the matrix until it passes these
// schemas. Index-based references keep the model's job simple; merge.ts maps
// indices back onto real ids.
// ---------------------------------------------------------------------------

// Strict per-item schemas — used to validate/normalize whatever the model emits.
export const AiOptionSchema = z.object({
  label: z.string().trim().min(1).max(60),
});

export const AiCriterionSchema = z.object({
  label: z.string().trim().min(1).max(40),
  weight: z.number().int().min(WEIGHT_MIN).max(WEIGHT_MAX),
});

export const AiScoreSchema = z.object({
  optionIndex: z.number().int().min(0).max(MAX_OPTIONS - 1),
  criterionIndex: z.number().int().min(0).max(MAX_CRITERIA - 1),
  value: z.number().int().min(SCORE_MIN).max(SCORE_MAX),
});

export interface AiProposal {
  options: z.infer<typeof AiOptionSchema>[];
  criteria: z.infer<typeof AiCriterionSchema>[];
  scores: z.infer<typeof AiScoreSchema>[];
  verdict: { recommendedOptionIndex: number | null; text: string } | null;
  followUpQuestions: string[];
  needsMoreContext: boolean;
}

// ---------------------------------------------------------------------------
// Model-facing schema (the agent's structured response format). Gemini's
// controlled-generation responseSchema supports only a subset of JSON Schema —
// no `minimum`/`maximum`, no nullable-as-anyOf. So this schema uses bare types
// + descriptions ONLY; all ranges are enforced afterward by AiProposalSchema.
// Undecided verdict is encoded as recommendedOptionIndex = -1 (not null).
// ---------------------------------------------------------------------------
export const AiProposalObject = z.object({
  options: z
    .array(z.object({ label: z.string().describe("Short name of the choice") }))
    .describe(`The choices being compared (max ${MAX_OPTIONS}).`),
  criteria: z
    .array(
      z.object({
        label: z.string().describe("Short name of the factor"),
        weight: z
          .number()
          .describe(`Importance ${WEIGHT_MIN}-${WEIGHT_MAX} (higher = more important)`),
      })
    )
    .describe(`The factors that matter (max ${MAX_CRITERIA}).`),
  scores: z
    .array(
      z.object({
        optionIndex: z.number().describe("Index into options[]"),
        criterionIndex: z.number().describe("Index into criteria[]"),
        value: z
          .number()
          .describe(`How well the option meets the criterion, ${SCORE_MIN}-${SCORE_MAX}`),
      })
    )
    .describe("One entry per (option, criterion) you can score."),
  verdict: z
    .object({
      recommendedOptionIndex: z
        .number()
        .describe("Index of the recommended option, or -1 if undecided"),
      text: z.string().describe("Plain-English recommendation"),
    })
    .describe("Your recommendation grounded in the weighted scores."),
  followUpQuestions: z
    .array(z.string())
    .describe("2-4 questions to ask when context is insufficient; else empty."),
  needsMoreContext: z
    .boolean()
    .describe("True when you cannot responsibly fill the matrix yet."),
});

/** Loose input shape the model might produce (before normalization). */
const looseAny = z.array(z.any()).catch([]).default([]);

/**
 * Lenient normalizer applied to the model's structured output (and re-applied on
 * the client). Per-item filtering means a single bad entry is dropped, not the
 * whole array. Rejects non-objects outright. -1 recommendation becomes null.
 */
export const AiProposalSchema = z
  .object({
    options: looseAny,
    criteria: looseAny,
    scores: looseAny,
    verdict: z.any().optional(),
    followUpQuestions: looseAny,
    needsMoreContext: z.any().optional(),
  })
  .transform((p): AiProposal => {
    const options = p.options
      .map((o) => AiOptionSchema.safeParse(o))
      .flatMap((r) => (r.success ? [r.data] : []))
      .slice(0, MAX_OPTIONS);
    const criteria = p.criteria
      .map((c) => AiCriterionSchema.safeParse(c))
      .flatMap((r) => (r.success ? [r.data] : []))
      .slice(0, MAX_CRITERIA);
    const scores = p.scores
      .map((s) => AiScoreSchema.safeParse(s))
      .flatMap((r) => (r.success ? [r.data] : []))
      .filter((s) => s.optionIndex < options.length && s.criterionIndex < criteria.length);

    let verdict: AiProposal["verdict"] = null;
    if (p.verdict && typeof p.verdict === "object") {
      const text = typeof p.verdict.text === "string" ? p.verdict.text.slice(0, 1200) : "";
      const rawIdx = Number(p.verdict.recommendedOptionIndex);
      const idx =
        Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < options.length ? rawIdx : null;
      if (text || idx != null) verdict = { recommendedOptionIndex: idx, text };
    }

    const followUpQuestions = p.followUpQuestions
      .filter((q): q is string => typeof q === "string" && q.trim().length > 0)
      .map((q) => q.trim().slice(0, 200))
      .slice(0, 6);

    return {
      options,
      criteria,
      scores,
      verdict,
      followUpQuestions,
      needsMoreContext: p.needsMoreContext === true,
    };
  });

/** Generic envelope returned by /api/ai. Errors are intentionally opaque. */
export type AiResponse =
  | { ok: true; proposal: AiProposal }
  | { ok: false; error: string };

/** Client request body for /api/ai. */
export const AiRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
  existing: z
    .object({
      options: z.array(z.string().max(60)).max(MAX_OPTIONS),
      criteria: z.array(z.string().max(40)).max(MAX_CRITERIA),
    })
    .optional(),
  mode: z.enum(["generate", "augment"]).default("generate"),
});

export type AiRequest = z.infer<typeof AiRequestSchema>;
