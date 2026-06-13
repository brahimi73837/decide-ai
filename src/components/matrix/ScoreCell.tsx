"use client";

import { cn } from "@/lib/cn";
import { Score, SCORE_MAX, SCORE_MIN } from "@/lib/domain/types";

interface Props {
  score: Score | undefined;
  onChange: (value: number | null) => void;
  ariaLabel: string;
}

/**
 * Single score input. AI-suggested values render in ink-blue (provenance);
 * user-set values in ink. Editing converts the cell to user-owned (enforced by
 * the store) — here we just reflect the current owner.
 */
export function ScoreCell({ score, onChange, ariaLabel }: Props) {
  const value = score?.value ?? "";
  const isAi = score?.owner === "ai" && score.value != null;

  return (
    <input
      type="number"
      inputMode="numeric"
      min={SCORE_MIN}
      max={SCORE_MAX}
      value={value}
      aria-label={ariaLabel}
      data-owner={score?.owner ?? "empty"}
      placeholder="·"
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === "") return onChange(null);
        const n = Number(raw);
        if (Number.isFinite(n)) onChange(n);
      }}
      className={cn(
        "no-spin tnum h-12 w-full bg-transparent text-center text-[15px] outline-none transition-colors",
        "focus:bg-accent/8",
        isAi ? "font-medium text-ai" : "text-ink",
        !score?.value && "text-faint placeholder:text-line-strong"
      )}
    />
  );
}
