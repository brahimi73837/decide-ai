import {
  Criterion,
  Decision,
  DecisionSource,
  Option,
  WEIGHT_MAX,
  WEIGHT_MIN,
} from "./types";

/** crypto.randomUUID exists in modern browsers and Node 19+. */
export const uid = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const clampWeight = (w: number): number =>
  Math.min(WEIGHT_MAX, Math.max(WEIGHT_MIN, Math.round(w)));

export function makeOption(label = ""): Option {
  return { id: uid(), label };
}

export function makeCriterion(label = "", weight = 3): Criterion {
  return { id: uid(), label, weight: clampWeight(weight) };
}

export function makeDecision(
  partial: Partial<Decision> = {},
  source: DecisionSource = "blank"
): Decision {
  const now = Date.now();
  return {
    id: uid(),
    name: "Untitled decision",
    createdAt: now,
    updatedAt: now,
    options: [],
    criteria: [],
    scores: {},
    verdict: null,
    followUps: [],
    source,
    ...partial,
  };
}
