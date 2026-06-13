# DecideAI — the decision ledger

Make hard choices with **arithmetic, not gut feel**. DecideAI is a weighted
decision-matrix app: lay your options against the criteria that matter, weight
each one, and let the weighted sum settle it. Build the matrix by hand — or tell
the assistant your story in plain English and watch it draft one. Every figure
stays yours to edit.

**▶ Live:** https://decide-ai-178763418346.us-central1.run.app

![DecideAI landing](docs/screenshots/landing.png)

## What it does

- **Describe-it-to-AI** — write a paragraph about your dilemma; a LangChain ReAct
  agent (Gemini on Vertex AI) extracts the options, criteria, weights, and scores,
  grounds them with live web search, and writes a plain-English verdict.
- **Live weighted scoring** — totals and ranking recompute as you type; the math is
  always the source of truth, the AI is only the assistant.
- **Your edits are sovereign** — every cell tracks whether you or the AI set it; AI
  refinement only fills blanks and never overwrites your numbers.
- **Templates & a saved ledger** — start from a job-offer / relocation / training
  preset, or a blank sheet; name, revisit, duplicate, and delete decisions.

| AI drafts a full, editable matrix + verdict | Hand-built matrix, live ranking |
| --- | --- |
| ![editor](docs/screenshots/editor.png) | ![matrix](docs/screenshots/matrix.png) |

## How it’s built

- **Next.js (App Router, TypeScript) + Tailwind** — editorial "ledger" UI, Fraunces
  + IBM Plex.
- **LangChain JS ReAct agent** (`@langchain/langgraph`) with tool calling, in a Next
  route handler — **Gemini 2.5 Flash via Google Cloud Vertex AI** + **Tavily** search.
- **Zod-validated structured output** — every AI response is validated server- *and*
  client-side before it can touch the matrix, so malformed model output can never
  break the UI.
- **Swappable persistence** — `localStorage` behind a `DecisionStore` interface,
  ready to drop in a database.
- **Safe by default** — per-IP rate limiting, generic leak-proof errors, server-only
  secrets, bounded agent iterations.
- **Deployed on Cloud Run** — scale-to-zero, single-instance cap for predictable cost
  and abuse resistance.

## Run locally

```bash
npm install
cp .env.example .env.local        # add TAVILY_API_KEY + your GCP project
gcloud auth application-default login
npm run dev                       # http://localhost:3000
```

```bash
npm test       # unit: scoring, merge sovereignty, schema validation
npm run e2e    # Playwright: build, AI generate, bad-output resilience, duplicate
```

---

A portfolio project by Brahim. The arithmetic is the verdict — the assistant only
drafts the argument.
