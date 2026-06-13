import { describe, expect, it } from "vitest";
import { AiProposalSchema, AiRequestSchema } from "./schemas";

describe("AiProposalSchema — the validation gate (Constitution II)", () => {
  it("accepts a well-formed proposal", () => {
    const r = AiProposalSchema.safeParse({
      options: [{ label: "A" }],
      criteria: [{ label: "X", weight: 3 }],
      scores: [{ optionIndex: 0, criterionIndex: 0, value: 5 }],
      verdict: { recommendedOptionIndex: 0, text: "ok" },
      followUpQuestions: [],
      needsMoreContext: false,
    });
    expect(r.success).toBe(true);
  });

  it("drops scores pointing outside the proposed grid", () => {
    const r = AiProposalSchema.parse({
      options: [{ label: "A" }],
      criteria: [{ label: "X", weight: 3 }],
      scores: [
        { optionIndex: 0, criterionIndex: 0, value: 5 },
        { optionIndex: 9, criterionIndex: 0, value: 5 }, // out of range
      ],
    });
    expect(r.scores).toHaveLength(1);
  });

  it("tolerates missing fields via defaults rather than throwing", () => {
    const r = AiProposalSchema.parse({ needsMoreContext: true });
    expect(r.options).toEqual([]);
    expect(r.followUpQuestions).toEqual([]);
    expect(r.verdict).toBeNull();
  });

  it("rejects garbage that is not an object", () => {
    expect(AiProposalSchema.safeParse("not json").success).toBe(false);
    expect(AiProposalSchema.safeParse(null).success).toBe(false);
  });

  it("rejects out-of-bounds weights/scores at the item level", () => {
    const bad = AiProposalSchema.safeParse({
      options: [{ label: "A" }],
      criteria: [{ label: "X", weight: 99 }],
      scores: [],
    });
    // weight 99 invalid -> whole criteria array caught to [] by lenient schema
    expect(bad.success).toBe(true);
    if (bad.success) expect(bad.data.criteria).toEqual([]);
  });
});

describe("AiRequestSchema", () => {
  it("requires a non-empty prompt and caps length", () => {
    expect(AiRequestSchema.safeParse({ prompt: "" }).success).toBe(false);
    expect(AiRequestSchema.safeParse({ prompt: "x".repeat(5000) }).success).toBe(false);
    expect(AiRequestSchema.safeParse({ prompt: "hi" }).success).toBe(true);
  });
});
