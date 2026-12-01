# `project.billing_type_code` — consumer trace and classification

**Question asked:** is `druthion_test.project.billing_type_code` *currently
semantically required* (A), or a *future / unimplemented domain field* (B)?

**Answer: B.** Nothing in this system reads it, writes it, validates it,
displays it or branches on it. It is `text NOT NULL` with no default, no CHECK,
no FK, no enum, no domain, no `code_list` row and no function — a reserved field
wearing a NOT NULL, and the only thing it currently does is refuse every project
insert with `23502`.

> **Nothing here has been applied.** The migration this trace justifies is
> proposed only. See *Status* at the end.

---

## 1. What was searched, and what came back

### 1a. Every read of the table, database-wide

`druthion_test.project` is named **19 times** across `supabase/migrations/`.
Eleven of those are in the proposed migration itself. The other eight are:

| File | Occurrences | What they are |
|---|---|---|
| `20260913100000_mfin_master_data_rls.sql` | 10 | 1 `grant`, 1 `enable row level security`, 4 × `drop policy`, 4 × `create policy` |
| `20260914100000_mfin_invoice_write_contract.sql` | 1 | **the only production read** |

That one read, at `20260914100000:305`:

```sql
when 'project' then
  select organization_id into v_owner from druthion_test.project where id = p_id;
```

It is a branch of `fn_mfin_assert_tenant_fk`. It selects **one column**,
`organization_id`, to prove the referenced project belongs to the caller's
organization. It does not look at any other column and never has.

### 1b. Everything that could have read it indirectly

| Mechanism | Result |
|---|---|
| Views / materialized views | **None exist anywhere in this database.** No migration creates one. |
| Triggers | The only trigger in any migration is `trg_auto_provision_admin_for_interface` on `application_interface`. Nothing on `project`. |
| Other functions | No function other than `fn_mfin_assert_tenant_fk` selects from `project`. |
| Defaults | `billing_type_code` has no default. Nothing generates one. |
| Timesheet / billing-run tables | **No such tables exist.** Nothing consumes a project's billing classification because nothing bills from projects yet. |

### 1c. The invoice path, which is the plausible consumer

`fn_mfin_create_ar_invoice` and its AP counterpart take a `project_id` and carry
it onto the invoice **line** as a foreign key. They assert tenancy via
`fn_mfin_assert_tenant_fk` (above) and never widen the project row. No invoice
amount, tax treatment, schedule or posting rule is derived from anything on the
project.

### 1d. The frontend

No `billingTypeCode` exists in any type, payload, form, grid column, filter or
display in `src/`. Every consumer of a project uses its `id`, `project_code` or
`project_name`. The gateway's select list for `project` does not include the
column, so it has never been on the wire.

### 1e. Every occurrence of the name, repo-wide

Before this work, **12** occurrences of any `billing_type` spelling existed in
the repository. All 12 were either a comment explaining that the column has no
defined vocabulary, or a *negative* test assertion proving no control and no
payload key exists for it. **Not one was a value.**

No document, migration, test or fixture names a single candidate code.

---

## 2. Why that makes it B and not A

A column is *currently semantically required* when something downstream would be
wrong if it were absent — a total computed from it, a rule gated on it, a report
grouped by it. None of those exist. What exists is a NOT NULL and nothing else.

The distinction matters because the two classifications have opposite fixes:

- **If A**, the fix is to collect the value — and collecting it would require
  knowing the permitted codes, which nobody has defined. Implementation stops
  until somebody decides.
- **If B**, collecting a value is the *wrong* fix. `'FIXED'`, `'T&M'`,
  `'MILESTONE'` and the rest are plausible and completely unsourced, and the
  first one written becomes the convention by accident — after which any rule
  later written against it inherits a classification nobody decided.

This is the failure mode `fiscal_year.status_code` produced two briefs ago: a
guessed lifecycle vocabulary **fails open**, because a later gate spelled
`status_code <> 'CLOSED'` waves an unrecognised code straight through.

So the fix belongs in the schema: drop the NOT NULL, and say in the database
what the column is for.

---

## 3. What the migration does

`supabase/migrations/20260918100000_mfin_project_billing_type_nullable.sql`

1. **Preflight, refusing rather than proceeding** — the table exists; the column
   is still `text`; **no CHECK references it**; **no FK references it**; and the
   other nine required columns are **all still NOT NULL**.
2. Photographs the column/nullability map, constraint count and policy count.
3. One statement: `alter column billing_type_code drop not null`.
4. `COMMENT ON COLUMN` recording that the column is RESERVED, that no vocabulary
   exists, that nothing reads it, and that a value must not be guessed.
5. Closing assertions proving the target changed, the other nine did not, no row
   was touched, no constraint appeared and no policy moved.

The two load-bearing preflights are the ones that make the file refuse to run
once the premise stops being true:

