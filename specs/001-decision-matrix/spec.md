# Feature Specification: DecideAI — AI-Powered Weighted Decision Matrix

**Feature Branch**: `001-decision-matrix`

**Created**: 2026-06-12

**Status**: Draft

**Input**: User description: "AI-powered weighted decision matrix app that helps users make small and big life decisions in a structured, mathematical, and intelligent way. Build manually or describe a situation in plain English and have AI generate/populate the matrix (options, criteria, weights, scores). All AI output editable. AI can web-search to ground suggestions, give a plain-English verdict, and ask follow-up questions. Decisions saved to localStorage; named, revisited, duplicated. Presets + blank slate."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Build & score a matrix manually (Priority: P1)

A user opens a blank decision, adds options (e.g. "Job A", "Job B"), adds weighted
criteria (e.g. Salary ×5, Commute ×3), scores each option per criterion (1–10), and
immediately sees a live weighted total and ranked winner. They name and save it.

**Why this priority**: This is the product's irreducible core. Without manual matrix
build + scoring + persistence there is no app. It delivers value with zero AI.

**Independent Test**: Create a decision, add 2 options and 2 weighted criteria, enter
scores, observe the computed ranking update live, save, reload the page, reopen it.

**Acceptance Scenarios**:

1. **Given** an empty matrix, **When** the user adds an option and a criterion with a
   weight and a score, **Then** the weighted total and ranking update immediately.
2. **Given** a scored matrix, **When** the user changes a weight, **Then** all totals
   and the winner recompute live.
3. **Given** a named decision, **When** the user reloads the browser, **Then** the
   decision and all its data are restored from storage.

---

### User Story 2 - Generate a matrix from plain English with AI (Priority: P1)

A user types "I have two job offers, one in Berlin paying more but far from family, one
in Lisbon paying less but closer" and the AI returns a complete, editable matrix:
options, weighted criteria, and suggested scores, plus a plain-English verdict.

**Why this priority**: This is the headline differentiator. Tied P1 with US1 because the
product promise is "describe it and AI builds it." Depends on US1's matrix model.

**Independent Test**: Submit a free-text situation, receive a schema-valid matrix
rendered in the editor, and confirm every AI-filled field is editable.

**Acceptance Scenarios**:

1. **Given** a free-text prompt, **When** the user submits it, **Then** a validated
   matrix (options, criteria, weights, scores) and a verdict appear in the editor.
2. **Given** an AI-generated matrix, **When** the user edits any cell, **Then** the
   edit persists and is marked as user-owned.
3. **Given** insufficient context, **When** the AI cannot responsibly fill the matrix,
   **Then** it asks targeted follow-up questions instead of guessing.
4. **Given** the model returns malformed output, **When** validation fails, **Then**
   the user keeps their current matrix and sees a friendly error — never a crash.

---

### User Story 3 - Ground AI suggestions with web search (Priority: P2)

