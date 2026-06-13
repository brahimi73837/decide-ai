"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { useDecision } from "@/lib/state/useDecision";
import { rankOptions } from "@/lib/domain/scoring";

export function ResultsPanel() {
  const decision = useDecision((s) => s.decision);
  const ranking = useMemo(() => (decision ? rankOptions(decision) : []), [decision]);

  if (!decision) return null;

  const scored = ranking.some((r) => r.total > 0);
  const verdict = decision.verdict;
  const recommendedLabel = verdict?.recommendedOptionId
    ? decision.options.find((o) => o.id === verdict.recommendedOptionId)?.label
    : null;

  return (
    <aside className="rounded-sm border-2 border-ink/85 bg-surface p-5 shadow-[4px_4px_0_0_rgba(34,29,21,0.08)]">
      <div className="flex items-baseline justify-between border-b border-line pb-2">
        <h2 className="ledger-label text-ink">Ranking</h2>
        <span className="ledger-label">weighted sum</span>
      </div>

      {!scored ? (
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Scores and weights drive this. Fill the grid and the standings tally themselves.
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {ranking.map((r, i) => {
            const pct = Math.round(r.fraction * 100);
            const isTop = r.rank === 1 && r.total > 0;
            return (
              <li key={r.option.id} className={cn("animate-rise", `delay-${Math.min(i + 1, 4)}`)}>
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className={cn(
                        "tnum grid h-5 w-5 shrink-0 place-items-center rounded-sm text-[11px] font-semibold",
                        isTop ? "bg-win text-surface" : "bg-surface-2 text-muted"
                      )}
                    >
                      {r.rank}
                    </span>
                    <span className="truncate font-display text-[15px] font-semibold text-ink">
                      {r.option.label || "Untitled"}
                    </span>
                  </span>
                  <span className="shrink-0 tnum text-sm font-semibold text-ink">
                    {r.total}
                    <span className="ml-1 text-[11px] font-normal text-faint">{pct}%</span>
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-sm border border-line bg-surface-2">
                  <div
                    className={cn("h-full origin-left", isTop ? "bg-win" : "bg-accent/70")}
                    style={{
                      width: `${Math.max(pct, 2)}%`,
                      animation: "bar-grow 0.6s cubic-bezier(0.2,0.7,0.2,1) both",
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {verdict?.text && (
        <div className="stamp mt-5 rounded-sm bg-accent-soft/40 p-4">
          <div className="flex items-center gap-2">
            <span className="ledger-label text-accent">✦ AI verdict</span>
            <span className="h-px flex-1 bg-accent/30" />
          </div>
          {recommendedLabel && (
            <p className="mt-2 font-display text-base font-semibold text-ink">
              Recommended — {recommendedLabel}
            </p>
          )}
          <p className="mt-1 text-sm leading-relaxed text-ink/85">{verdict.text}</p>
        </div>
      )}
    </aside>
  );
}
