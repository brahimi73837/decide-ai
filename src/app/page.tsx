"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { makeDecision } from "@/lib/domain/factory";
import { PRESETS } from "@/lib/domain/presets";
import { decisionStore } from "@/lib/store/localStorageStore";
import { DecisionSummary } from "@/lib/domain/types";

export default function HomePage() {
  const router = useRouter();
  const [saved, setSaved] = useState<DecisionSummary[] | null>(null);

  const refresh = useCallback(async () => {
    setSaved(await decisionStore.list());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function open(id: string) {
    router.push(`/decision/${id}`);
  }

  async function createBlank() {
    const d = makeDecision({ name: "Untitled decision" }, "blank");
    await decisionStore.save(d);
    router.push(`/decision/${d.id}`);
  }

  async function createPreset(presetId: string) {
    const def = PRESETS.find((p) => p.id === presetId);
    if (!def) return;
    const d = def.build();
    await decisionStore.save(d);
    router.push(`/decision/${d.id}`);
  }

  async function duplicate(id: string) {
    await decisionStore.duplicate(id);
    await refresh();
  }

  async function rename(id: string, current: string) {
    const next = window.prompt("Rename decision", current);
    if (next == null) return;
    const d = await decisionStore.get(id);
    if (!d) return;
    d.name = next.slice(0, 120) || "Untitled decision";
    d.updatedAt = Date.now();
    await decisionStore.save(d);
    await refresh();
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    await decisionStore.remove(id);
    await refresh();
  }

  return (
    <div>
      {/* ---------------------------------------------------------------- */}
      {/* Hero — editorial masthead                                         */}
      {/* ---------------------------------------------------------------- */}
      <section className="border-b-2 border-ink/85 bg-rules">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
          <div className="animate-rise">
            <p className="ledger-label">Vol. I · The Decision Ledger · No. 001</p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[0.98] tracking-tight text-ink sm:text-6xl">
              Make hard choices with{" "}
              <span className="italic text-accent">arithmetic</span>, not gut feel.
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
              Lay your options against the criteria that matter, give each a weight, and let
              the weighted sum settle it. Build the matrix by hand — or tell the assistant
              your story and watch it draft one. Every figure stays yours to edit.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button onClick={createBlank}>✦ Describe it to AI</Button>
              <Button variant="secondary" onClick={createBlank}>
                Start from blank
              </Button>
            </div>
          </div>

          {/* Specimen card — a decorative miniature ledger */}
          <div className="hidden animate-rise delay-2 lg:block">
            <SpecimenCard />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-14">
        {/* Presets ------------------------------------------------------- */}
        <div className="flex items-baseline justify-between border-b border-line pb-2">
          <h2 className="ledger-label">Start from a template</h2>
          <span className="ledger-label">three entries</span>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {PRESETS.map((p, i) => (
            <button
              key={p.id}
              onClick={() => createPreset(p.id)}
              className="group relative overflow-hidden rounded-sm border border-line-strong bg-surface p-6 text-left transition-all hover:-translate-y-1 hover:border-accent hover:shadow-[4px_4px_0_0_var(--color-ink)]"
            >
              <span className="font-display text-5xl font-semibold text-line-strong transition-colors group-hover:text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="mt-3 font-display text-xl font-semibold text-ink">{p.name}</div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.tagline}</p>
              <span className="mt-4 inline-flex items-center gap-1 ledger-label text-accent opacity-0 transition-opacity group-hover:opacity-100">
                Open this entry →
              </span>
            </button>
          ))}
        </div>

        {/* Saved decisions ---------------------------------------------- */}
        <div className="mt-16 flex items-baseline justify-between border-b border-line pb-2">
          <h2 className="ledger-label">My ledger</h2>
          {saved && saved.length > 0 && (
            <span className="ledger-label">
              {saved.length} {saved.length === 1 ? "entry" : "entries"}
            </span>
          )}
        </div>
        {saved === null ? (
          <p className="mt-6 ledger-label">Loading…</p>
        ) : saved.length === 0 ? (
          <div className="mt-6 rounded-sm border border-dashed border-line-strong bg-surface/50 px-5 py-12 text-center">
            <p className="text-sm text-muted">
              The ledger is empty. Start an entry above — it&apos;ll be recorded here.
            </p>
          </div>
        ) : (
          <ul className="mt-6 border-t border-line">
            {saved.map((d) => (
              <li
                key={d.id}
                className="flex items-center gap-4 border-b border-line py-4 transition-colors hover:bg-surface/70"
              >
                <button onClick={() => open(d.id)} className="min-w-0 flex-1 text-left">
                  <div className="truncate font-display text-lg font-semibold text-ink group-hover:text-accent">
                    {d.name}
                  </div>
                  <div className="mt-0.5 tnum text-[11px] text-faint" suppressHydrationWarning>
                    {d.optionCount} options · {d.criterionCount} criteria · rev.{" "}
                    {new Date(d.updatedAt).toLocaleDateString()}
                  </div>
                </button>
                <div className="flex shrink-0 items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => rename(d.id, d.name)}>
                    Rename
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => duplicate(d.id)}>
                    Duplicate
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => remove(d.id, d.name)}>
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Decorative miniature decision ledger shown in the hero. Pure presentation. */
function SpecimenCard() {
  const rows = [
    { label: "Salary", w: 5, a: 9, b: 6 },
    { label: "Closeness", w: 4, a: 3, b: 9 },
    { label: "Growth", w: 3, a: 8, b: 5 },
  ];
  return (
    <div className="rotate-1 rounded-sm border-2 border-ink/85 bg-surface p-5 shadow-[6px_6px_0_0_var(--color-ink)]">
      <div className="flex items-center justify-between border-b border-line pb-2">
        <span className="ledger-label">Specimen · job offer</span>
        <span className="ledger-label">wt ×</span>
      </div>
      <table className="mt-2 w-full text-sm">
        <thead>
          <tr className="ledger-label">
            <th className="py-1 text-left font-normal">Criterion</th>
            <th className="px-1 font-normal">Berlin</th>
            <th className="px-1 font-normal">Lisbon</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line/70">
              <td className="py-1.5 text-ink">
                {r.label} <span className="tnum text-faint">×{r.w}</span>
              </td>
              <td className="px-1 text-center tnum text-ink">{r.a}</td>
              <td className="px-1 text-center tnum text-ink">{r.b}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-ink/85">
            <td className="py-1.5 ledger-label">Weighted</td>
            <td className="px-1 text-center tnum font-semibold text-ink">69</td>
            <td className="px-1 text-center tnum font-semibold text-win">81</td>
          </tr>
        </tbody>
      </table>
      <div className="mt-3 -rotate-2 stamp inline-block rounded-sm bg-surface px-2 py-0.5">
        <span className="ledger-label text-accent">✓ verdict — Lisbon</span>
      </div>
    </div>
  );
}
