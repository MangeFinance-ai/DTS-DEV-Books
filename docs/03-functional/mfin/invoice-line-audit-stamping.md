# `ar_invoice_line.created_by` — root cause, fix, and why nothing caught it

**The live failure, on the first real AR invoice submission:**

```
null value in column "created_by" of relation "ar_invoice_line"
violates not-null constraint
```

Everything upstream was correct. Customer, legal entity, accounting book,
accounting period, payment term, project, revenue account, dates and the
server-derived line amount all loaded and all reached the server. The invoice
contract's own rules — every tenant FK asserted, the number issued last, totals
summed from stored rows — all held.

> **Nothing has been applied.** The migration is written and proved against a
> throwaway PostgreSQL 16. See *Status*.

---

## 1. Exact root cause

`fn_mfin_create_ar_invoice` writes two inserts. The header one writes its audit
columns:

```sql
insert into druthion_test.ar_invoice (
  …, status_code, status, posted_journal_entry_id,
  created_at, created_by, updated_at, updated_by)
values (
  …, 'DRAFT', 'ACTIVE', null,
  now(), auth.uid(), now(), auth.uid())
```

The line insert, twenty lines below it in the same function, writes none of
them:

```sql
insert into druthion_test.ar_invoice_line (
  ar_invoice_id, line_number, description, quantity, unit_price,
  line_amount, tax_amount, project_id, revenue_account_id,
  tax_category_id, tax_rate_id, status)          -- ← four columns missing
```

`ar_invoice_line.created_by` is `uuid NOT NULL` with no default and no trigger,
so PostgreSQL refuses the row. `fn_mfin_create_ap_invoice` has the identical
omission on `ap_invoice_line`.

**It is invisible in review** because the two inserts are formatted identically
and the reader's eye slides over a column list that is already twelve names
long.

### Why every test passed anyway — the part worth reading

`supabase/tests/invoice_write_contract_fixture.sql` declared **both line tables
with no audit columns at all.** An INSERT that omits a column the fixture does
not have is not an omission — it is correct SQL. Sixty-three behaviour checks
and forty harness checks ran green over a table shape that does not exist.

This is the Administration screens' defect one level down: a **form** built from
a subset of its table became a **fixture** built from a subset of its table.
The fixture is corrected in this change, and that correction is what makes the
counterfactuals able to fail at all.

Two details inside that correction were themselves measured, not assumed:

- **Declaration order matters.** A 23502 names the *first* offending column.
  With the timestamps declared first, the fixture reproduced a 23502 on
  `created_at` — the same defect wearing a different name, which reads as a
  different bug. The audit uuids are declared first so the harness reproduces
  the live message exactly.
- **No defaults.** A default on `created_by` would let the harness pass while
  the function still omitted the column — the failure being fixed,
  reintroduced in the place nobody would look for it.

---

## 2. Header audit behaviour — before and after

**Unchanged in substance.** `ar_invoice` and `ap_invoice` were already stamped
with `auth.uid()` on all four columns, and still are.

One thing did change in form: the actor is now read **once** into a local,
`v_actor`, and the null guard tests that local.

```sql
v_actor := auth.uid();
if v_actor is null then raise exception 'Not authenticated.'; end if;
```

Before, the guard tested `auth.uid()` and the inserts called it again, so the
value that was *checked* was not, textually, the value that was *stored*. It
cannot change mid-statement — it reads a GUC — but "the thing we validated is
the thing we wrote" should be visible in the code rather than argued from
PostgreSQL semantics. One local also makes the header's actor and every line's
actor identical **by construction**, which is asserted directly:

> `14g every AR line's actor is the SAME actor as its header's`

---

## 3. Line audit behaviour — before and after

| | before | after |
|---|---|---|
| `ar_invoice_line.created_by` | not written → **23502** | `v_actor` (= `auth.uid()`) |
| `ar_invoice_line.updated_by` | not written | `v_actor` |
| `ar_invoice_line.created_at` | not written | `now()` |
| `ar_invoice_line.updated_at` | not written | `now()` |
| `ap_invoice_line.*` | same four missing | same four written |

**All four at once, deliberately.** A 23502 names only the first offending
column, so the live error said nothing about `updated_by`, `created_at` or
`updated_at`. Fixing one at a time is how `legal_entity` took five round trips.
The migration's preflight refuses to run unless all four exist on both line
tables, naming exactly which are missing if not.

What the fix does **not** do:

- accept an audit identity from client JSON — `fn_mfin_assert_payload_keys`
  *refuses* an unknown key rather than ignoring it, so a payload carrying
  `createdBy` is rejected before anything is written;
- use `app_user.user_id`, which is a `bigint` and not an audit identity;
- use the definer's identity — these are SECURITY DEFINER functions, so
  recording the table owner would make every invoice in the system look like it
  was raised by the same service principal;
- alter any table, add any default, or weaken any NOT NULL.

---

## 4. Migration and function changed

