# DTS-DEV-Books — instructions for developers and AI assistants

Scoped from the master `CLAUDE.md` (V4.2) and the V4.3 Developer Implementation Guide. Master rules win if anything here disagrees.

## Scope

Owns: **Books (AR/AP, orders, inventory, budgets), Ledger (the only journal writer), Reporting and Banking. Payroll is a separate squad.**
Does not own: every other service and production configuration. Use other squads' contracts only; never copy their code. Your stories: `tasks/INDEX.md`. What you wait on: `docs/dependencies.md`.

## The rules

1. **One story = one service = one developer = one branch.** The branch name is exactly the one in `planning/story-crosswalk.csv` (`feat/s<sprint>/<service>/<story-key>`), the PR goes to `integration/pi1-s<sprint>`, never `main`, and the PR title starts with the story key.
2. **The story key is the same everywhere**: ServiceNow number, branch, PR title, folder in `tasks/`. If the crosswalk says *CREATE in ServiceNow first*, wait for the number: don't invent a key.
3. **Contract first.** Use only tables, functions and fields in `docs/04-data-models/` and `contracts/`. Something missing = blocked: tell your lead; never invent a table, RPC, field or permission.
4. **Multi-tenant by default.** Every business table has `organization_id` (and `legal_entity_id` + `country_code` where money or payroll is involved), RLS enabled, and policies that use the session identity (`auth.uid()`), never an argument. Every story proves cross-tenant read **and** write are denied.
5. **US and India legal entities.** Country-specific behaviour lives in effective-dated rule data, not in code branches.
6. **SQL is a proposal until Core imports it.** Write `supabase/migrations/<UTC yyyymmddHHMMSS>_<service>_<description>.sql` with a matching `supabase/rollbacks/` file. Forward-only; never edit one that is applied. Core's migration coordinator sets the final order. No cross-service writes (use contracts). `SECURITY DEFINER` only with a fixed `search_path`, narrow grants, review and tests.
7. **Synthetic data only.** No real names, emails, salaries, bank or tax IDs, anywhere: code, fixtures, screenshots, prompts.
8. **No secrets.** Never a service-role key, never PROD. CI runs a secret scan on every push.
9. **Failures are loud.** An error is never returned as an empty result, and tests assert it.
10. **Done = evidence.** Tests green, negative tests (unauthenticated, wrong role, wrong tenant, restricted field), SEC checklist ticked, independent review. AI assistants never approve or merge.

### Squad-specific
- **Ledger is the only journal writer.** Books posts through the Ledger contract. Posted journals are immutable; use approved reversal, never delete. Debits = credits, idempotent postings, no commitment counted twice.
- Currency-safe numerics: `numeric`, never float. Every money column has a currency code; every journal has accounting book + period.

## Stop and ask your lead when

Unclear tenant scope · a needed table/function is not in the dictionary · a permission seems wrong · CI fails and you don't know why · you suspect a leaked secret (say so **immediately**: rotating fixes it, deleting a commit doesn't) · the change goes beyond your task · a story is above 3 points and you aren't sure where to start.

## Commands

```sh
docker compose up -d                      # throwaway local Postgres on port 54329
export DATABASE_URL=postgresql://postgres:postgres@localhost:54329/postgres
bash scripts/db-test.sh                   # applies supabase/migrations + runs tests/db/*.sql on a fresh scratch database
python3 scripts/validate_repo.py          # repo checks (CI runs this too)
```

## Copyable instruction for Claude Code

```
Read CLAUDE.md, my story packet in tasks/, docs/dependencies.md and the data dictionary in docs/04-data-models/.
Confirm repo, branch (from planning/story-crosswalk.csv), target and that every table/function I need exists. List anything missing and stop.
Plan first: tables, RLS policies, functions, errors, tests (including cross-tenant and wrong-role denial).
Write migrations as proposals under supabase/migrations with rollbacks. Synthetic data only. Don't touch contracts/ or other squads' code.
Run bash scripts/db-test.sh. Report changed files, test output, and which SEC items apply.
Stop at a reviewable PR. Never approve or merge.
```
