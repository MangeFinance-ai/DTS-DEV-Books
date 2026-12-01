## Story

| Field | Value |
|---|---|
| Developer story ID | <!-- e.g. STRY00100xx / N-TIME --> |
| Scrum task ID(s) | <!-- e.g. STRY00100xx-T02 --> |
| Service / squad | <!-- people · scout · payroll · books · ledger · platform · … --> |
| Feature branch → target | <!-- feat/s1/people/n-time → integration/pi1-s1 (never straight to main) --> |
| Source repo + commit (for imports from a squad repo) | <!-- DTS-DEV-People @ <sha>, or N/A --> |

## What changed and why

<!-- 2–5 lines. Link the acceptance criteria. -->

## Scope check

- [ ] Only the approved story scope is changed; no unrelated files
- [ ] Contracts changed? <!-- none / list files + version bump (e.g. TimesheetApproved.v1 → v2) -->
- [ ] Migrations changed? <!-- none / list; rollback or forward-fix plan; migration coordinator approved -->
- [ ] UI changed? <!-- none / screens + roles shown -->

## Tests and evidence

| Check | Command / link | Result |
|---|---|---|
| Build + typecheck | | |
| Unit | | |
| Contract | | |
| Negative security (wrong tenant, wrong role, restricted field, unauthenticated) | | |
| Screenshots per role (synthetic data) | | |

## Security checklist (tick what applies; N/A needs a reason)

- [ ] SEC-01 — No secrets in repository or client bundles (A1, A5)
- [ ] SEC-02 — Environment and credential isolation verified (A2, D1)
- [ ] SEC-03 — Rate limits and quotas withstand parallel load (B2, B3, B6, B22)
- [ ] SEC-04 — Duplicate billable requests prevented (B7)
- [ ] SEC-05 — Model and token caps enforced server-side (B4, B5)
- [ ] SEC-06 — Budget stop and kill switch tested (B20, B21)
- [ ] SEC-07 — Spend-spike alerts verified (B19)
- [ ] SEC-08 — Prompt-injection regression tests passed (C5, C14)
- [ ] SEC-09 — AI tool allow-list and argument validation (C6)
- [ ] SEC-10 — AI output sanitization verified (C10)
- [ ] SEC-11 — Destructive operations guarded (D3–D6, D10)
- [ ] SEC-12 — Product table RLS verified (K1.12)
- [ ] SEC-13 — Malicious and oversized uploads rejected (F6)
- [ ] SEC-14 — Public storage exposure prevented (F5)
- [ ] SEC-15 — Session revocation tested (F1, F2)
- [ ] SEC-16 — Webhook signature and replay checks passed (I3)

Mapping and evidence expectations: `tests/security/SEC-CHECKLIST.md`.

## Risk

| Item | Notes |
|---|---|
| Cost impact (paid / AI calls) | |
| Data-loss impact and recovery | |
| Known limitations / remaining gates | |

## Definition of done

- [ ] Acceptance criteria mapped to tests and shown per role
- [ ] CI green (secret-scan, build, test)
- [ ] Independent review by a Code Owner who is not the author (AI agents never approve)
- [ ] Story / task status, PR link and CI link updated in ServiceNow
