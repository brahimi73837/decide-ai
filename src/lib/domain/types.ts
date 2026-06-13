// Core domain types for DecideAI. Framework-free so they can be unit-tested in
// isolation and reused on both client and server.

export const SCORE_MIN = 1;
export const SCORE_MAX = 10;
export const WEIGHT_MIN = 1;
export const WEIGHT_MAX = 5;

export const MAX_OPTIONS = 10;
export const MAX_CRITERIA = 12;

/** Who last set a value. User-owned values are sovereign and never auto-overwritten. */
export type Owner = "user" | "ai";

export interface Option {
  id: string;
  label: string;
}

export interface Criterion {
  id: string;
  label: string;
  weight: number; // integer WEIGHT_MIN..WEIGHT_MAX
}

export interface Score {
  value: number | null; // integer SCORE_MIN..SCORE_MAX, or null when unscored
  owner: Owner;
}

export interface Verdict {
  recommendedOptionId: string | null;
  text: string;
}

export type DecisionSource = "blank" | "preset" | "ai";

export interface Decision {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  options: Option[];
  criteria: Criterion[];
  /** Keyed by `${optionId}:${criterionId}`. Sparse — missing key means unscored. */
  scores: Record<string, Score>;
  verdict: Verdict | null;
  followUps: string[];
  source: DecisionSource;
}

export const scoreKey = (optionId: string, criterionId: string): string =>
  `${optionId}:${criterionId}`;

/** Lightweight metadata for listing saved decisions without loading everything. */
export interface DecisionSummary {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  optionCount: number;
  criterionCount: number;
  source: DecisionSource;
}