| File | What |
|---|---|
| `supabase/migrations/20260919100000_mfin_invoice_line_audit_stamping.sql` | replaces `fn_mfin_create_ar_invoice` and `fn_mfin_create_ap_invoice` |
| `supabase/rollbacks/20260919100000_..._rollback.sql` | restores both original bodies verbatim |
| `supabase/tests/invoice_write_contract_fixture.sql` | the four audit columns added to both line tables |
| `supabase/tests/invoice_write_contract_test.sql` | section 14, 13 new checks (63 → 76) |
| `supabase/tests/invoice_write_contract_verify.sh` | applies and rolls back both migrations as one contract |
| `supabase/tests/invoice_line_audit_verify.sh` | new, 49 checks |
| `supabase/audits/invoice_audit_matrix.sql` | new, read-only, the live matrix |
| `src/features/mfin/services/mfin-invoice.gateway.test.ts` | 4 new tests — no audit field crosses the wire |

The migration alters no table. Its preflight refuses if any audit column is
missing, if any is not `uuid`, if any has acquired a `DEFAULT`, or if either
function is absent or has a different signature. Its closing assertions read the
installed bodies back out of the catalog and prove the stamping landed, the
payload allow-list still refuses an audit key, nothing references
`app_user.user_id`, and the column/nullability map, policy count and function
count are all unchanged.

The rollback says plainly that running it **re-introduces a live defect**, and
it touches no row: lines stamped while the fix was in place keep their actor,
because blanking them would destroy a true audit trail to restore a broken one.

---

## 5. Do the AP and settlement RPCs have the same defect?

| RPC | Table | `created_by` | `updated_by` | `created_at` | `updated_at` |
|---|---|---|---|---|---|
| `fn_mfin_create_ar_invoice` | `ar_invoice` | ✅ | ✅ | ✅ | ✅ |
| `fn_mfin_create_ar_invoice` | `ar_invoice_line` | **❌ → fixed** | **❌ → fixed** | **❌ → fixed** | **❌ → fixed** |
| `fn_mfin_create_ap_invoice` | `ap_invoice` | ✅ | ✅ | ✅ | ✅ |
| `fn_mfin_create_ap_invoice` | `ap_invoice_line` | **❌ → fixed** | **❌ → fixed** | **❌ → fixed** | **❌ → fixed** |
| `fn_mfin_create_receipt` | `receipt` | ✅ | ✅ | ✅ | ✅ |
| `fn_mfin_create_payment` | `payment` | ✅ | ✅ | ✅ | ✅ |
| `fn_mfin_allocate_receipt` | `receipt_allocation` | ✅ | ✅ | ✅ | ✅ |
| `fn_mfin_allocate_payment` | `payment_allocation` | ✅ | ✅ | ✅ | ✅ |
| `fn_mfin_update_ar_invoice` | `ar_invoice` | n/a | ✅ | n/a | ✅ |
| `fn_mfin_update_ap_invoice` | `ap_invoice` | n/a | ✅ | n/a | ✅ |

**AP has the identical defect** — same shape, same two omitted pairs, proved in
the harness by the AP twin failing with the same 23502 on `ap_invoice_line`. It
is fixed in the same migration.

**The settlement RPCs do not**, and the reason is instructive: their fixture
(`settlement_write_contract_fixture.sql`) declares `created_by uuid not null`
and `updated_by uuid not null` on all four of `receipt`, `payment`,
`receipt_allocation` and `payment_allocation`. Their harness has been
exercising the audit contract against a correct shape all along. The invoice
harness never could.

No unrelated change was made. `supabase/audits/invoice_audit_matrix.sql`
reproduces this table from the live database in one read.

---

## 6. Atomicity and numbering — what the failed live attempt left behind

A PostgreSQL function invoked through one RPC call runs in one transaction. The
exception propagates and the whole statement rolls back. Measured, not reasoned
— with only the pre-fix migration applied:

| | expected | measured |
|---|---|---|
| orphan `ar_invoice` rows | 0 | **0** |
| orphan `ar_invoice_line` rows | 0 | **0** |
| orphan `ap_invoice` rows | 0 | **0** |
| `document_sequence.next_number` | unchanged | **unchanged** |

**The number was not consumed**, and the reason is specific:
`fn_mfin_issue_document_number` is a plain `UPDATE … RETURNING` in the caller's
own transaction — no sequence object, no autonomous transaction, no dblink — so
an aborted caller gives the number back. Your live sequence still reading
`next_number = 1` is that property showing.

The same is proved for a failure that happens **after** a line has been written:
a two-line payload whose *second* line is invalid leaves 0 headers, 0 lines and
an unchanged sequence. (A payload that failed on line 1 would leave the header
unwritten by accident rather than by rollback, and would prove nothing.)

---

## 7. Tests and counterfactuals

### Database-level tests

**`invoice_write_contract_test.sql` section 14 — 13 new checks** (suite 63 → 76,
all green): header `created_by` and `updated_by` = `auth.uid()`; the invoice
really has two lines to check; **every** line's `created_by`, `updated_by`,
`created_at`, `updated_at`; every line's actor equals its header's; the AP twin
identically; a different caller recorded as a different actor; a client-supplied
`createdBy` refused in the header and refused on a line; no spoofed actor in any
row; an unauthenticated caller refused with no financial row written.

