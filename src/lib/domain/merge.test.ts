import { describe, expect, it } from "vitest";
import { makeDecision } from "./factory";
import { mergeProposal } from "./merge";
import { Decision, scoreKey } from "./types";
import { AiProposal } from "../schemas";

function proposal(p: Partial<AiProposal> = {}): AiProposal {
  return {
    options: [],
    criteria: [],
    scores: [],
    verdict: null,
    followUpQuestions: [],
    needsMoreContext: false,
    ...p,
  };
}

describe("mergeProposal — sovereignty (Constitution I / FR-008)", () => {
  it("fills an empty decision from a generate proposal", () => {
    const d = makeDecision();
    const out = mergeProposal(
      d,
      proposal({
        options: [{ label: "Berlin" }, { label: "Lisbon" }],
        criteria: [{ label: "Salary", weight: 5 }],
        scores: [
          { optionIndex: 0, criterionIndex: 0, value: 9 },
          { optionIndex: 1, criterionIndex: 0, value: 6 },
        ],
        verdict: { recommendedOptionIndex: 0, text: "Berlin wins on pay." },
      })
    );
    expect(out.options.map((o) => o.label)).toEqual(["Berlin", "Lisbon"]);
    const berlin = out.options[0];
    expect(out.scores[scoreKey(berlin.id, out.criteria[0].id)]).toEqual({
      value: 9,
      owner: "ai",
    });
    expect(out.verdict?.recommendedOptionId).toBe(berlin.id);
    expect(out.source).toBe("ai");
  });

  it("NEVER overwrites a user-owned cell", () => {
    const d: Decision = makeDecision({
      options: [{ id: "o1", label: "A" }],
      criteria: [{ id: "c1", label: "X", weight: 3 }],
      scores: { [scoreKey("o1", "c1")]: { value: 2, owner: "user" } },
    });
    const out = mergeProposal(
      d,
      proposal({
        options: [{ label: "A" }],
        criteria: [{ label: "X", weight: 3 }],
        scores: [{ optionIndex: 0, criterionIndex: 0, value: 10 }],
      })
    );
    // User value preserved, owner stays user.
    expect(out.scores[scoreKey("o1", "c1")]).toEqual({ value: 2, owner: "user" });
  });

  it("overwrites an AI-owned cell and fills empty cells", () => {
    const d: Decision = makeDecision({
      options: [{ id: "o1", label: "A" }],
      criteria: [
        { id: "c1", label: "X", weight: 3 },
        { id: "c2", label: "Y", weight: 3 },
      ],
      scores: { [scoreKey("o1", "c1")]: { value: 4, owner: "ai" } },
    });
    const out = mergeProposal(
      d,
      proposal({
        options: [{ label: "A" }],
        criteria: [{ label: "X", weight: 3 }, { label: "Y", weight: 3 }],
        scores: [
          { optionIndex: 0, criterionIndex: 0, value: 7 },
          { optionIndex: 0, criterionIndex: 1, value: 8 },
        ],
      })
    );
    expect(out.scores[scoreKey("o1", "c1")]).toEqual({ value: 7, owner: "ai" });
    expect(out.scores[scoreKey("o1", "c2")]).toEqual({ value: 8, owner: "ai" });
  });

  it("keeps existing user options/criteria first and appends new ones (augment)", () => {
    const d: Decision = makeDecision({
      options: [{ id: "o1", label: "My Option" }],
      criteria: [{ id: "c1", label: "My Criterion", weight: 4 }],
    });
    const out = mergeProposal(
      d,
      proposal({
        options: [{ label: "My Option" }, { label: "AI Added" }],
        criteria: [
          { label: "My Criterion", weight: 1 }, // AI tries to change weight…
          { label: "AI Criterion", weight: 2 },
        ],
      })
    );
    // Existing kept by id + original weight; new appended.
    expect(out.options[0].id).toBe("o1");
    expect(out.options[1].label).toBe("AI Added");
    expect(out.criteria[0].id).toBe("c1");
    expect(out.criteria[0].weight).toBe(4); // user's weight untouched
    expect(out.criteria[1].label).toBe("AI Criterion");
  });
});
