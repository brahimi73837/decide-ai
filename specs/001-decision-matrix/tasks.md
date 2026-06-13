# Tasks: DecideAI

Ordered by dependency. `[P]` = parallelizable with siblings.

## Phase 0 — Scaffold
- T001 Scaffold Next.js (App Router, TS, Tailwind, ESLint) at repo root.
- T002 Install deps: zod, zustand, @langchain/{langgraph,core,google-vertexai,community},
  vitest, @playwright/test. Configure vitest + playwright.
- T003 `.env.local` (Tavily key, GOOGLE_CLOUD_PROJECT, location, model) + `.env.example`;
  `.gitignore` confirms env ignored.

## Phase 1 — Domain (pure, unit-tested) [US1, US5]
- T010 `lib/domain/types.ts` per data-model.
- T011 `lib/domain/scoring.ts` — optionTotal/ranking/maxPossible. + Vitest.
- T012 `lib/schemas.ts` — Zod AiProposal + envelope.
- T013 `lib/domain/merge.ts` — mergeProposal honoring ownership. + Vitest (sovereignty).
- T014 `lib/domain/presets.ts` — job offer / relocation / training plan.

## Phase 2 — Persistence [US1, US4]
- T020 `lib/store/DecisionStore.ts` interface (list/get/save/duplicate/delete).
- T021 `lib/store/localStorageStore.ts` impl (SSR-safe, quota-tolerant). + Vitest.
- T022 `lib/state/decisionStore.ts` — zustand store wiring persistence + live derive.

## Phase 3 — UI: matrix editor [US1]
- T030 `components/ui/*` design-system primitives (Button, Input, Card, Dialog, Badge).
- T031 `components/matrix/*` — MatrixTable, CriterionHeader (weight), ScoreCell (owner-aware), OptionRow, totals/ranking bar.
- T032 `app/decision/[id]/page.tsx` editor wiring live recompute + autosave.
- T033 `app/page.tsx` landing: new blank / preset grid / saved list.
- T034 `components/decisions/*` SavedList + DecisionCard (rename/duplicate/delete).

## Phase 4 — AI server [US2, US3, US5]
- T040 `lib/server/errors.ts` safeError envelope (generic, no leaks).
- T041 `lib/server/rateLimit.ts` per-IP in-memory token bucket.
- T042 `lib/server/tools.ts` — Tavily search tool + proposeMatrix structured tool.
- T043 `lib/server/agent.ts` — langgraph createReactAgent (Gemini 2.5 Flash/Vertex), bounded iterations, system prompt (decision-matrix only, ask-when-unsure).
- T044 `app/api/ai/route.ts` (Node runtime) — validate input, rate-limit, run agent, Zod-validate output, return envelope.

## Phase 5 — AI UI wiring [US2, US3, US5]
- T050 `components/ai/AIPanel.tsx` — prompt box, loading, verdict, follow-up questions, generic error display.
- T051 Wire generate (new) + augment (existing) calling `/api/ai`, applying mergeProposal; manual edits win.

## Phase 6 — Tests & verify
- T060 Vitest suite green (scoring, merge sovereignty, schema reject bad output).
- T061 Playwright E2E: US1 manual build+persist; US2 AI generate (stubbed route) renders valid matrix; bad-output stub → friendly error, matrix preserved; US4 duplicate independence.
- T062 Run app, manual smoke incl. one live AI call; fix issues.

## Notes
- Gate every AI write through Zod (II) and mergeProposal (I) — non-negotiable.
- Node runtime on `/api/ai` (Vertex ADC). Never expose keys to client (T044/errors).
