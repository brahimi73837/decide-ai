"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { useDecision } from "@/lib/state/useDecision";
import { AiProposalSchema, AiResponse } from "@/lib/schemas";

const EXAMPLES = [
  "Two job offers: one in Berlin paying more but far from family, one in Lisbon paying less but closer.",
  "Used EV vs hybrid — I drive ~30km/day and care about running cost and reliability.",
  "Pick a 12-week training plan for a half marathon; I can train 4 days a week.",
];

export function AIPanel() {
  const decision = useDecision((s) => s.decision);
  const applyProposal = useDecision((s) => s.applyProposal);
  const aiBusy = useDecision((s) => s.aiBusy);
  const aiError = useDecision((s) => s.aiError);
  const setAiBusy = useDecision((s) => s.setAiBusy);
  const setAiError = useDecision((s) => s.setAiError);

  const [prompt, setPrompt] = useState("");
  const [followUps, setFollowUps] = useState<string[]>([]);

  const hasMatrix =
    !!decision && (decision.options.length > 0 || decision.criteria.length > 0);

  async function run() {
    if (!decision || !prompt.trim() || aiBusy) return;
    setAiBusy(true);
    setAiError(null);
    setFollowUps([]);

    const body = {
      prompt: prompt.trim(),
      mode: hasMatrix ? ("augment" as const) : ("generate" as const),
      existing: hasMatrix
        ? {
            options: decision.options.map((o) => o.label),
            criteria: decision.criteria.map((c) => c.label),
          }
        : undefined,
    };

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => null)) as AiResponse | null;

      if (!res.ok || !data || data.ok !== true) {
        setAiError(
          (data && "error" in data && data.error) ||
            "The assistant is unavailable right now. Please try again."
        );
        return;
      }

      // Defense in depth: re-validate on the client before touching the matrix.
      const parsed = AiProposalSchema.safeParse(data.proposal);
      if (!parsed.success) {
        setAiError("Couldn't read the assistant's reply. Your matrix is unchanged.");
        return;
      }

      if (parsed.data.needsMoreContext && parsed.data.options.length === 0) {
        setFollowUps(
          parsed.data.followUpQuestions.length
            ? parsed.data.followUpQuestions
            : ["Could you share the specific options and what matters most to you?"]
        );
        return;
      }

      applyProposal(parsed.data);
      if (parsed.data.followUpQuestions.length) {
        setFollowUps(parsed.data.followUpQuestions);
      }
      setPrompt("");
    } catch {
      setAiError("Network hiccup. Your matrix is safe — please try again.");
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <section className="rounded-sm border-2 border-accent bg-surface p-5 shadow-[4px_4px_0_0_var(--color-accent-soft)]">
      <div className="flex items-baseline justify-between border-b border-accent/30 pb-2">
        <h2 className="font-display text-lg font-semibold text-ink">
          {hasMatrix ? "Refine with the assistant" : "Dictate your dilemma"}
        </h2>
        <span className="ledger-label text-accent">✦ AI</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {hasMatrix
          ? "Ask it to add criteria, fill scores, or weigh in. Your own edits are never overwritten."
          : "Tell your story in plain English — the assistant drafts an editable matrix and a reasoned verdict."}
      </p>

      <Textarea
        rows={3}
        value={prompt}
        disabled={aiBusy}
        placeholder="e.g. I have two job offers and can't decide…"
        className="mt-3"
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run();
        }}
      />

      {!hasMatrix && !prompt && (
        <div className="mt-2.5 flex flex-col gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => setPrompt(ex)}
              className="flex items-start gap-2 rounded-sm border border-line px-2.5 py-1.5 text-left text-xs leading-snug text-muted transition-colors hover:border-accent hover:text-ink"
            >
              <span className="text-accent">↳</span>
              <span>{ex}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="ledger-label">⌘/Ctrl + Enter</span>
        <Button onClick={run} disabled={aiBusy || !prompt.trim()}>
          {aiBusy ? "Composing…" : hasMatrix ? "Refine matrix" : "Generate matrix"}
        </Button>
      </div>

      {aiBusy && (
        <div className="shimmer mt-3 h-1 w-full rounded-sm bg-surface-2" aria-hidden />
      )}

      {aiError && (
        <div
          role="alert"
          className="mt-3 rounded-sm border border-accent bg-accent-soft/50 px-3 py-2 text-sm text-accent-strong"
        >
          {aiError}
        </div>
      )}

      {followUps.length > 0 && (
        <div className="mt-3 rounded-sm border border-ai/40 bg-ai-soft/40 p-3">
          <p className="ledger-label text-ai">A few questions first</p>
          <ul className="mt-2 space-y-1.5">
            {followUps.map((q, i) => (
              <li key={i} className="flex gap-2 text-sm leading-snug text-ink/85">
                <span className="tnum text-ai">{i + 1}.</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Add those details above and generate again.</p>
        </div>
      )}
    </section>
  );
}
