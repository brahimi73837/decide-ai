import { AiProposal } from "../schemas";
import { makeCriterion, makeOption } from "./factory";
import { Decision, Score, scoreKey } from "./types";

// ---------------------------------------------------------------------------
// mergeProposal — Constitution principle I (User Edits Are Sovereign) and
// FR-008/FR-016. Applies a validated AI proposal onto a decision WITHOUT ever
// overwriting user-owned data. Pure: returns a new Decision, mutates nothing.
//
// Index alignment: the agent is instructed to echo any existing options/criteria
// first (in order) and append new ones. So proposal index i < existing length
// maps to the existing entity (whose user-set label/weight we keep); indices
// beyond that become new appended entities using the AI's label/weight.
// ---------------------------------------------------------------------------

export function mergeProposal(decision: Decision, proposal: AiProposal): Decision {
  const options = [...decision.options];
  const criteria = [...decision.criteria];

  // Resolve proposal option indices -> concrete option ids (reuse or append).
  const optionIds: string[] = proposal.options.map((p, i) => {
    if (i < decision.options.length) return decision.options[i].id; // keep user's
    const created = makeOption(p.label);
    options.push(created);
    return created.id;
  });

  // Same for criteria. Existing criteria keep their user-set label + weight.
  const criterionIds: string[] = proposal.criteria.map((p, i) => {
    if (i < decision.criteria.length) return decision.criteria[i].id; // keep user's
    const created = makeCriterion(p.label, p.weight);
    criteria.push(created);
    return created.id;
  });

  // Copy scores, then apply AI scores only to empty or AI-owned cells.
  const scores: Record<string, Score> = { ...decision.scores };
  for (const s of proposal.scores) {
    const optionId = optionIds[s.optionIndex];
    const criterionId = criterionIds[s.criterionIndex];
    if (!optionId || !criterionId) continue; // defensive; schema already filters
    const key = scoreKey(optionId, criterionId);
    const current = scores[key];
    if (current && current.owner === "user") continue; // sovereign — never touch
    scores[key] = { value: s.value, owner: "ai" };
  }

  // Verdict + follow-ups are advisory AI fields, not user data — replace freely.
  const recIdx = proposal.verdict?.recommendedOptionIndex;
  const verdict =
    proposal.verdict == null
      ? decision.verdict
      : {
          recommendedOptionId:
            recIdx != null && optionIds[recIdx] ? optionIds[recIdx] : null,
          text: proposal.verdict.text,
        };

  return {
    ...decision,
    options,
    criteria,
    scores,
    verdict,
    followUps: proposal.followUpQuestions,
    updatedAt: Date.now(),
    source: decision.source === "blank" ? "ai" : decision.source,
  };
}