For decisions needing real-world data ("relocate to Lisbon vs Berlin — cost of living,
weather"), the AI uses a web-search tool to ground criteria/scores in current facts.

**Why this priority**: Elevates AI from plausible to grounded, but the app is fully
usable without it. Built on US2's agent.

**Independent Test**: Submit a fact-dependent prompt; confirm the agent invokes the
search tool and the resulting matrix reflects retrieved data.

**Acceptance Scenarios**:

1. **Given** a fact-dependent prompt, **When** the agent runs, **Then** it calls the
   search tool and grounds at least one criterion/score in retrieved data.
2. **Given** search is unavailable or rate-limited, **When** the agent runs, **Then**
   it degrades to an ungrounded answer without failing the request.

---

### User Story 4 - Manage saved decisions & presets (Priority: P2)

A user revisits the list of saved decisions, reopens one, duplicates it to explore a
variant, renames it, deletes it, or starts from a preset (job offer, relocation,
training plan).

**Why this priority**: Turns a one-shot tool into a revisitable workspace. Independent
of AI.

**Independent Test**: Save several decisions, reopen the list, duplicate one, rename
the copy, delete the original, start a new one from a preset.

**Acceptance Scenarios**:

1. **Given** saved decisions, **When** the user opens the list, **Then** all appear
   with names and last-edited times.
2. **Given** a decision, **When** the user duplicates it, **Then** an independent copy
   is created and edits to the copy do not affect the original.
3. **Given** a preset, **When** the user starts from it, **Then** a pre-populated but
   fully editable matrix is created.

---

### User Story 5 - AI refines an existing matrix without clobbering edits (Priority: P3)

A user with a partly hand-built matrix asks AI to "suggest more criteria" or "fill the
missing scores." AI augments only empty/AI-owned fields; user-owned fields are never
overwritten silently.

**Why this priority**: High-value polish embodying the sovereignty principle, but the
core loop works without it.

**Independent Test**: Hand-edit a few cells, request AI augmentation, confirm hand-
edited cells are untouched while gaps get suggestions.

**Acceptance Scenarios**:

1. **Given** user-owned cells, **When** AI augments the matrix, **Then** those cells
   keep their user values.
2. **Given** empty cells, **When** AI augments, **Then** only empty/AI-owned cells are
   filled, marked as AI-owned.

---

### Edge Cases

- Empty matrix (no options or no criteria): ranking shows a neutral empty state, no NaN.
- All weights zero: totals are 0; UI explains weighting is inactive rather than dividing
  by zero.
- Very long free-text prompt or prompt injection attempt: input is length-capped and the
  agent is constrained to the decision-matrix task only.
- LLM/search timeout, quota, or network error: generic friendly error; matrix preserved.
- Rapid repeated AI requests from one client: rate-limited with a clear "slow down"
  message.
- localStorage full or unavailable (private mode): app stays usable in-memory and warns
  that changes may not persist.
- Duplicate option/criterion names: allowed but visually disambiguated by row/column.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST let users create a blank decision and add/remove/reorder
  options and criteria.
- **FR-002**: System MUST let users assign a numeric weight per criterion and a numeric
  score per (option, criterion) cell within a fixed scale.
- **FR-003**: System MUST compute each option's weighted total and rank options live as
  any input changes.
- **FR-004**: System MUST persist decisions across sessions and allow naming, reopening,
  duplicating, and deleting them.
- **FR-005**: System MUST offer presets (job offer, relocation, training plan) that
  create pre-populated, fully editable matrices.
- **FR-006**: System MUST let users describe a situation in natural language and receive
  an AI-generated matrix (options, criteria, weights, scores) plus a plain-English
  verdict.
- **FR-007**: System MUST make every AI-generated field editable by the user.
- **FR-008**: Manual user edits MUST always take precedence over AI output and MUST
  never be silently overwritten; each cell tracks whether it is user- or AI-owned.
- **FR-009**: Every AI response that modifies the matrix MUST be validated against a
  strict schema before reaching the UI; validation failures MUST degrade gracefully
  with the user's current matrix preserved.
- **FR-010**: The AI MUST be able to use a web-search tool to ground suggestions and
  MUST function (ungrounded) if search is unavailable.
- **FR-011**: The AI MUST ask targeted follow-up questions when context is insufficient
  rather than fabricating a matrix.
- **FR-012**: System MUST rate-limit AI/search requests per client and reject abusive
  volume with a clear message.
- **FR-013**: Errors surfaced to users MUST be generic and leak no internal/provider
  detail, keys, or stack traces.
- **FR-014**: Secrets MUST remain server-side only and never be exposed to the browser.
- **FR-015**: Persistence MUST sit behind a swappable interface so a database can later
  replace localStorage without UI changes.
- **FR-016**: AI augmentation of an existing matrix MUST fill only empty/AI-owned fields,
  preserving user-owned fields.

### Key Entities

- **Decision**: A named, timestamped container for one matrix. Has id, name, created/
  updated times, options, criteria, scores, optional AI verdict and follow-up questions.
- **Option**: A choice being evaluated (id, label). Belongs to a Decision.
- **Criterion**: A weighted factor (id, label, weight). Belongs to a Decision.
- **Score**: The rating of one Option against one Criterion (value within scale, owner =
  user|ai). Keyed by (optionId, criterionId).
- **Verdict**: AI's plain-English recommendation derived from current scores (text +
  recommended optionId).
- **Preset**: A reusable template producing a starter Decision.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can build and score a 2-option, 2-criterion matrix and see a ranked
  result in under 60 seconds with no AI.
- **SC-002**: From a plain-English prompt, a user receives a complete editable matrix in
  the editor within ~15 seconds under normal conditions.
- **SC-003**: 100% of malformed AI outputs are caught: no AI response can crash, blank,
  or visibly corrupt the UI (verified by tests injecting bad output).
- **SC-004**: 100% of user-owned cells survive any subsequent AI augmentation unchanged
  (verified by tests).
- **SC-005**: All client-visible error messages are generic — no provider name, key, or
  stack trace ever appears in a response (verified by tests).
- **SC-006**: Saved decisions reliably survive a page reload and can be duplicated into
  fully independent copies.

## Assumptions

- Single-user, no authentication; data scoped to the browser via localStorage for v1.
- Score scale is 1–10; weight scale is 1–5 (sensible defaults; configurable later).
- Desktop-first responsive layout; mobile is usable but not the primary target for v1.
- LLM is Gemini 2.5 Flash via Google Cloud Vertex AI; search is Tavily.
- "Plain-English verdict" is advisory, derived from the computed ranking plus AI
  reasoning; the math (weighted sum) is the source of truth for the ranking.
- Rate limiting is per-IP, in-memory (no paid memstore); acceptable for single-instance
  v1 deployment.