- **A CHECK or FK on the column** means a vocabulary now exists. Dropping NOT
  NULL is then the wrong answer — the form should send the canonical code — so
  the migration stops.
- **Another required column already nullable** means something other than this
  file has changed the table, and the Projects form is written against the
  contract the preflight describes.

### The rollback

`supabase/rollbacks/20260918100000_mfin_project_billing_type_nullable_rollback.sql`

Counts `billing_type_code IS NULL` rows **before any ALTER**. If there are any it
raises `REFUSED: % project row(s) of %`, names both wrong escapes explicitly —
writing a value would invent the vocabulary inside a rollback script, deleting
the rows would destroy business data — and reports how many `ar_invoice_line`
rows already reference the affected projects, so the operator sees the cost
rather than guessing at it. It changes nothing on that path.

---

## 4. The Project create payload

Unchanged by all of this. The form sends nine of the ten required columns and
simply does not mention the tenth:

| Column | Source |
|---|---|
| `organization_id` | session |
| `legal_entity_id` | Legal entity picker |
| `customer_id` | Customer picker |
| `project_code` | Code field (`requiresCode: true`) |
| `project_name` | Name field |
| `payment_term_id` | Payment term picker |
| `billing_currency_code` | Billing currency picker (`currency.currency_code`, not an id) |
| `created_by` / `updated_by` | centralized audit stamping |
| **`billing_type_code`** | **absent — not sent, not defaulted, not nulled explicitly** |

It is omitted rather than sent as an explicit `null`, because sending it would
mean touching the payload builder — which is exactly where a mis-keyed uuid gets
introduced — for no gain.

**Applying the migration does not turn this into a control to add later.** The
relaxation exists so the form can keep omitting the field. The entry belongs on
the form only once somebody decides the permitted codes and lands them in a
CHECK — at which point preflight 1c refuses to run this migration, by design.

---

## 5. How this was proved

**SQL — `supabase/tests/project_billing_type_nullable_verify.sh`**, 37 checks
against a throwaway PostgreSQL 16, all passing:

| § | What it proves |
|---|---|
| 1 | **Counterfactual, before the migration**: the exact gateway payload is refused with `23502` |
| 2 | Apply; the same payload now succeeds; the stored row has `billing_type_code` NULL with every chosen id preserved; **each** of the other nine still refuses NULL individually; the comment exists; no CHECK and no DEFAULT appeared |
| 3 | Re-applying is a no-op |
| 4 | **The rollback refuses over NULL rows** — exits non-zero, says REFUSED with counts, counts the referencing invoice lines, leaves the column nullable, deletes nothing, invents nothing |
| 5 | The rollback succeeds over an empty table and the create fails with `23502` again — it really reverses |
| 6 | Rollback idempotency and a full apply → rollback → apply cycle |
| 7 | **The migration refuses if a CHECK has appeared** |
| 8 | **The migration refuses if another required column was relaxed elsewhere** |

**Six SQL counterfactuals**, each a deliberate mutation, each caught:

| Mutation | Failing checks |
|---|---|
| CHECK preflight neutered | 3 |
| Other-columns preflight neutered | 1 |
| Rollback backfills `'STANDARD'` instead of refusing | 6 |
| `COMMENT ON COLUMN` removed | 1 |
| `DEFAULT 'STANDARD'` added | 10 |
| A second column relaxed in the same ALTER | 14 |

**TypeScript — 14 new tests** (suite 1275 → 1289, all green):

- the create payload carries **no billing key in any spelling**, and is complete
  for the other nine;
- all four chosen ids survive verbatim, including a second distinct set;
- `project` stays inside the centralized audit stamping (exclusion set still
  empty);
- **no source file in `src/` assigns a billing type literal** — prose stripped
  first, because every existing mention is a comment saying not to;
- the rollback refuses before any ALTER and offers neither escape;
- the migration ALTERs exactly one column on one table with exactly one
  `alter column` clause, names the other nine as columns that must stay
  required, writes no row, assigns nothing, adds no default, refuses on CHECK or
  FK, and documents the column.

**Three TypeScript counterfactuals**, each caught: a `billingTypeCode` control
with a constant added to the descriptor (10 failures); a `billing_type_code`
default and select column added to the gateway (3 failures); `project` added to
the audit-stamping exclusion set (1 failure).

---

## 6. Status

| Artifact | State |
|---|---|
| Migration | **Written, proved against PostgreSQL 16, NOT APPLIED** |
| Rollback | Written, proved, not applied |
| Fixture + harness | Written, run, all checks passing |
| Frontend | No change to behaviour — comments corrected to record classification B |
| Live acceptance (create a project in the browser) | **NOT PERFORMED** — requires the migration to be applied first |

What unblocks Project creation is one operator running that migration. What
unblocks `billing_type_code` itself is a decision, not code: the permitted codes
and where they live.
