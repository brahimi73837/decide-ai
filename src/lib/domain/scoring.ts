import { Decision, Option, SCORE_MAX, scoreKey } from "./types";

export interface RankedOption {
  option: Option;
  /** Weighted sum: Σ (score.value ?? 0) * criterion.weight */
  total: number;
  /** Best possible total given current weights (Σ SCORE_MAX * weight). */
  maxPossible: number;
  /** total / maxPossible in [0,1]; 0 when maxPossible is 0. */
  fraction: number;
  /** 1-based rank; ties share input order (stable). */
  rank: number;
}

/** Weighted total for a single option. Unscored cells count as 0. */
export function optionTotal(decision: Decision, optionId: string): number {
  let total = 0;
  for (const c of decision.criteria) {
    const s = decision.scores[scoreKey(optionId, c.id)];
    if (s && s.value != null) total += s.value * c.weight;
  }
  return total;
}

/** Best achievable total under current weights — used for normalized % display. */
export function maxPossibleTotal(decision: Decision): number {
  return decision.criteria.reduce((sum, c) => sum + SCORE_MAX * c.weight, 0);
}

/**
 * Rank options by weighted total, descending. Stable for ties (keeps input
 * order). Pure — never mutates the decision. Safe on empty matrices (no NaN).
 */
export function rankOptions(decision: Decision): RankedOption[] {
  const maxPossible = maxPossibleTotal(decision);
  const rows = decision.options.map((option, index) => {
    const total = optionTotal(decision, option.id);
    return {
      option,
      total,
      maxPossible,
      fraction: maxPossible > 0 ? total / maxPossible : 0,
      index,
    };
  });

  rows.sort((a, b) => (b.total !== a.total ? b.total - a.total : a.index - b.index));

  return rows.map((r, i) => ({
    option: r.option,
    total: r.total,
    maxPossible: r.maxPossible,
    fraction: r.fraction,
    rank: i + 1,
  }));
}

/** The winning option id, or null when there's nothing to compare. */
export function winningOptionId(decision: Decision): string | null {
  if (decision.options.length === 0 || decision.criteria.length === 0) return null;
  const ranked = rankOptions(decision);
  const top = ranked[0];
  // No meaningful winner if every total is 0 (nothing scored / all weights 0).
  if (!top || top.total === 0) return null;
  return top.option.id;
}
