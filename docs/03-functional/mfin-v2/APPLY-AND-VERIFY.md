# Apply and verify Sprint 2 on a scratch database

> **PARKED (Sprint 7.2).** This release works on the EXISTING database only. No scratch database is being created, no script in this repository may be pointed at any database for now, and the scratch scripts (`scripts/scratch-baseline.mjs`, `scripts/verify-sprint2.mjs`) stay parked. The three Sprint 2 migrations stay in the repository as OPTIONAL: the owner may apply them later, and the app works whether or not they are applied (it probes for them once per session and hides what is missing: `src/features/mfin/services/useMfinCapabilities.ts`).
>
> **No data-creating SQL test is ever run on the live database.** `supabase/tests/mfin_sprint2_test.sql` and `verify-sprint2.mjs` create organizations, users and invoices and COMMIT; they belong on a throwaway database only. If the migrations are applied to live later, verify them with the READ-ONLY checks in docs/mfin-v2/MERGE-CHECKLIST.md (function and column exist), not with these scripts.
>
> **Also parked:** persisted invoice customization (G13), the bank-account purpose flag (G18), a project/customer default item and revenue account (G19), branding, invoice revisions, and the Money Out backend for a paid expense (G2, D23).
>
> The rest of this file is kept as written, for the day a scratch database exists.

## Live dry-run pack (Sprint 7.6): try each migration on the LIVE database and keep nothing
`docs/mfin-v2/dryrun/<migration>.sql`, one per Sprint 2 migration. For the Supabase SQL editor on the live project, outside business hours, **one script at a time** (100000, then 110000, then 120000 only after the previous result was read).

**HOW EVERY SCRIPT RUNS (this changed after review; the first Sprint 7.6 version used BEGIN ... ROLLBACK).** Each script is ONE statement: a single `DO` block (preceded only by two `set local` lines). There is no `BEGIN`, `COMMIT` or `ROLLBACK` in it. It creates its helpers and a temporary result table, runs the migration's SQL inlined verbatim (its own begin/commit lines removed), runs the plain-SQL assertions, and then **always ends by raising its result as an error**, which rolls everything back. Why:
- **Nothing can be committed**: the last statement is an unconditional `RAISE`.
- **Nothing can be left open.** With `BEGIN ... ROLLBACK` in a multi-statement paste, an error before the `ROLLBACK` stops the rest of the paste and leaves the transaction open and aborted, still holding the `ALTER TABLE` lock on `mfin.ar_invoice` (nobody can read the table) until someone runs `ROLLBACK`. In one statement an error ends the whole command, which rolls back by itself.
- **The result is always visible.** An editor that shows only the last statement's output shows nothing after a `ROLLBACK`; the error box is shown by every editor.
`scripts/dryrun-pack.test.mjs` checks the shape of all eight scripts (no transaction control, an unconditional final raise, the migration text verbatim). It uses no psql command and no second connection. The generator is `scripts/gen-held-dryruns.py`; `scripts/dryrun_wrap.py` is the part that makes a script one statement.

**What "nothing persists" means.** The migration, the temporary tables and every row the scenarios write are discarded by the rollback of that one statement, including the invoices and the document numbers they took. Postgres does not roll back a sequence counter, so an internal id sequence may skip a value; a document number is never skipped (it is an ordinary row update). The lock the migration takes on `mfin.ar_invoice` (an `ALTER TABLE` takes ACCESS EXCLUSIVE) is held for the seconds the script runs, which is why it is run outside business hours, and `lock_timeout` is 3 s: a script that cannot get its lock in 3 s gives up and nothing happened.

**An error is not a catastrophe, and an error is not always the result.** The result is an error that begins **"DRY-RUN RESULT (nothing was kept; this error IS the result)"**. Any OTHER error text is a real failure of the script itself (a precondition inside the migration text refusing, for example "mfin.fn_mfin_post_on_commit() is not the 20260930231000 body"): it is also rolled back, nothing is kept, and that message is the finding. The assertions are different: each runs inside a function that catches its own errors, so one surprise becomes an ERROR row and the rest still run.

**Reading the result** (the red error box: one line with the counts, then one line per check, FAIL and ERROR first):

