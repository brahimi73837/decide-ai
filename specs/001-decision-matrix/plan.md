# Implementation Plan: DecideAI — AI-Powered Weighted Decision Matrix

**Branch**: `001-decision-matrix` | **Date**: 2026-06-12 | **Spec**: ./spec.md

## Summary

A Next.js (App Router, TS) single app. The UI is a live weighted decision matrix editor
backed by a swappable `DecisionStore` (localStorage impl for v1). AI lives in server
route handlers as a LangChain `langgraph` ReAct agent using Gemini 2.5 Flash on Vertex
AI, with a Tavily web-search tool and a `propose_matrix` structured-output tool. Every
AI payload that touches the matrix is parsed/validated with shared Zod schemas before
the client merges it — and the merge respects cell-level ownership so user edits are
never clobbered. Per-IP in-memory rate limiting and generic error envelopes protect the
LLM endpoints.

## Technical Context

**Language/Version**: TypeScript 5.x on Node 24, React 19 / Next.js 15 (App Router).

**Primary Dependencies**: `next`, `react`, `tailwindcss`, `zod`, `@langchain/langgraph`,
`@langchain/google-vertexai`, `@langchain/core`, `@langchain/community` (Tavily),
`zustand` (lightweight client store), `@playwright/test`, `vitest`.

**Storage**: Browser `localStorage` via a `DecisionStore` interface (DB-swappable).

**Testing**: Vitest for domain units (scoring, merge, validation); Playwright for E2E
with the AI route stubbed for determinism + one optional live smoke test.

**Target Platform**: Modern browsers; server route handlers on Node runtime (not Edge —
Vertex SDK + ADC need Node).

**Project Type**: Web application (single Next.js project).

**Performance Goals**: Live recompute < 16ms for matrices up to ~20×20. AI round-trip
target ~15s p50.

**Constraints**: No paid memstore (in-memory rate limit). Secrets server-only. Bounded
agent iterations (≤6) and capped output. Generic client errors.

**Scale/Scope**: Single-user-per-browser v1; ~6 screens/states; one AI endpoint.

## Constitution Check

*GATE: must pass before and after design.*

- **I. User Edits Are Sovereign** → PASS. Cells carry `owner: 'user'|'ai'`; the
  `mergeProposal` function only writes to empty/AI-owned cells. Covered by unit + E2E.
- **II. UI Never Breaks On Bad AI Output** → PASS. Route validates with Zod and returns
  a typed `{ ok: false, error }` envelope; client never applies unvalidated data and
  keeps current state on failure. Covered by injected-bad-output tests.
- **III. AI Is An Agent** → PASS. `createReactAgent` (langgraph) with `tavily_search`
  and `propose_matrix` tools; no raw LLM fetch.
- **IV. Persistence Swappable** → PASS. `DecisionStore` interface; UI/domain never touch
  `localStorage` directly.
- **V. Safe By Default** → PASS. Per-IP in-memory limiter, generic errors, env-only
  secrets, cheap model, bounded iterations.

No violations → Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-decision-matrix/
├── plan.md
├── spec.md
├── data-model.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── layout.tsx, globals.css, page.tsx        # landing: new / presets / saved list
│   ├── decision/[id]/page.tsx                   # matrix editor
│   └── api/ai/route.ts                          # LangChain agent endpoint (Node runtime)
├── components/
│   ├── matrix/                                  # MatrixTable, OptionRow, CriterionHeader, ScoreCell
│   ├── ai/                                      # AIPanel (prompt, verdict, follow-ups, errors)
│   ├── decisions/                               # SavedList, PresetGrid, DecisionCard
│   └── ui/                                      # Button, Input, Card, Dialog, etc. (design system)
├── lib/
│   ├── domain/
│   │   ├── types.ts                             # Decision/Option/Criterion/Score/Verdict
│   │   ├── scoring.ts                           # weighted totals + ranking (pure)
│   │   ├── merge.ts                             # mergeProposal honoring ownership
│   │   └── presets.ts                           # job offer / relocation / training plan
│   ├── schemas.ts                               # Zod: AiProposal, AiResponse (shared)
│   ├── store/
│   │   ├── DecisionStore.ts                     # interface
│   │   └── localStorageStore.ts                 # impl
│   ├── state/decisionStore.ts                   # zustand client state + persistence wiring
│   └── server/
│       ├── agent.ts                             # buildAgent(): langgraph ReAct + tools
│       ├── tools.ts                             # tavilySearch + proposeMatrix tools
│       ├── rateLimit.ts                         # per-IP token bucket (in-memory)
│       └── errors.ts                            # safeError(): generic client envelope
└── test/ (vitest) + e2e/ (playwright)
```

**Structure Decision**: Single Next.js app. Domain logic is framework-free under
`lib/domain` for isolated unit testing; AI is isolated under `lib/server` and reached
only through `/api/ai`. Zod schemas in `lib/schemas.ts` are the shared contract between
server parsing and client merge.

## Complexity Tracking

No constitution violations — none.
