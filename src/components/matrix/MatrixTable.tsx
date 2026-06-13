"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { ScoreCell } from "./ScoreCell";
import { useDecision } from "@/lib/state/useDecision";
import { rankOptions } from "@/lib/domain/scoring";
import {
  MAX_CRITERIA,
  MAX_OPTIONS,
  WEIGHT_MAX,
  WEIGHT_MIN,
  scoreKey,
} from "@/lib/domain/types";

export function MatrixTable() {
  const decision = useDecision((s) => s.decision);
  const addOption = useDecision((s) => s.addOption);
  const removeOption = useDecision((s) => s.removeOption);
  const renameOption = useDecision((s) => s.renameOption);
  const addCriterion = useDecision((s) => s.addCriterion);
  const removeCriterion = useDecision((s) => s.removeCriterion);
  const renameCriterion = useDecision((s) => s.renameCriterion);
  const setWeight = useDecision((s) => s.setWeight);
  const setScore = useDecision((s) => s.setScore);

  const ranking = useMemo(() => (decision ? rankOptions(decision) : []), [decision]);
  const rankById = useMemo(() => {
    const m = new Map<string, number>();
    ranking.forEach((r) => m.set(r.option.id, r.rank));
    return m;
  }, [ranking]);
  const totalById = useMemo(() => {
    const m = new Map<string, number>();
    ranking.forEach((r) => m.set(r.option.id, r.total));
    return m;
  }, [ranking]);

  if (!decision) return null;
  const { options, criteria } = decision;
  const hasWinner = ranking.length > 0 && ranking[0].total > 0;

  return (
    <div className="overflow-x-auto rounded-sm border-2 border-ink/85 bg-surface shadow-[4px_4px_0_0_rgba(34,29,21,0.08)]">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 min-w-52 border-b-2 border-ink/85 bg-surface px-4 py-3 text-left align-bottom">
              <span className="ledger-label">Criterion / Option</span>
            </th>
            {options.map((o) => (
              <th
                key={o.id}
                className="min-w-36 border-b-2 border-l border-ink/85 px-2 py-2 align-bottom"
              >
                <div className="flex items-center gap-1">
                  <input
                    value={o.label}
                    placeholder="Option"
                    aria-label="Option name"
                    onChange={(e) => renameOption(o.id, e.target.value)}
                    className="w-full rounded-sm bg-transparent px-2 py-1 text-center font-display text-base font-semibold text-ink outline-none transition-colors hover:bg-surface-2 focus:bg-surface-2"
                  />
                  <button
                    aria-label={`Remove ${o.label || "option"}`}
                    onClick={() => removeOption(o.id)}
                    className="shrink-0 rounded-sm p-1 text-faint transition-colors hover:bg-accent-soft hover:text-accent"
                  >
                    ✕
                  </button>
                </div>
              </th>
            ))}
            <th className="border-b-2 border-l border-ink/85 px-3 py-2 align-bottom">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => addOption()}
                disabled={options.length >= MAX_OPTIONS}
                title={options.length >= MAX_OPTIONS ? "Max options reached" : "Add option"}
              >
                + Option
              </Button>
            </th>
          </tr>
        </thead>

        <tbody>
          {criteria.map((c) => (
            <tr key={c.id} className="group">
              <td className="sticky left-0 z-10 border-b border-line bg-surface px-4 py-2">
                <div className="flex items-center gap-2">
                  <input
                    value={c.label}
                    placeholder="Criterion"
                    aria-label="Criterion name"
                    onChange={(e) => renameCriterion(c.id, e.target.value)}
                    className="w-full rounded-sm bg-transparent px-2 py-1 text-sm font-medium text-ink outline-none transition-colors hover:bg-surface-2 focus:bg-surface-2"
                  />
                  <label className="flex shrink-0 items-center gap-1 ledger-label">
                    <span>wt</span>
                    <select
                      value={c.weight}
                      aria-label={`Weight for ${c.label || "criterion"}`}
                      onChange={(e) => setWeight(c.id, Number(e.target.value))}
                      className="tnum rounded-sm border border-line-strong bg-surface px-1.5 py-1 text-xs font-semibold text-accent outline-none focus:border-accent"
                    >
                      {Array.from(
                        { length: WEIGHT_MAX - WEIGHT_MIN + 1 },
                        (_, i) => i + WEIGHT_MIN
                      ).map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    aria-label={`Remove ${c.label || "criterion"}`}
                    onClick={() => removeCriterion(c.id)}
                    className="shrink-0 rounded-sm p-1 text-faint opacity-0 transition-opacity hover:bg-accent-soft hover:text-accent group-hover:opacity-100"
                  >
                    ✕
                  </button>
                </div>
              </td>
              {options.map((o) => (
                <td key={o.id} className="border-b border-l border-line p-0">
                  <ScoreCell
                    score={decision.scores[scoreKey(o.id, c.id)]}
                    ariaLabel={`Score for ${o.label || "option"} on ${c.label || "criterion"}`}
                    onChange={(v) => setScore(o.id, c.id, v)}
                  />
                </td>
              ))}
              <td className="border-b border-l border-line" />
            </tr>
          ))}

          {/* Add criterion row */}
          <tr>
            <td className="sticky left-0 z-10 bg-surface px-4 py-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => addCriterion()}
                disabled={criteria.length >= MAX_CRITERIA}
                title={
                  criteria.length >= MAX_CRITERIA ? "Max criteria reached" : "Add criterion"
                }
              >
                + Criterion
              </Button>
            </td>
            <td colSpan={options.length + 1} />
          </tr>

          {/* Totals row */}
          <tr className="bg-surface-2">
            <td className="sticky left-0 z-10 border-t-2 border-ink/85 bg-surface-2 px-4 py-3">
              <span className="ledger-label">Weighted total</span>
            </td>
            {options.map((o) => {
              const total = totalById.get(o.id) ?? 0;
              const rank = rankById.get(o.id);
              const isWinner = hasWinner && rank === 1;
              return (
                <td
                  key={o.id}
                  className={cn(
                    "border-l border-t-2 border-ink/85 px-2 py-3 text-center",
                    isWinner && "bg-win-soft"
                  )}
                >
                  <div
                    className={cn(
                      "tnum text-xl font-semibold",
                      isWinner ? "text-win" : "text-ink"
                    )}
                  >
                    {total}
                  </div>
                  {rank != null && (
                    <div
                      className={cn(
                        "mt-0.5 ledger-label",
                        isWinner ? "text-win" : "text-faint"
                      )}
                    >
                      {isWinner ? "★ Leading" : `#${rank}`}
                    </div>
                  )}
                </td>
              );
            })}
            <td className="border-l border-t-2 border-ink/85" />
          </tr>
        </tbody>
      </table>

      {(options.length === 0 || criteria.length === 0) && (
        <div className="px-4 py-6 text-center text-sm text-muted">
          Add at least one option and one criterion to start scoring.
        </div>
      )}
    </div>
  );
}