| outcome | meaning |
|---|---|
| PASS | the check held |
| FAIL | the check ran and the answer was wrong: **do not apply the migration**; send the line. A FAIL named **"NOT PROVEN: no behaviour check ran"** means the script found no user and data to try the scenarios with: see "When the context is not found" below |
| ERROR | the check itself could not run (a missing column, a permission): the detail is the database's message; treat as a FAIL until explained |
| SKIP | the check could not be tried and is therefore NOT proven (for example no existing receipt of the legal entity to copy a bank account from); it is not a pass |
| INFO | a fact, such as how many candidate rows the scenarios found |
| UNVERIFIED | the standing reminder that nothing in the script has been run by you yet |

A result with no FAIL and no ERROR but SKIP rows for the "behaviour as a real user" scenarios means only the structure was proven (the function exists, the columns, the ACL); the behaviour is still unproven and the SKIP detail says what was missing.

**What each script leaves out**, and why, is listed in its header (the 50-parallel-creates check, cross-organization refusals that need a second organization, two editors racing, the API schema reload that only happens at a real commit).

**Status: NEVER RUN ON A REAL DATABASE.** The eight scripts (the three Sprint 2 ones and the five held-invoice ones) were run on an in-process Postgres 18 over a toy schema built from the repository's own function text (docs/mfin-v2/SPRINT75-MAP.md, finding 22), in eight database states: they ran, they ended by raising their result, and after every run (also one where the migration text itself failed and one with a typo) the session showed no column, function, trigger, temporary table or lock left behind. That shows the scripts work and fail loudly; it shows nothing about your database. Expect the first real run to find mistakes in the assertions (column names in the candidate query come from the migrations, not from the live schema): a wrong assertion shows as an ERROR row, not as damage, and is fixed in the script.

**Order and gates.** Apply only `20261108100000` first (it creates a function and nothing else, and is read-only in effect). Hold `110000` and `120000` until their own dry-runs have passed. The code does not wait for any of them (the capability probe).

**Status: NEVER RUN.** Nothing in this pack has touched a database (docs/mfin-v2/GAPS.md G1, G27). The first real run is expected to find mistakes in the SQL test, the migrations or the runner; fix them there, not by loosening a check.

## Steps, from nothing to verified
1. **Create a scratch Supabase project** with a project ref DIFFERENT from the live one (and from SSN). Do not paste its password anywhere shared. A local stack (`supabase start`) also works.
2. **Create the marker, on purpose, in that database only** (SQL editor): `create table public.scratch_marker ();` (or `comment on database postgres is 'scratch_marker';`). Every script refuses a database without it.
3. **Set the two variables** (the URL is the connection string with the password, in your own shell, never in a file the repo tracks):
   ```sh
   export SCRATCH_DB_URL='postgresql://postgres:<password>@<scratch host>:5432/postgres'
   export SCRATCH_DB_HOST_ALLOWLIST='<exactly that host, nothing else>'
   ```
4. **Look before you leap:** `node scripts/scratch-baseline.mjs --list` prints the 253-odd files the baseline would apply and connects to nothing.
5. **Build the baseline schema:** `node scripts/scratch-baseline.mjs --scratch`. It applies every migration before `20261108100000` (template file excluded) in filename order, stops at the first failure and names the file, and refuses a database that already has the MFIN schema. (On a local stack, `supabase db reset` does the same job.) A file that fails here is a finding about the baseline, not about Sprint 2: report it, do not edit an applied migration.
6. **Verify Sprint 2:** `node scripts/verify-sprint2.mjs --scratch` (table below).

## Prerequisites
1. **A scratch Postgres you can throw away.** The run COMMITS: it creates two organizations (SP2A, SP2B), two users and a few hundred invoices, and it drops and re-adds columns.
2. **The baseline schema** = every file in `supabase/migrations/` that sorts BEFORE `20261108100000`, applied in filename order, except `TEMPLATE_mfin_interfaces_DO_NOT_APPLY.sql`. `scripts/scratch-baseline.mjs` (steps above) or `supabase db reset` on a local stack does exactly that. The pre-flight step checks the pieces Sprint 2 builds on: `mfin.document_sequence`, `fn_mfin_issue_document_number`, `fn_mfin_create_ar_invoice_core`, `fn_mfin_request_claim` and `admin.fn_complete_organization_onboarding`. Roles `authenticated` and `anon`, and the `auth` schema, must exist (Supabase provides them).
3. **Sprint 2 not yet applied.** Pre-flight fails if the peek function, the service-period columns or `row_version` already exist. Reset the scratch database instead of editing the script.
4. **`pg`** is a pinned devDependency (`npm install` provides it). It is used by scripts only and never imported from `src` (a test enforces that).
5. **The scratch guard (`scripts/lib/scratch-guard.mjs`)**: a name check cannot recognise the live database, whose host carries a project ref, so the guard works from what is known. ALL of these must hold, and every refusal names its check:

| Check | You provide | Refused when |
|---|---|---|
| `--scratch` | the flag | absent |
| (a) host allowlist | `SCRATCH_DB_HOST_ALLOWLIST=host1,host2`: exact host names, no wildcards, ports, paths or credentials | unset or empty; an entry that is not an exact host; the URL's host is not in the list |
| (b) not the app's own database | nothing: the guard reads every URL in the repo's `.env*` files (hosts only, never values) | the scratch host equals the app's Supabase host, or the scratch host / pooler user carries the app's project ref |
| (c) a marker, created by you on purpose | `create table public.scratch_marker ();` or `comment on database <name> is 'scratch_marker';` | neither exists in the database (checked right after connecting, before anything is applied) |
| (d) never-touch names | nothing (hard-coded in `supabase/rehearsal/scratch-guard.mjs`) | the URL names DruthionOne (live) or SSN |

Each refusal has a test in `scripts/lib/scratch-guard.test.mjs`. Nothing is printed except the host, port and database name.
6. `SCRATCH_DB_URL` set to the scratch connection string.

## Run
```sh
SCRATCH_DB_URL='postgresql://postgres:postgres@127.0.0.1:54322/postgres' SCRATCH_DB_HOST_ALLOWLIST=127.0.0.1 node scripts/verify-sprint2.mjs --scratch
```
It prints `this run will connect to and CHANGE: <host:port/db>` first (never the password), then `scratch marker found (...)`. Any failed guard stops it before anything is applied. Exit code 0 only if every row passed.

## Order (what the table shows, top to bottom)
1. preflight
2. apply 20261108100000, then 20261108110000, then 20261108120000
3. SQL test `supabase/tests/mfin_sprint2_test.sql` (27 numbered checks, run through `scripts/lib/psql-lite.mjs`, which understands the psql meta-commands the file uses)
4. 50 parallel creates (`supabase/local-rls-concurrency-tests/lib/parallel-ar-numbers.mjs`)
5. roll back 20261108120000, 20261108110000, 20261108100000 (reverse order). Before this, the script nulls the test invoices' service periods, because that rollback REFUSES while any invoice carries one (by design)
6. re-apply all three

## Expected output
```
verify-sprint2: this run will connect to and CHANGE: 127.0.0.1:54322/postgres
verify-sprint2: scratch marker found (table scratch_marker)
PASS  preflight: baseline schema present, Sprint 2 not yet applied
PASS  apply 20261108100000
PASS  apply 20261108110000
PASS  apply 20261108120000
PASS  SQL test mfin_sprint2_test.sql  27/27 checks
PASS  parallel: 50 parallel creates, no error
PASS  parallel: 50 invoices were created
PASS  parallel: 50 DISTINCT numbers
PASS  parallel: the numbers are consecutive (no gap)
PASS  roll back 20261108120000 (row_version and the version check gone)
PASS  roll back 20261108110000 (the service-period columns and the new create wrapper gone)
PASS  roll back 20261108100000 (the peek function gone)
PASS  re-apply 20261108100000 ... 20261108110000 ... 20261108120000
└ 16/16 passed → VERIFIED on this scratch database
```
Any FAIL row stops the run and says why; the table is printed anyway.

## What "verified" means, per migration
A migration is **verified** only when ALL of these hold in one run. "Parses" and "looks right" are not verification.

| Migration | Applies cleanly | Its SQL checks pass | The rollback removes exactly it | Re-apply works |
|---|---|---|---|---|
| `20261108100000` peek | apply row | checks 01 to 08: returns a number; same peek twice is equal; the counter does not move; the number issued on create equals the peeked one; another organization's entity or period is refused | the peek function is gone | peek function is back |
| `20261108110000` service period | apply row | checks 16 to 22: stored; not the invoice date; NULL when absent; a start alone and an end before the start are refused; a replay changes nothing | the columns and the new create wrapper are gone | columns and wrapper are back |
| `20261108120000` row version | apply row | checks 23 to 27: starts at 1; the right `expectedVersion` succeeds and bumps; a stale one is `VERSION_CONFLICT` and writes nothing; the version is optional | `row_version` and the version check are gone | both are back |