Two of those are worth naming:

- **Counted, not sampled.** `(select created_by … limit 1)` passes when the
  first line is stamped and the second is not — exactly what a loop that stamps
  only before its first iteration produces.
- **Asserted on the value, never on `IS NOT NULL`.** A NOT NULL check passes for
  a row stamped with the definer or the table owner, which is the failure that
  matters once the 23502 is gone.

**`invoice_line_audit_verify.sh` — 49 checks**, all passing:

| § | What it proves |
|---|---|
| 1 | **Pre-fix reproduction**: the live 23502 naming `ar_invoice_line.created_by`, the AP twin failing identically, 0 rows left behind, the number not consumed |
| 2 | Apply; the same payload succeeds; header and every line stamped; the line actor equals the header actor; **Bob's invoice records Bob** |
| 3 | **Atomicity**: failure at line 2 leaves 0 headers, 0 lines, unchanged sequence |
| 4 | Spoofing refused in header and line; unauthenticated refused, no row, no number |
| 5 | Idempotency |
| 6 | Rollback reverses it, touches no stamped row, leaves the header stamping (which belongs to the earlier migration); re-runnable; full cycle |
| 7 | The migration **refuses** a missing audit column (naming it), a `DEFAULT` on `created_by`, and a `bigint` `created_by` |
| 8 | The six counterfactuals below |

### Counterfactuals

Each is probed twice, because the two probes ask different questions: does the
**migration** refuse it, and do the **tests** fail once the broken function is
installed anyway (guards stripped)?

| | mutation | migration | tests |
|---|---|---|---|
| CF1 | remove line `created_by` | REFUSED | create fails on `created_by` ✅ |
| CF2 | remove line `updated_by` | REFUSED | create fails on `updated_by` ✅ |
| CF3 | use `app_user.user_id` as the actor | applied | create refused (type error) ✅ |
| CF4 | accept the actor from client JSON | REFUSED | **the spoofed uuid IS stored** ✅ |
| CF5 | swallow line failures so the header survives | applied | **an orphan header exists** ✅ |
| CF6 | remove line stamping, then run the suite | — | the behaviour suite FAILS ✅ |

CF1 and CF2 are separate on purpose: a 23502 names only the first offending
column, so a fix that stamps one and forgets the other produces a *different*
error, which without CF2 would read as "still broken, same defect".

CF4 is the only mutation that produces no error at all — it simply stores the
caller's choice of author on a financial row. That is why the payload allow-list
must *refuse* unknown keys rather than ignore them.

### Frontend tests

4 new in `mfin-invoice.gateway.test.ts`: the AR and AP payloads name no audit
field in any of fourteen spellings (scanned over the serialized payload, not
over `Object.keys`, so a key nested in a line is visible); a `createdBy`
smuggled onto the header object is dropped by the fixed allow-list builder; the
same for a line. Counterfactual: widening `arHeader()` to forward `createdBy`
fails that test.

### Harness bugs found by running it

Five, each one a check that had reported PASS against something it was not
measuring — recorded in the files as `(Measured: it did.)`:

1. `contains … "ERROR"` passes on the string `NO-ERROR`, so two spoof checks
   passed against an invoice that was created successfully.
2. A bash parameter expansion over an escaped-quote-heavy payload silently
   matches nothing, and the probe then runs the *good* payload. Payloads are now
   written out in full.
3. Swapping only the legal entity in Beta's payload leaves Alpha's customer in
   it; the tenant assert refuses it and the result reads as "Bob cannot create
   invoices".
4. An unanchored `sed` strips `created_by` from the header column list too,
   producing "INSERT has more expressions than target columns" — a syntax
   complaint about the harness, not the 23502 being reproduced.
5. Four counterfactuals reported "SETUP failed" because the migration's own
   PART 4 assertions caught the mutation — which looks like a broken harness and
   is actually a working migration.

### Suites run

`invoice_write_contract_verify.sh` (76 behaviour + 50 harness checks) ·
`invoice_line_audit_verify.sh` (49) · `settlement_write_contract_verify.sh` ·
full Vitest **1293 passed / 56 files** · `tsc -b` · `npm run build` · eslint —
all green.

---

## 8. Status

| Artifact | State |
|---|---|
| Migration + rollback | **Written, proved against PostgreSQL 16, NOT APPLIED** |
| Fixture, behaviour suite, both harnesses | Updated/new, run, all green |
| Frontend | No behaviour change — payload unchanged, 4 tests added to keep it that way |
| Live acceptance (raise an invoice in the browser) | **NOT PERFORMED** — requires the migration to be applied first |

Two operator steps: run `supabase/audits/invoice_audit_matrix.sql` to confirm
the live shape matches what the preflight expects, then apply
`20260919100000_mfin_invoice_line_audit_stamping.sql`.
