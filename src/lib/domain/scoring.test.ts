import { describe, expect, it } from "vitest";
import { makeDecision } from "./factory";
import { rankOptions, optionTotal, winningOptionId } from "./scoring";
import { Decision, scoreKey } from "./types";

function build(): Decision {
  const d = makeDecision({
    options: [
      { id: "o1", label: "A" },
      { id: "o2", label: "B" },
    ],
    criteria: [
      { id: "c1", label: "Salary", weight: 5 },
      { id: "c2", label: "Commute", weight: 2 },
    ],
  });
  d.scores = {
    [scoreKey("o1", "c1")]: { value: 8, owner: "user" }, // 8*5=40
    [scoreKey("o1", "c2")]: { value: 3, owner: "user" }, // 3*2=6  -> 46
    [scoreKey("o2", "c1")]: { value: 6, owner: "user" }, // 6*5=30
    [scoreKey("o2", "c2")]: { value: 9, owner: "user" }, // 9*2=18 -> 48
  };
  return d;
}

describe("scoring", () => {
  it("computes weighted totals", () => {
    const d = build();
    expect(optionTotal(d, "o1")).toBe(46);
    expect(optionTotal(d, "o2")).toBe(48);
  });

  it("ranks by total descending, B wins", () => {
    const ranked = rankOptions(build());
    expect(ranked[0].option.id).toBe("o2");
    expect(ranked[0].rank).toBe(1);
    expect(ranked[1].option.id).toBe("o1");
    expect(winningOptionId(build())).toBe("o2");
  });

  it("treats unscored cells as zero", () => {
    const d = build();
    delete d.scores[scoreKey("o2", "c2")]; // B loses its 18
    expect(optionTotal(d, "o2")).toBe(30);
    expect(winningOptionId(d)).toBe("o1");
  });

  it("keeps input order for ties (stable)", () => {
    const d = build();
    d.scores[scoreKey("o2", "c1")] = { value: 8, owner: "user" };
    d.scores[scoreKey("o2", "c2")] = { value: 3, owner: "user" }; // both 46 now
    const ranked = rankOptions(d);
    expect(ranked[0].option.id).toBe("o1");
    expect(ranked[1].option.id).toBe("o2");
  });

  it("never produces NaN on an empty matrix", () => {
    const empty = makeDecision();
    expect(rankOptions(empty)).toEqual([]);
    expect(winningOptionId(empty)).toBeNull();
  });

  it("has no winner when nothing is scored", () => {
    const d = makeDecision({
      options: [{ id: "o1", label: "A" }],
      criteria: [{ id: "c1", label: "X", weight: 3 }],
    });
    expect(winningOptionId(d)).toBeNull();
    expect(rankOptions(d)[0].fraction).toBe(0);
  });
});
