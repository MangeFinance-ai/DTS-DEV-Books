# MFin Build Playbook: How To Use It

**Who this is for:** a non-technical operator (or ChatGPT acting as your guide) who will paste prompts into Claude Code, read its reports, and decide when to move on. You do not need to write code or SQL.

**What is in the set**

| File | What it is | When you read it |
|---|---|---|
| `00_README` (this file) | Operating rules and the paste order | Before you start, and whenever you are unsure |
| `01_Program_Charter_and_Locked_Decisions` | What we are building, what exists today, every decision already made, what is out of scope | Read once fully; re-read the decisions table when Claude Code asks a question |
| `02_Build_Prompts` | The prompts, in order. Each has a purpose, prerequisites, the text to paste, what a good report looks like, and a pass/fail gate | Every working session |
| `03_Role_Journeys_and_UAT` | The end-to-end journey of one company, the per-role test scripts, and the synthetic test data | After each phase's gate, and at the end |

## The seven rules (never break these)

1. **Production is never touched by a prompt.** Every prompt works on a Supabase development branch and a Git feature branch. The only exception is the final release prompt (P11), which you run only after a named approver signs the release checklist.
2. **Paste the Session Preamble (P0) at the start of every Claude Code session**, before any other prompt. It carries the rules, conventions and the "stop for approval" behaviour.
3. **One prompt per session, in order.** Do not skip ahead. A prompt's "Prerequisites" line tells you which earlier gates must have passed.
4. **Every prompt ends with a report.** Do not move on until the report matches the "What a passing report looks like" section. If it does not, paste the failing part back to Claude Code with: *"The report does not meet gate X. Fix and re-report."*
5. **If Claude Code asks a question**, look it up in the Locked Decisions table (file 01, section 5). If the answer is there, paste it. If it is not, stop and ask the product owner. Do not guess.
6. **No prompt may create, post, edit or delete a journal from inside reconciliation.** If a report says a journal was created by matching, that is a failure, whatever else passed.
7. **Keep the reports.** Save each final report as `reports/P<number>_<date>.md` in the repository. They are the audit trail of the build.

## The paste order

```
P0  Session Preamble                 (every session)
P1  Audit and Conventions File       (once; re-run if the repo changed a lot)
P2  Platform Foundations             (errors, audit events, roles, import/export privileges)
P3  Company Setup Wizard             (onboarding journey)
P4  Money In for non-accountants     (audit and polish)
P5  Money Out for non-accountants    (audit and polish)
P6  Journal Batch Review             (small)
P7A Reconciliation: database         ┐
P7B Reconciliation: matching engine  │ the main deliverable
P7C Reconciliation: API              │ gates between each
P7D Reconciliation: screens          │
P7E Reconciliation: UAT              ┘
P8  Dashboards, Reports, Excel export
P9  Import Center and Migration presets (QuickBooks, Tally, NetSuite, Bill.com, Xero, generic CSV)
P10 Mobile and accessibility pass
P11 Security review and controlled release
```

## How to read a Claude Code report

Every prompt asks for the same report shape:

- **What I reused** (existing tables, functions, screens). If this list is empty for a phase that touches existing areas, be suspicious: it probably rebuilt something.
- **What I created or changed** (exact files, tables, functions, interface codes).
- **Tests run and results** (a table: test, expected, actual, pass/fail).
- **Gate status** (PASS / FAIL with reasons).
- **Open questions** (answer from file 01 or escalate).
- **Confirmation that production is unchanged.**

## If you are ChatGPT driving this

Treat file 01 as the source of truth for decisions and file 02 as the script. Your job each turn: tell the operator which prompt to paste next, check the returned report against the gate, and translate any failure into a one-line fix instruction. Never invent decisions that are not in file 01; say "escalate to product owner" instead.

## Words you will see

| Word | Meaning here |
|---|---|
| Dev branch | A separate copy of the database for building and testing. Safe to break. |
| Synthetic org | A made-up company ("Meridian Test Co") used for all testing. Never a real customer. |
| Gate | A checklist that must pass before the next prompt is allowed. |
| Interface | A screen registered in Admin Hub with a code such as `MFIN_ACC_BANK_RECON`. No screen exists for users until it is registered. |
| Privilege | READ, CREATE, UPDATE, DELETE, APPROVE, PUBLISH, DOWNLOAD, FULL_ACCESS (and IMPORT once P2 adds it). |
| Maker-checker | The person who prepares cannot be the person who approves. |
| Posted | A journal that is final in the General Ledger. It is never edited; it is reversed. |
| Reconciled | A posted bank transaction confirmed against the bank's own record. Not the same as posted. |
