# Data Model: DecideAI

All ids are string UUIDs. Scores keyed by `"{optionId}:{criterionId}"`.

## Entities

### Decision
| field | type | notes |
|-------|------|-------|
| id | string | uuid |
| name | string | user-editable, default "Untitled decision" |
| createdAt | number | epoch ms |
| updatedAt | number | epoch ms |
| options | Option[] | ordered |
| criteria | Criterion[] | ordered |
| scores | Record<string, Score> | key `optionId:criterionId` |
| verdict | Verdict \| null | last AI verdict (advisory) |
| followUps | string[] | last AI follow-up questions, if any |
| source | 'blank' \| 'preset' \| 'ai' | provenance of the decision itself |

### Option
| field | type | notes |
| id | string | uuid |
| label | string | e.g. "Job in Berlin" |

### Criterion
| field | type | notes |
| id | string | uuid |
| label | string | e.g. "Salary" |
| weight | number | integer 1–5 |

### Score
| field | type | notes |
| value | number \| null | integer 1–10, null = unscored |
| owner | 'user' \| 'ai' | sovereignty marker (FR-008) |

### Verdict
| field | type | notes |
| recommendedOptionId | string \| null | may differ from pure math if AI flags nuance |
| text | string | plain-English reasoning |

## Derived (pure, not stored)

- `optionTotal(option) = Σ over criteria of (score.value ?? 0) * criterion.weight`
- `ranking = options sorted desc by optionTotal` (stable; ties keep input order)
- `maxPossible(option) = Σ (10 * weight)` for normalized % display

## Validation rules

- weight ∈ [1,5] integer; score.value ∈ [1,10] integer or null.
- Scores referencing a removed option/criterion are pruned on mutation.
- AI proposal labels capped (option ≤ 60 chars, criterion ≤ 40 chars, verdict ≤ 1200).
- Counts capped: ≤ 10 options, ≤ 12 criteria per AI proposal (anti-abuse + UI sanity).

## AI contract (Zod, `lib/schemas.ts`)

`AiProposalSchema` — what the agent's `propose_matrix` tool returns:
```
{
  options:  { label: string }[]                       // 1..10
  criteria: { label: string, weight: int 1..5 }[]     // 1..12
  scores:   { optionIndex: int, criterionIndex: int, value: int 1..10 }[]
  verdict:  { recommendedOptionIndex: int | null, text: string }
  followUpQuestions: string[]                          // empty if none
  needsMoreContext: boolean                            // true => ask, don't fill
}
```

`AiResponseEnvelope` — what `/api/ai` returns to the client:
```
{ ok: true, proposal: AiProposal } | { ok: false, error: string }   // generic error only
```

## Merge semantics (`mergeProposal`, FR-008/FR-016)

Given current Decision + AiProposal:
- New options/criteria from AI are appended (never reorder/remove user ones).
- For each proposed score, write only if the target cell is empty or `owner === 'ai'`.
  User-owned cells are left untouched. Newly written cells get `owner: 'ai'`.
- Verdict + followUps replace previous AI advisory fields (not user data).
- Index-based proposal references are resolved to the merged option/criterion ids.