Checks 09 to 15 (cross-organization customer and project, nothing consumed by a refusal, golden totals 176 x 62.00 = 10,912.00 and 100 x 45 = 4,500.00, idempotent replay) test the EXISTING create function through the new wrapper, so they also prove the wrapper kept its behaviour. The 50-parallel step belongs to numbering (existing mechanism), not to a single migration.

## What it does NOT prove
- Row-level security of the new columns and function beyond the checks above (G1).
- Behaviour on the real DruthionOne data (never run there by design).
- Browsers: the front end is tested separately (`npm test`).
- Whether the proposed C14b-7a and C16-1 migrations are live in production; the scratch database has them only if its baseline includes them.

## Held-invoice dry-run pack (Sprint 7.5): `dryrun/held-invoices/`
Owner rule (final): an invoice created in the builder is held, editable until its first payment is recorded; the payment posts it to the ledger and locks it. **APPLY ORDER IS A, C, D, B, then E, then F; ROLLBACK ORDER IS F, E, B, D, C, A.** (F, `20261109160000`, is independent of the held-invoice migrations: it lets an UNPAID vendor bill be edited in place, G68.) B, the switch, is last of the four and refuses to run before C and D; E (20261109150000) only takes EXECUTE on the repair function away from client roles (G43). Seven scripts for the owner to run on the LIVE database outside business hours, one at a time, each ONE statement that rolls itself back and shows its result as an error (see "HOW EVERY SCRIPT RUNS" above): `20261109101000_...` (A), `120000` (C, inlines A), `130000` (D, inlines A and C), `110000` (B, inlines A, C and D) and `20261109150000_...` (E, standalone: it needs none of A to D) and `20261109140000_COMBINED_end_to_end.sql` (A, C, D, B, E in order, then the end-to-end checks). Regenerate them with `python3 scripts/gen-held-dryruns.py`; `scripts/dryrun-pack.test.mjs` checks they inline the migrations verbatim, in apply order, and have the single-statement shape, and that the shared context block is identical in all nine scripts.
- **Scripts for A, C and D run WITHOUT B**, because B is not applied yet when they matter: they make a held invoice by hand (a normal create, then `posting_hold = true`) and never fire the deferred posting trigger afterwards (a pending event is simply discarded by the rollback; any receipt is created and fired BEFORE the first such invoice). The scripts for B and the COMBINED one use the real `fn_mfin_create_ar_invoice_held`.
- **How the deferred trigger is made to fire:** the posting triggers run at COMMIT and a dry run never commits, so the scenarios call `set constraints all immediate` right AFTER each create (never before: at the header insert the invoice has no lines) and then `set constraints all deferred`.
- **The checks:** 1 a normal create is POSTED with a balanced journal; 2 a held create stays DRAFT, no journal, has a number (2b: same requestId, same invoice; **2c, 2d, 2e: a held create in a CLOSED, SOFT_CLOSED or FUTURE_OPEN period is refused at SAVE with a plain message (only status_code OPEN is accepted), as an ordinary invoice is today, and nothing is kept; the status is set for the check only, inside the run, then put back**); 3 editing a held draft changes lines and totals and keeps the number (3a the due date is the server's: invoice date + the term's days; 3b customer key refused; 3c stale version; 3d the invoice date moves and the server derives the period and the due date; 3e a dueDate key is refused; **3f the invoice date edited LATER and 3g EARLIER, each into an OPEN period of the book's calendar when there is one: the date moves, posting_date stays >= invoice_date (read when the column exists), accounting_period_id is re-derived to the period covering the new date, the due date is the server's; 3h / 3i an edit whose own period is SOFT_CLOSED / FUTURE_OPEN is refused; 3j moving the date into a SOFT_CLOSED / FUTURE_OPEN period is refused**); 4 `fn_mfin_post_ar_invoice` posts it with a balanced journal equal to the invoice total (4b idempotent); **5a a payment allocated to a held invoice posts it first (POSTED, hold cleared, balanced journal) and then the allocation succeeds; 5b with the period CLOSED inside the run the allocation fails with the server's closed-period sentence and nothing is posted; 5c a credit note against a held invoice is refused: "This invoice is not in the ledger yet. Edit it or void it instead."**; 6 posting an already posted invoice is refused; 7 a posted invoice cannot be edited; **D 04 / 4c: the auto-post trigger (trg_mfin_0_ prefix) fires BEFORE trg_mfin_guard_receipt_allocation, asserted from pg_trigger; E 01-E 04: the repair function is not executable by authenticated, anon or PUBLIC, the record of revoked grants exists and is locked, the posting engine is still not client-callable;** **KNOWN ISSUE check 8** (INFO, never a failure): run as the owner the repair function has no hold test and posts a held invoice (G43), and **KNOWN ISSUE E 05** reports that the session RPC `fn_mfin_post_pending_documents()` stays client-callable; 8b the recurring runner never touches the new objects (it calls fn_mfin_rip_generate, which only writes proposal rows, G64); 9 voiding a held invoice works through the existing path. The probe logic (G03, G08, G09, and G04 limited to the journals this run made) runs in the COMBINED script before check 8, which would otherwise make G08 fail.
- **Every row is UNVERIFIED until you have run the script.** The first result row says so. A SKIP row means a prerequisite was not found, not that the check passed.
- After applying for real, re-run `supabase/probes/mfin_gl_posting_verify.sql`: G01 to G07 must PASS; **G08 and G09 report SKIPPED until migration A exists (nothing can be held) and must PASS after it; G10 (migration E) must PASS once E is applied**. Before anything, run the READ-ONLY preflight `supabase/probes/mfin_held_invoice_preflight.sql` (one SELECT) and send its result table.

