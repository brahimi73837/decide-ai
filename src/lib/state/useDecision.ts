"use client";

import { create } from "zustand";
import { AiProposal } from "../schemas";
import { makeCriterion, makeOption } from "../domain/factory";
import { mergeProposal } from "../domain/merge";
import {
  Decision,
  MAX_CRITERIA,
  MAX_OPTIONS,
  Score,
  scoreKey,
} from "../domain/types";
import { clampWeight } from "../domain/factory";
import { decisionStore } from "../store/localStorageStore";
import { SCORE_MAX, SCORE_MIN } from "../domain/types";

interface DecisionState {
  decision: Decision | null;
  loading: boolean;
  /** Last AI-related error message (generic, user-facing) or null. */
  aiError: string | null;
  aiBusy: boolean;

  load(id: string): Promise<void>;
  setCurrent(d: Decision): void;
  clear(): void;

  setName(name: string): void;
  addOption(label?: string): void;
  removeOption(optionId: string): void;
  renameOption(optionId: string, label: string): void;

  addCriterion(label?: string, weight?: number): void;
  removeCriterion(criterionId: string): void;
  renameCriterion(criterionId: string, label: string): void;
  setWeight(criterionId: string, weight: number): void;

  /** User-driven score edit — always owner "user" (sovereign). */
  setScore(optionId: string, criterionId: string, value: number | null): void;

  applyProposal(proposal: AiProposal): void;
  setAiBusy(busy: boolean): void;
  setAiError(msg: string | null): void;
}

/** Apply a mutation to the current decision, bump updatedAt, persist. */
function commit(
  set: (fn: (s: DecisionState) => Partial<DecisionState>) => void,
  get: () => DecisionState,
  mutate: (d: Decision) => Decision
) {
  const cur = get().decision;
  if (!cur) return;
  const next = { ...mutate(cur), updatedAt: Date.now() };
  set(() => ({ decision: next }));
  void decisionStore.save(next);
}

export const useDecision = create<DecisionState>((set, get) => ({
  decision: null,
  loading: false,
  aiError: null,
  aiBusy: false,

  async load(id) {
    set(() => ({ loading: true }));
    const d = await decisionStore.get(id);
    set(() => ({ decision: d, loading: false, aiError: null }));
  },

  setCurrent(d) {
    set(() => ({ decision: d, aiError: null }));
    void decisionStore.save(d);
  },

  clear() {
    set(() => ({ decision: null, aiError: null }));
  },

  setName(name) {
    commit(set, get, (d) => ({ ...d, name: name.slice(0, 120) }));
  },

  addOption(label = "") {
    commit(set, get, (d) =>
      d.options.length >= MAX_OPTIONS
        ? d
        : { ...d, options: [...d.options, makeOption(label)] }
    );
  },

  removeOption(optionId) {
    commit(set, get, (d) => {
      const scores = { ...d.scores };
      for (const c of d.criteria) delete scores[scoreKey(optionId, c.id)];
      return { ...d, options: d.options.filter((o) => o.id !== optionId), scores };
    });
  },

  renameOption(optionId, label) {
    commit(set, get, (d) => ({
      ...d,
      options: d.options.map((o) =>
        o.id === optionId ? { ...o, label: label.slice(0, 60) } : o
      ),
    }));
  },

  addCriterion(label = "", weight = 3) {
    commit(set, get, (d) =>
      d.criteria.length >= MAX_CRITERIA
        ? d
        : { ...d, criteria: [...d.criteria, makeCriterion(label, weight)] }
    );
  },

  removeCriterion(criterionId) {
    commit(set, get, (d) => {
      const scores = { ...d.scores };
      for (const o of d.options) delete scores[scoreKey(o.id, criterionId)];
      return {
        ...d,
        criteria: d.criteria.filter((c) => c.id !== criterionId),
        scores,
      };
    });
  },

  renameCriterion(criterionId, label) {
    commit(set, get, (d) => ({
      ...d,
      criteria: d.criteria.map((c) =>
        c.id === criterionId ? { ...c, label: label.slice(0, 40) } : c
      ),
    }));
  },

  setWeight(criterionId, weight) {
    commit(set, get, (d) => ({
      ...d,
      criteria: d.criteria.map((c) =>
        c.id === criterionId ? { ...c, weight: clampWeight(weight) } : c
      ),
    }));
  },

  setScore(optionId, criterionId, value) {
    commit(set, get, (d) => {
      const scores = { ...d.scores };
      const key = scoreKey(optionId, criterionId);
      if (value == null) {
        delete scores[key];
      } else {
        const v = Math.min(SCORE_MAX, Math.max(SCORE_MIN, Math.round(value)));
        const s: Score = { value: v, owner: "user" };
        scores[key] = s;
      }
      return { ...d, scores };
    });
  },

  applyProposal(proposal) {
    commit(set, get, (d) => mergeProposal(d, proposal));
  },

  setAiBusy(busy) {
    set(() => ({ aiBusy: busy }));
  },

  setAiError(msg) {
    set(() => ({ aiError: msg }));
  },
}));
