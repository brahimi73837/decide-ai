import { Decision, DecisionSummary } from "../domain/types";

/**
 * Persistence boundary (Constitution principle IV). UI and domain code depend
 * only on this interface, so localStorage can be swapped for a database later
 * without touching anything above. All methods are async to keep the contract
 * identical for a future networked backend.
 */
export interface DecisionStore {
  list(): Promise<DecisionSummary[]>;
  get(id: string): Promise<Decision | null>;
  save(decision: Decision): Promise<void>;
  remove(id: string): Promise<void>;
  /** Deep-copies a decision into a new independent record; returns the copy. */
  duplicate(id: string): Promise<Decision | null>;
}

export function toSummary(d: Decision): DecisionSummary {
  return {
    id: d.id,
    name: d.name,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    optionCount: d.options.length,
    criterionCount: d.criteria.length,
    source: d.source,
  };
}
