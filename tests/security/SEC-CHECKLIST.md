# SEC-01 … SEC-16 — release security checklist

**Owner:** Security owner + QA · **Source:** K1 per-release audit in `docs/06-security-compliance/security-guardrails.md`

Every release PR into `main` ticks every applicable item and links its evidence. A story PR ticks the items its change touches. "N/A" needs a one-line reason and owner approval: nothing gets skipped silently.

| ID | Check | Rules | K1 # | Pass evidence | Test location | Owner |
|---|---|---|---|---|---|---|
| SEC-01 | No secrets in repository or client bundles | A1, A5 | 1 | Secret-scan report clean; bundle grep for key patterns clean | CI `secret-scan` workflow; `tests/security/secrets/` | Every developer; DevOps |
| SEC-02 | Environment and credential isolation verified | A2, D1 | 2 | Test key rejected by PROD; PROD key rejected by test | `tests/security/env-isolation/` | DevOps |
| SEC-03 | Rate limits and quotas withstand parallel load | B2, B3, B6, B22 | 3 | 100 parallel requests, quota never exceeded | `tests/performance/` + `tests/security/quota/` | Gateway owner |
| SEC-04 | Duplicate billable requests prevented | B7 | 4 | Same idempotency key replayed → one charge / one record | `tests/contract/idempotency/` | Service owner |
| SEC-05 | Model and token caps enforced server-side | B4, B5 | 5 | Client-tampered `model` / `max_tokens` ignored | `tests/security/ai-caps/` | AI owner |
| SEC-06 | Budget stop and kill switch tested | B20, B21 | 6 | Budget exhausted → 402/429; kill switch stops calls in under 1 min | `tests/security/budget/` | AI / Gateway owner |
| SEC-07 | Spend-spike alerts verified | B19 | 7 | Synthetic spike triggers alert | `tests/security/budget/` | DevOps |
| SEC-08 | Prompt-injection regression tests passed | C5, C14 | 8 | Red-team set: 0 tool calls from injected content, canary never leaked | `agents/evaluations/` | AI owner |
| SEC-09 | AI tool allow-list and argument validation | C6 | 9 | Unknown tool / bad argument rejected | `agents/evaluations/` | AI owner |
| SEC-10 | AI output sanitization verified | C10 | 10 | Injected `<img>` / external link stripped in rendered reply | `tests/security/ai-output/` | AI owner |
| SEC-11 | Destructive operations guarded | D3–D6, D10 | 11 | Unauthorized bulk delete denied; cap enforced; typed confirm required | `tests/security/destructive/` | Service owner |
| SEC-12 | Product table RLS verified | K1.12 | 12 | Advisor report: no RLS-off product tables; cross-tenant read denied | `supabase/tests/` | Database owner |
| SEC-13 | Malicious and oversized uploads rejected | F6 | 13 | Zip bomb, 50k×50k PNG, oversize file rejected | `tests/security/uploads/` | Documents owner |
| SEC-14 | Public storage exposure prevented | F5 | 14 | No public buckets; expired signed URL returns 403 | `tests/security/storage/` | Documents owner |
| SEC-15 | Session revocation tested | F1, F2 | 15 | Revoked session rejected within token TTL | `tests/security/sessions/` | Platform IAM owner |
| SEC-16 | Webhook signature and replay checks passed | I3 | 16 | Unsigned / replayed webhook rejected | `tests/security/webhooks/` | Banking / Billing owner |

## Which items apply to which squad (default)

| Squad | Usually applicable |
|---|---|
| Platform | 01, 02, 11, 12, 15 |
| Finance (Books/Ledger) | 01, 02, 04, 11, 12, 16 |
| Workforce (People/Scout) | 01, 02, 04, 11, 12, 13, 14 |
| Payroll | 01, 02, 04, 11, 12, 14 |
| AI | 01, 02, 03, 05, 06, 07, 08, 09, 10 |
| Core (release) | All 16 |

K1 adds to the existing 11 release gates and 10 agent gates. Those are still checked separately. Status codes and timings above need a defined test environment before they count as evidence.
