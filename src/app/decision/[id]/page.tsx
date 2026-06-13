"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useDecision } from "@/lib/state/useDecision";
import { MatrixTable } from "@/components/matrix/MatrixTable";
import { ResultsPanel } from "@/components/matrix/ResultsPanel";
import { AIPanel } from "@/components/ai/AIPanel";
import { Input } from "@/components/ui/Field";

const SOURCE_LABEL: Record<string, string> = {
  blank: "Blank",
  preset: "Preset",
  ai: "AI-assisted",
};

export default function DecisionEditorPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const decision = useDecision((s) => s.decision);
  const loading = useDecision((s) => s.loading);
  const load = useDecision((s) => s.load);
  const setName = useDecision((s) => s.setName);

  useEffect(() => {
    if (id) void load(id);
  }, [id, load]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 text-center text-muted">Loading…</div>
    );
  }

  if (!decision) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 text-center">
        <p className="text-muted">This decision could not be found.</p>
        <Link href="/" className="mt-3 inline-block text-sm font-medium text-accent">
          ← Back to my decisions
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <Link href="/" className="ledger-label transition-colors hover:text-accent">
        ← My ledger
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3 border-b border-line pb-4">
        <Input
          value={decision.name}
          aria-label="Decision name"
          onChange={(e) => setName(e.target.value)}
          className="max-w-xl flex-1 border-transparent bg-transparent px-2 font-display text-3xl font-semibold tracking-tight hover:border-line focus:border-accent"
        />
        <span className="rounded-sm border border-line-strong bg-surface-2 px-2.5 py-1 ledger-label">
          {SOURCE_LABEL[decision.source] ?? decision.source}
        </span>
        <span className="tnum text-[11px] text-faint" suppressHydrationWarning>
          rev. {new Date(decision.updatedAt).toLocaleString()}
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          <MatrixTable />
        </div>
        <div className="space-y-6">
          <AIPanel />
          <ResultsPanel />
        </div>
      </div>
    </div>
  );
}