## When the context is not found ("NOT PROVEN: no behaviour check ran")
Every dry-run script first looks, in the live data, for combinations it can act with (nothing is created): an Auth user with an active membership (`admin.user_organization`) in an organization that has a legal entity with an accounting book whose own calendar has an OPEN period covering today, a chart with an ACTIVE postable non-control REVENUE account, an ACTIVE payment term, and **a customer and a project chosen together** (an EXTERNAL project always belongs to one customer, and a customer invoice line may carry only an EXTERNAL one): an ACTIVE project of the entity whose customer is ACTIVE, of the entity, and has a receivable account. EVERY member of the organization is a candidate, and each is tried in turn with the checks the functions themselves make (the user's active organization is the entity's, CREATE on MFIN_MI_INVOICE, UPDATE on MFIN_MI_INVOICE for the edit, post and void checks, CREATE on MFIN_MI_PAYMENT for the payment checks) and a real create; it stops at the first that works. If none works, the script ends with a **FAIL line named "NOT PROVEN: no behaviour check ran"** and the reason of the last candidate; the PASS lines above it then prove only that the objects exist. What to do: read the reason; give a test user the missing grant (or pick an organization that has the data); make sure the current period of the book is OPEN; run again.
Check 5 (the payment) also needs ONE existing receipt of the same LEGAL ENTITY, whose bank account and payment method it copies, and only one the settlement guard would accept today (an ACTIVE, postable, non-control asset account; an ACTIVE PAYMENT_METHOD code of the organization). It says SKIP, and why, when there is none, or ERROR when the receipt could not be created; the credit-note check (5c) needs no receipt and still runs.
**What the dry-runs were tried on before they were handed over:** an in-process Postgres 18 (PGlite) with a toy schema built from the repository's own function text, in eight states (and, for this revision, each new migration, rollback and probe on its own: E applied and rolled back from three starting ACLs, the probe's SKIPPED and G10 logic, the Sprint 2 ACL branch with the function present and absent) (live today, Sprint 2 applied, no user with the privileges, no open period, no receipt, a customer that sorts first with no project, a receipt that belongs to another legal entity, and a state where the migration text itself fails). In the first two every check passes (check 8 and E 05 are INFO rows, not failures); in the next two the script ends NOT PROVEN; in the others the checks that cannot run SKIP with their reason and the rest run. That shows the scripts run and fail loudly; it shows nothing about the live data or the live database.

**What the stand-in cannot prove in this revision (G67):** it has no posting_date or posting_period trigger, so checks 3f, 3g and 3j can only show on the LIVE database that posting_date follows the new date and that the live posting-period trigger accepts the period written in the same update. They are the checks to read first.

## Which database object answers "which period covers a date" (G61)
The repository calls the resolver `fn_mfin_period_for_date`; the owner's read-only check found `fn_mfin_rip_period_for_date` and no `fn_mfin_period_for_date`. The held-invoice functions use neither: migration C adds `fn_mfin_open_period_for(book, date)`, a direct lookup that accepts only status_code OPEN, and migration C refuses to install if the twelve columns it reads are missing (preflight P44). `docs/mfin-v2/diagnose-periods.sql` is a set of independent queries (Q1 to Q11); run any one alone.
