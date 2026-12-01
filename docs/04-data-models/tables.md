# Tables — DTS-DEV-Books (generated)

Source of each table: `live-structure-snapshot` (structure-only dump of the live schema, most reliable), `migration` (tracked history) or `proposal` (unapplied). Column lists are the last definition seen. Tables created outside tracked migrations and absent from the snapshot are NOT listed — see the README's Known gaps. Verify against DEV before relying on a column.

## `mfin.account`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `chart_of_accounts_id` | "uuid" | no |  |  |
| `parent_account_id` | "uuid" | yes |  |  |
| `account_code` | "public"."citext" | no |  |  |
| `account_name` | "text" | no |  |  |
| `account_type_code` | "text" | no |  |  |
| `normal_balance_code` | "text" | no |  |  |
| `allow_posting` | boolean | no | false |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |
| `control_account` | boolean | no | false |  |
| `allow_manual_posting` | boolean | no | true |  |
| `customer_required` | boolean | no | false |  |
| `vendor_required` | boolean | no | false |  |
| `project_required` | boolean | no | false |  |
| `department_required` | boolean | no | false |  |
| `resource_required` | boolean | no | false |  |
| `tax_code_required` | boolean | no | false |  |
| `reconciliation_required` | boolean | no | false |  |

Constraints:
- `CONSTRAINT "account_posting_semantics_chk" CHECK ((("allow_posting" OR (NOT "allow_manual_posting")) AND ((NOT "control_account") OR "allow_posting") AND ((NOT "control_account") OR (NOT "allow_manual_posting"))))`
- `account_id_chart_of_accounts_id_key: UNIQUE ("id", "chart_of_accounts_id")`
- `account_pkey: PRIMARY KEY ("id")`
- `fk_account_chart_of_accounts_id: FOREIGN KEY ("chart_of_accounts_id") REFERENCES "mfin"."chart_of_accounts"("id")`
- `fk_account_parent_account_id: FOREIGN KEY ("parent_account_id") REFERENCES "mfin"."account"("id")`

## `mfin.account_crosswalk`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `accounting_book_id` | uuid | no |  | mfin.accounting_book(id) |
| `source_code` | text | no |  |  |
| `source_name` | text | yes |  |  |
| `status` | text | no |  |  |
| `account_id` | uuid | yes |  | mfin.account(id) |
| `note` | text | yes |  |  |
| `version` | integer | no | 1 |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |

Constraints:
- `constraint chk_mfin_account_crosswalk_mapped check ((status = 'MAPPED') = (account_id is not null))`

## `mfin.account_period_balance`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `accounting_book_id` | "uuid" | no |  |  |
| `accounting_period_id` | "uuid" | no |  |  |
| `account_id` | "uuid" | no |  |  |
| `opening_balance` | numeric(19,4) | no | 0 |  |
| `period_debit` | numeric(19,4) | no | 0 |  |
| `period_credit` | numeric(19,4) | no | 0 |  |
| `closing_balance` | numeric(19,4) | no | 0 |  |
| `calculated_at` | timestamp with time zone | no | "now"() |  |

Constraints:
- `account_period_balance_pkey: PRIMARY KEY ("id")`
- `fk_account_period_balance_account_id: FOREIGN KEY ("account_id") REFERENCES "mfin"."account"("id")`
- `fk_account_period_balance_accounting_book_id: FOREIGN KEY ("accounting_book_id") REFERENCES "mfin"."accounting_book"("id")`
- `fk_account_period_balance_accounting_period_id: FOREIGN KEY ("accounting_period_id") REFERENCES "mfin"."accounting_period"("id")`
- `fk_account_period_balance_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.accounting_book`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `book_code` | "public"."citext" | no |  |  |
| `book_name` | "text" | no |  |  |
| `book_type` | "text" | no |  |  |
| `functional_currency_code` | character(3) | no |  |  |
| `fiscal_calendar_id` | "uuid" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `accounting_book_pkey: PRIMARY KEY ("id")`
- `fk_accounting_book_fiscal_calendar_id: FOREIGN KEY ("fiscal_calendar_id") REFERENCES "mfin"."fiscal_calendar"("id")`
- `fk_accounting_book_functional_currency_code: FOREIGN KEY ("functional_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_accounting_book_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_accounting_book_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.accounting_period`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `fiscal_year_id` | "uuid" | no |  |  |
| `period_number` | integer | no |  |  |
| `period_name` | "text" | no |  |  |
| `start_date` | "date" | no |  |  |
| `end_date` | "date" | no |  |  |
| `status_code` | "text" | yes |  |  |
| `opened_at` | timestamp with time zone | yes |  |  |
| `closed_at` | timestamp with time zone | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `accounting_period_pkey: PRIMARY KEY ("id")`
- `fk_accounting_period_fiscal_year_id: FOREIGN KEY ("fiscal_year_id") REFERENCES "mfin"."fiscal_year"("id")`

## `mfin.ap_credit_note`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `legal_entity_id` | uuid | no |  | mfin.legal_entity(id) |
| `accounting_book_id` | uuid | no |  | mfin.accounting_book(id) |
| `accounting_period_id` | uuid | no |  | mfin.accounting_period(id) |
| `vendor_id` | uuid | no |  | mfin.vendor(id) |
| `ap_invoice_id` | uuid | no |  | mfin.ap_invoice(id) |
| `credit_note_number` | text | no |  |  |
| `vendor_credit_reference` | text | yes |  |  |
| `credit_date` | date | no |  |  |
| `reason` | text | no |  |  |
| `transaction_currency_code` | character(3) | no |  | mfin.currency(currency_code) |
| `functional_currency_code` | character(3) | no |  | mfin.currency(currency_code) |
| `exchange_rate` | numeric | no | 1 |  |
| `subtotal_txn_amount` | numeric | no | 0 |  |
| `tax_txn_amount` | numeric | no | 0 |  |
| `total_txn_amount` | numeric | no | 0 |  |
| `total_func_amount` | numeric | no | 0 |  |
| `status_code` | text | no |  |  |
| `posted_journal_entry_id` | uuid | yes |  | mfin.journal_entry(id) |
| `reversal_journal_entry_id` | uuid | yes |  | mfin.journal_entry(id) |
| `voided_at` | timestamptz | yes |  |  |
| `voided_by` | uuid | yes |  |  |
| `void_reason` | text | yes |  |  |
| `status` | text | no | 'ACTIVE' |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |

Constraints:
- `constraint ap_credit_note_entity_number_uq unique (legal_entity_id, credit_note_number)`

## `mfin.ap_credit_note_line`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `ap_credit_note_id` | uuid | no |  | mfin.ap_credit_note(id) |
| `line_number` | integer | no |  |  |
| `description` | text | no |  |  |
| `amount` | numeric | no |  |  |
| `tax_amount` | numeric | no | 0 |  |
| `expense_or_asset_account_id` | uuid | no |  | mfin.account(id) |
| `project_id` | uuid | yes |  | mfin.project(id) |
| `status` | text | no | 'ACTIVE' |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |

## `mfin.ap_invoice`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `accounting_book_id` | "uuid" | no |  |  |
| `vendor_id` | "uuid" | no |  |  |
| `project_id` | "uuid" | yes |  |  |
| `vendor_invoice_number` | "public"."citext" | no |  |  |
| `internal_document_number` | "public"."citext" | no |  |  |
| `invoice_date` | "date" | no |  |  |
| `due_date` | "date" | no |  |  |
| `accounting_period_id` | "uuid" | no |  |  |
| `payment_term_id` | "uuid" | no |  |  |
| `transaction_currency_code` | character(3) | no |  |  |
| `functional_currency_code` | character(3) | no |  |  |
| `exchange_rate` | numeric(19,9) | no | 1 |  |
| `exchange_rate_date` | "date" | no |  |  |
| `exchange_rate_source` | "text" | no |  |  |
| `subtotal_txn_amount` | numeric(19,4) | no | 0 |  |
| `tax_txn_amount` | numeric(19,4) | no | 0 |  |
| `total_txn_amount` | numeric(19,4) | no | 0 |  |
| `total_func_amount` | numeric(19,4) | no | 0 |  |
| `paid_txn_amount` | numeric(19,4) | no | 0 |  |
| `outstanding_txn_amount` | numeric(19,4) | no | 0 |  |
| `match_status` | "text" | no |  |  |
| `approval_status` | "text" | no |  |  |
| `status_code` | "text" | no |  |  |
| `posted_journal_entry_id` | "uuid" | yes |  |  |
| `source_document_id` | "uuid" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `ap_invoice_pkey: PRIMARY KEY ("id")`
- `fk_ap_invoice_accounting_book_id: FOREIGN KEY ("accounting_book_id") REFERENCES "mfin"."accounting_book"("id")`
- `fk_ap_invoice_accounting_period_id: FOREIGN KEY ("accounting_period_id") REFERENCES "mfin"."accounting_period"("id")`
- `fk_ap_invoice_functional_currency_code: FOREIGN KEY ("functional_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_ap_invoice_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_ap_invoice_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_ap_invoice_payment_term_id: FOREIGN KEY ("payment_term_id") REFERENCES "mfin"."payment_term"("id")`
- `fk_ap_invoice_posted_journal_entry_id: FOREIGN KEY ("posted_journal_entry_id") REFERENCES "mfin"."journal_entry"("id")`
- `fk_ap_invoice_project_id: FOREIGN KEY ("project_id") REFERENCES "mfin"."project"("id")`
- `fk_ap_invoice_source_document_id: FOREIGN KEY ("source_document_id") REFERENCES "mfin"."document"("id")`
- `fk_ap_invoice_transaction_currency_code: FOREIGN KEY ("transaction_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_ap_invoice_vendor_id: FOREIGN KEY ("vendor_id") REFERENCES "mfin"."vendor"("id")`

## `mfin.ap_invoice_line`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `ap_invoice_id` | "uuid" | no |  |  |
| `line_number` | integer | no |  |  |
| `description` | "text" | no |  |  |
| `quantity` | numeric(19,6) | no |  |  |
| `unit_price` | numeric(19,4) | no |  |  |
| `line_amount` | numeric(19,4) | no |  |  |
| `project_id` | "uuid" | no |  |  |
| `line_purpose` | "text" | yes |  |  |
| `expense_or_asset_account_id` | "uuid" | no |  |  |
| `tax_category_id` | "uuid" | yes |  |  |
| `tax_rate_id` | "uuid" | yes |  |  |
| `tax_amount` | numeric(19,4) | no | 0 |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `ap_invoice_line_pkey: PRIMARY KEY ("id")`
- `fk_ap_invoice_line_ap_invoice_id: FOREIGN KEY ("ap_invoice_id") REFERENCES "mfin"."ap_invoice"("id")`
- `fk_ap_invoice_line_expense_or_asset_account_id: FOREIGN KEY ("expense_or_asset_account_id") REFERENCES "mfin"."account"("id")`
- `fk_ap_invoice_line_project_id: FOREIGN KEY ("project_id") REFERENCES "mfin"."project"("id")`
- `fk_ap_invoice_line_tax_category_id: FOREIGN KEY ("tax_category_id") REFERENCES "mfin"."tax_category"("id")`
- `fk_ap_invoice_line_tax_rate_id: FOREIGN KEY ("tax_rate_id") REFERENCES "mfin"."tax_rate"("id")`

## `mfin.ar_credit_note`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `legal_entity_id` | uuid | no |  | mfin.legal_entity(id) |
| `accounting_book_id` | uuid | no |  | mfin.accounting_book(id) |
| `accounting_period_id` | uuid | no |  | mfin.accounting_period(id) |
| `customer_id` | uuid | no |  | mfin.customer(id) |
| `ar_invoice_id` | uuid | no |  | mfin.ar_invoice(id) |
| `credit_note_number` | text | no |  |  |
| `credit_date` | date | no |  |  |
| `reason` | text | no |  |  |
| `transaction_currency_code` | character(3) | no |  | mfin.currency(currency_code) |
| `functional_currency_code` | character(3) | no |  | mfin.currency(currency_code) |
| `exchange_rate` | numeric | no | 1 |  |
| `subtotal_txn_amount` | numeric | no | 0 |  |
| `tax_txn_amount` | numeric | no | 0 |  |
| `total_txn_amount` | numeric | no | 0 |  |
| `total_func_amount` | numeric | no | 0 |  |
| `status_code` | text | no |  |  |
| `posted_journal_entry_id` | uuid | yes |  | mfin.journal_entry(id) |
| `reversal_journal_entry_id` | uuid | yes |  | mfin.journal_entry(id) |
| `voided_at` | timestamptz | yes |  |  |
| `voided_by` | uuid | yes |  |  |
| `void_reason` | text | yes |  |  |
| `status` | text | no | 'ACTIVE' |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |

Constraints:
- `constraint ar_credit_note_entity_number_uq unique (legal_entity_id, credit_note_number)`

## `mfin.ar_credit_note_line`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `ar_credit_note_id` | uuid | no |  | mfin.ar_credit_note(id) |
| `line_number` | integer | no |  |  |
| `description` | text | no |  |  |
| `amount` | numeric | no |  |  |
| `tax_amount` | numeric | no | 0 |  |
| `revenue_account_id` | uuid | no |  | mfin.account(id) |
| `project_id` | uuid | yes |  | mfin.project(id) |
| `status` | text | no | 'ACTIVE' |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |

## `mfin.ar_invoice`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `accounting_book_id` | "uuid" | no |  |  |
| `customer_id` | "uuid" | no |  |  |
| `project_id` | "uuid" | yes |  |  |
| `invoice_number` | "public"."citext" | no |  |  |
| `invoice_date` | "date" | no |  |  |
| `due_date` | "date" | no |  |  |
| `accounting_period_id` | "uuid" | no |  |  |
| `payment_term_id` | "uuid" | no |  |  |
| `transaction_currency_code` | character(3) | no |  |  |
| `functional_currency_code` | character(3) | no |  |  |
| `exchange_rate` | numeric(19,9) | no | 1 |  |
| `exchange_rate_date` | "date" | no |  |  |
| `exchange_rate_source` | "text" | no |  |  |
| `subtotal_txn_amount` | numeric(19,4) | no | 0 |  |
| `tax_txn_amount` | numeric(19,4) | no | 0 |  |
| `total_txn_amount` | numeric(19,4) | no | 0 |  |
| `total_func_amount` | numeric(19,4) | no | 0 |  |
| `paid_txn_amount` | numeric(19,4) | no | 0 |  |
| `outstanding_txn_amount` | numeric(19,4) | no | 0 |  |
| `status_code` | "text" | no |  |  |
| `posted_journal_entry_id` | "uuid" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `ar_invoice_pkey: PRIMARY KEY ("id")`
- `fk_ar_invoice_accounting_book_id: FOREIGN KEY ("accounting_book_id") REFERENCES "mfin"."accounting_book"("id")`
- `fk_ar_invoice_accounting_period_id: FOREIGN KEY ("accounting_period_id") REFERENCES "mfin"."accounting_period"("id")`
- `fk_ar_invoice_customer_id: FOREIGN KEY ("customer_id") REFERENCES "mfin"."customer"("id")`
- `fk_ar_invoice_functional_currency_code: FOREIGN KEY ("functional_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_ar_invoice_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_ar_invoice_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_ar_invoice_payment_term_id: FOREIGN KEY ("payment_term_id") REFERENCES "mfin"."payment_term"("id")`
- `fk_ar_invoice_posted_journal_entry_id: FOREIGN KEY ("posted_journal_entry_id") REFERENCES "mfin"."journal_entry"("id")`
- `fk_ar_invoice_project_id: FOREIGN KEY ("project_id") REFERENCES "mfin"."project"("id")`
- `fk_ar_invoice_transaction_currency_code: FOREIGN KEY ("transaction_currency_code") REFERENCES "mfin"."currency"("currency_code")`

## `mfin.ar_invoice_line`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `ar_invoice_id` | "uuid" | no |  |  |
| `line_number` | integer | no |  |  |
| `description` | "text" | no |  |  |
| `quantity` | numeric(19,6) | no |  |  |
| `unit_price` | numeric(19,4) | no |  |  |
| `line_amount` | numeric(19,4) | no |  |  |
| `project_id` | "uuid" | no |  |  |
| `revenue_account_id` | "uuid" | no |  |  |
| `tax_category_id` | "uuid" | yes |  |  |
| `tax_rate_id` | "uuid" | yes |  |  |
| `tax_amount` | numeric(19,4) | no | 0 |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `ar_invoice_line_pkey: PRIMARY KEY ("id")`
- `fk_ar_invoice_line_ar_invoice_id: FOREIGN KEY ("ar_invoice_id") REFERENCES "mfin"."ar_invoice"("id")`
- `fk_ar_invoice_line_project_id: FOREIGN KEY ("project_id") REFERENCES "mfin"."project"("id")`
- `fk_ar_invoice_line_revenue_account_id: FOREIGN KEY ("revenue_account_id") REFERENCES "mfin"."account"("id")`
- `fk_ar_invoice_line_tax_category_id: FOREIGN KEY ("tax_category_id") REFERENCES "mfin"."tax_category"("id")`
- `fk_ar_invoice_line_tax_rate_id: FOREIGN KEY ("tax_rate_id") REFERENCES "mfin"."tax_rate"("id")`

## `mfin.audit_event`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  |  |
| `event_type` | text | no |  |  |
| `entity_type` | text | no |  |  |
| `entity_id` | uuid | yes |  |  |
| `actor` | uuid | yes |  |  |
| `occurred_at` | timestamptz | no | now() |  |
| `detail` | jsonb | no | '{}'::jsonb |  |

## `mfin.bank_reconciliation`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `legal_entity_id` | uuid | no |  |  |
| `accounting_book_id` | uuid | no |  | mfin.accounting_book(id) |
| `bank_account_id` | uuid | no |  | mfin.bank_account(id) |
| `statement_id` | uuid | no |  | mfin.bank_statement(id) |
| `period_start` | date | no |  |  |
| `period_end` | date | no |  |  |
| `status` | text | no | 'DRAFT' |  |
| `statement_opening` | numeric | no |  |  |
| `statement_closing` | numeric | no |  |  |
| `gl_closing` | numeric | yes |  |  |
| `unmatched_gl_total` | numeric | yes |  |  |
| `unmatched_bank_total` | numeric | yes |  |  |
| `difference` | numeric | yes |  |  |
| `auto_confirm_level` | text | no | 'HIGH_ONLY' |  |
| `prior_reconciliation_id` | uuid | yes |  | mfin.bank_reconciliation(id) |
| `corrects_reconciliation_id` | uuid | yes |  | mfin.bank_reconciliation(id) |
| `prepared_by` | uuid | no |  |  |
| `submitted_by` | uuid | yes |  |  |
| `submitted_at` | timestamptz | yes |  |  |
| `approved_by` | uuid | yes |  |  |
| `approved_at` | timestamptz | yes |  |  |
| `rejected_by` | uuid | yes |  |  |
| `rejected_at` | timestamptz | yes |  |  |
| `rejection_note` | text | yes |  |  |
| `version` | int | no | 1 |  |
| `snapshot` | jsonb | yes |  |  |
| `snapshot_sha256` | text | yes |  |  |
| `notes` | text | yes |  |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | yes |  |  |

Constraints:
- `constraint chk_mfin_bank_reconciliation_period check (period_end >= period_start)`
- `constraint chk_mfin_bank_reconciliation_approver_distinct check ( status <> 'APPROVED' or (approved_by is distinct from submitted_by and approved_by is distinct from prepared_by) )`
- `constraint chk_mfin_bank_reconciliation_approved_requires_snapshot check ( status <> 'APPROVED' or snapshot_sha256 is not null )`
- `constraint chk_mfin_bank_reconciliation_rejected_requires_note check ( rejected_by is null or coalesce(btrim(rejection_note), '') <> '' )`

## `mfin.bank_reconciliation_adjustment`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `reconciliation_id` | uuid | no |  | mfin.bank_reconciliation(id) |
| `statement_line_id` | uuid | yes |  | mfin.bank_statement_line(id) |
| `journal_entry_id` | uuid | no |  | mfin.journal_entry(id) |
| `description` | text | no |  |  |
| `amount` | numeric | no |  |  |
| `status` | text | no | 'PENDING' |  |
| `raised_by` | uuid | no |  |  |
| `approved_by` | uuid | yes |  |  |
| `approved_at` | timestamptz | yes |  |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | yes |  |  |

Constraints:
- `constraint chk_mfin_recon_adjustment_description check (coalesce(btrim(description), '') <> '')`
- `constraint chk_mfin_recon_adjustment_approved_requires_approver check ( status <> 'APPROVED' or approved_by is not null )`

## `mfin.bank_reconciliation_event`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `reconciliation_id` | uuid | no |  | mfin.bank_reconciliation(id) |
| `action` | text | no |  |  |
| `actor` | uuid | no |  |  |
| `at` | timestamptz | no | now() |  |
| `payload` | jsonb | no | '{}'::jsonb |  |
| `correlation_id` | uuid | yes |  |  |

Constraints:
- `constraint chk_mfin_recon_event_action check (coalesce(btrim(action), '') <> '')`

## `mfin.bank_reconciliation_match`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `reconciliation_id` | uuid | no |  | mfin.bank_reconciliation(id) |
| `statement_line_id` | uuid | no |  | mfin.bank_statement_line(id) |
| `gl_line_id` | uuid | yes |  | mfin.journal_entry_line(id) |
| `source_type` | text | yes |  |  |
| `source_id` | uuid | yes |  |  |
| `method` | text | no |  |  |
| `rule_code` | text | no |  |  |
| `confidence` | text | no |  |  |
| `status` | text | no | 'SUGGESTED' |  |
| `disposition` | text | yes |  |  |
| `exception_note` | text | yes |  |  |
| `assigned_to` | uuid | yes |  |  |
| `confirmed_by` | uuid | yes |  |  |
| `confirmed_at` | timestamptz | yes |  |  |
| `statement_amount` | numeric | no |  |  |
| `gl_amount` | numeric | yes |  |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | yes |  |  |

Constraints:
- `constraint chk_mfin_recon_match_confirmed_requires_gl check ( status <> 'CONFIRMED' or (gl_line_id is not null and statement_amount = gl_amount) )`
- `constraint chk_mfin_recon_match_exception_requires_disposition check ( status <> 'EXCEPTION' or (disposition is not null and coalesce(btrim(exception_note), '') <> '') )`
- `constraint chk_mfin_recon_match_disposition_only_on_exception check ( disposition is null or status = 'EXCEPTION' )`

## `mfin.bank_reconciliation_prestart_item`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `reconciliation_id` | uuid | no |  | mfin.bank_reconciliation(id) |
| `bank_account_id` | uuid | no |  | mfin.bank_account(id) |
| `item_date` | date | no |  |  |
| `amount` | numeric | no |  |  |
| `reference` | text | yes |  |  |
| `note` | text | no |  |  |
| `status` | text | no | 'ACTIVE' |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | yes |  |  |

## `mfin.business_error`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `error_code` (PK) | text | no |  |  |
| `area` | text | no |  |  |
| `message` | text | no |  |  |
| `corrective_action` | text | yes |  |  |
| `sqlstate_code` | char(5) | no | 'P0001' |  |
| `severity` | text | no | 'ERROR' |  |
| `status` | boolean | no | true |  |
| `created_at` | timestamptz | no | now() |  |
| `updated_at` | timestamptz | no | now() |  |
| `created_by` | uuid | yes |  |  |
| `updated_by` | uuid | yes |  |  |

## `mfin.chart_of_accounts`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `coa_code` | "public"."citext" | no |  |  |
| `coa_name` | "text" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `chart_of_accounts_pkey: PRIMARY KEY ("id")`
- `fk_chart_of_accounts_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_chart_of_accounts_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.code_list`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `list_code` | "public"."citext" | no |  |  |
| `list_name` | "text" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `code_list_pkey: PRIMARY KEY ("id")`

## `mfin.code_value`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `code_list_id` | "uuid" | no |  |  |
| `organization_id` | bigint | no |  |  |
| `value_code` | "public"."citext" | no |  |  |
| `value_label` | "text" | no |  |  |
| `display_order` | integer | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |
| `country_id` | bigint | yes |  |  |

Constraints:
- `code_value_pkey: PRIMARY KEY ("id")`
- `fk_code_value_code_list_id: FOREIGN KEY ("code_list_id") REFERENCES "mfin"."code_list"("id")`
- `fk_code_value_country_id: FOREIGN KEY ("country_id") REFERENCES "core"."country"("country_id")`
- `fk_code_value_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.currency`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `currency_code` (PK) | character(3) | no |  |  |
| `currency_name` | "text" | no |  |  |
| `currency_symbol` | "text" | no |  |  |
| `decimal_places` | integer | no | 2 |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `currency_pkey: PRIMARY KEY ("currency_code")`

## `mfin.customer`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `customer_code` | "public"."citext" | no |  |  |
| `customer_name` | "text" | no |  |  |
| `tax_identifier` | "text" | yes |  |  |
| `default_currency_code` | character(3) | no |  |  |
| `payment_term_id` | "uuid" | no |  |  |
| `receivable_account_id` | "uuid" | no |  |  |
| `bank_name` | "text" | yes |  |  |
| `bank_account_last4` | "text" | yes |  |  |
| `billing_email` | "public"."citext" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |
| `customer_description` | "text" | yes |  |  |
| `address_line_1` | "text" | yes |  |  |
| `address_line_2` | "text" | yes |  |  |
| `country_id` | bigint | yes |  |  |
| `state_id` | bigint | yes |  |  |
| `city_id` | bigint | yes |  |  |
| `postal_code` | character varying(32) | yes |  |  |
| `image_url` | "text" | yes |  |  |
| `website_url` | "text" | yes |  |  |
| `primary_contact_name` | "text" | yes |  |  |
| `primary_contact_email` | "public"."citext" | yes |  |  |
| `primary_contact_phone` | character varying(50) | yes |  |  |
| `primary_contact_mobile` | character varying(50) | yes |  |  |
| `fax_number` | character varying(50) | yes |  |  |
| `legal_name` | "text" | yes |  |  |

Constraints:
- `customer_pkey: PRIMARY KEY ("id")`
- `customer_city_fk: FOREIGN KEY ("city_id") REFERENCES "core"."city"("city_id") ON UPDATE RESTRICT ON DELETE RESTRICT`
- `customer_country_fk: FOREIGN KEY ("country_id") REFERENCES "core"."country"("country_id") ON UPDATE RESTRICT ON DELETE RESTRICT`
- `customer_state_fk: FOREIGN KEY ("state_id") REFERENCES "core"."state"("state_id") ON UPDATE RESTRICT ON DELETE RESTRICT`
- `fk_customer_default_currency_code: FOREIGN KEY ("default_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_customer_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_customer_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_customer_payment_term_id: FOREIGN KEY ("payment_term_id") REFERENCES "mfin"."payment_term"("id")`
- `fk_customer_receivable_account_id: FOREIGN KEY ("receivable_account_id") REFERENCES "mfin"."account"("id")`

## `mfin.document`

Source: live-structure-snapshot, migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `document_folder_id` | "uuid" | yes |  |  |
| `object_path` | "text" | no |  |  |
| `file_name` | "text" | no |  |  |
| `mime_type` | "text" | no |  |  |
| `file_size` | bigint | no |  |  |
| `checksum` | "text" | no |  |  |
| `document_type_code` | "text" | no |  |  |
| `document_date` | "date" | yes |  |  |
| `uploaded_by` | "uuid" | no |  |  |
| `uploaded_at` | timestamp with time zone | no | "now"() |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `document_pkey: PRIMARY KEY ("id")`
- `fk_document_document_folder_id: FOREIGN KEY ("document_folder_id") REFERENCES "mfin"."document_folder"("id")`
- `fk_document_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.document_folder`

Source: live-structure-snapshot, migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `parent_folder_id` | "uuid" | yes |  |  |
| `folder_name` | "text" | no |  |  |
| `folder_type_code` | "text" | no |  |  |
| `fiscal_year_id` | "uuid" | yes |  |  |
| `quarter_number` | integer | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `document_folder_pkey: PRIMARY KEY ("id")`
- `fk_document_folder_fiscal_year_id: FOREIGN KEY ("fiscal_year_id") REFERENCES "mfin"."fiscal_year"("id")`
- `fk_document_folder_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_document_folder_parent_folder_id: FOREIGN KEY ("parent_folder_id") REFERENCES "mfin"."document_folder"("id")`

## `mfin.document_link`

Source: live-structure-snapshot, migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `document_id` | "uuid" | no |  |  |
| `related_record_type` | "text" | no |  |  |
| `related_record_id` | "uuid" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `document_link_pkey: PRIMARY KEY ("id")`
- `fk_document_link_document_id: FOREIGN KEY ("document_id") REFERENCES "mfin"."document"("id")`

## `mfin.document_request`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `organization_id` | bigint | no |  |  |
| `rpc` | text | no |  |  |
| `request_id` | uuid | no |  |  |
| `requested_by` | uuid | no |  |  |
| `result` | jsonb | yes |  |  |
| `created_at` | timestamptz | no | now() |  |

Constraints:
- `primary key (organization_id, rpc, request_id)`

## `mfin.document_sequence`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `document_type_code` | "text" | no |  |  |
| `fiscal_year_id` | "uuid" | no |  |  |
| `prefix` | "text" | no |  |  |
| `suffix` | "text" | yes |  |  |
| `next_number` | bigint | no | 1 |  |
| `padding_length` | integer | no | 6 |  |
| `reset_frequency` | "text" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `document_sequence_pkey: PRIMARY KEY ("id")`
- `fk_document_sequence_fiscal_year_id: FOREIGN KEY ("fiscal_year_id") REFERENCES "mfin"."fiscal_year"("id")`
- `fk_document_sequence_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_document_sequence_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.fiscal_calendar`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `calendar_code` | "public"."citext" | no |  |  |
| `calendar_name` | "text" | no |  |  |
| `year_start_month` | integer | no |  |  |
| `year_start_day` | integer | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `fiscal_calendar_pkey: PRIMARY KEY ("id")`
- `fk_fiscal_calendar_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_fiscal_calendar_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.fiscal_year`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `fiscal_calendar_id` | "uuid" | no |  |  |
| `fiscal_year_name` | "public"."citext" | no |  |  |
| `start_date` | "date" | no |  |  |
| `end_date` | "date" | no |  |  |
| `status_code` | "text" | yes |  |  |
| `opened_at` | timestamp with time zone | yes |  |  |
| `closed_at` | timestamp with time zone | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `fiscal_year_pkey: PRIMARY KEY ("id")`
- `fk_fiscal_year_fiscal_calendar_id: FOREIGN KEY ("fiscal_calendar_id") REFERENCES "mfin"."fiscal_calendar"("id")`

## `mfin.fx_rate`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `fx_rate_id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `rate_date` | date | no |  |  |
| `from_currency` | char(3) | no |  |  |
| `to_currency` | char(3) | no |  |  |
| `rate` | numeric(18, 8) | no |  |  |
| `source` | text | no |  |  |
| `created_at` | timestamptz | no | now() |  |
| `updated_at` | timestamptz | no | now() |  |
| `created_by_auth_user_id` | uuid | yes |  |  |
| `updated_by_auth_user_id` | uuid | yes |  |  |

Constraints:
- `constraint fx_rate_pair_check check (from_currency <> to_currency)`
- `constraint fx_rate_unique unique (organization_id, rate_date, from_currency, to_currency)`

## `mfin.grant_status_ledger`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `change_code` | text | no |  |  |
| `role_interface_privilege_id` | bigint | no |  |  |
| `role_id` | bigint | no |  |  |
| `role_code` | text | no |  |  |
| `interface_id` | bigint | no |  |  |
| `interface_code` | text | no |  |  |
| `privilege_id` | bigint | no |  |  |
| `privilege_code` | text | no |  |  |
| `prior_status` | boolean | no |  |  |
| `prior_effect` | text | no |  |  |
| `new_status` | boolean | no |  |  |
| `changed_at` | timestamptz | no | now() |  |
| `changed_by` | text | no | current_user |  |

Constraints:
- `primary key (change_code, role_interface_privilege_id)`

## `mfin.import_job`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `entity_code` | text | no |  |  |
| `file_name` | text | yes |  |  |
| `status_code` | text | no |  |  |
| `total_rows` | integer | no | 0 |  |
| `created_rows` | integer | no | 0 |  |
| `rejected_rows` | integer | no | 0 |  |
| `failed_rows` | integer | no | 0 |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |

Constraints:
- `import_job_entity_code_check: CHECK (entity_code in ('customer','vendor','project','account','open-ar','open-ap'))`

## `mfin.import_mapping`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `import_type` | text | no |  |  |
| `mapping_name` | text | no |  |  |
| `based_on_preset_id` | uuid | yes |  | mfin.import_preset(id) |
| `mapping` | jsonb | no |  |  |
| `transforms` | jsonb | no | '{}'::jsonb |  |
| `version` | integer | no | 1 |  |
| `request_id` | uuid | yes |  |  |
| `status` | text | no | 'ACTIVE' |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |
| `deleted_at` | timestamptz | yes |  |  |
| `deleted_by` | uuid | yes |  |  |
| `delete_reason` | text | yes |  |  |

Constraints:
- `constraint chk_mfin_import_mapping_soft_delete check ( (status = 'ACTIVE' and deleted_at is null and deleted_by is null and delete_reason is null) or (status = 'DELETED' and deleted_at is not null and deleted_by is not null))`
- `import_mapping_import_type_check: CHECK (import_type in ('customer', 'vendor', 'project', 'account', 'open-ar', 'open-ap', 'opening-tb'))`

## `mfin.import_preset`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `preset_code` | text | no |  |  |
| `source_system` | text | no |  |  |
| `import_type` | text | no |  |  |
| `name` | text | no |  |  |
| `description` | text | yes |  |  |
| `confidence` | text | no | 'COMMUNITY' |  |
| `file_formats` | text[] | no | array['CSV' |  |
| `mapping` | jsonb | no |  |  |
| `transforms` | jsonb | no | '{}'::jsonb |  |
| `status` | text | no | 'ACTIVE' |  |
| `created_at` | timestamptz | no | now() |  |
| `updated_at` | timestamptz | no | now() |  |

Constraints:
- `import_preset_import_type_check: CHECK (import_type in ('customer', 'vendor', 'project', 'account', 'open-ar', 'open-ap', 'opening-tb'))`

## `mfin.import_row`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `import_job_id` | uuid | no |  | mfin.import_job(id) |
| `row_number` | integer | no |  |  |
| `row_key` | text | yes |  |  |
| `status_code` | text | no |  |  |
| `issues` | jsonb | no | '[]'::jsonb |  |
| `created_record_id` | uuid | yes |  |  |
| `payload` | jsonb | no | '{}'::jsonb |  |

## `mfin.import_stage_job`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `import_type` | text | no |  |  |
| `status` | text | no | 'STAGED' |  |
| `file_name` | text | yes |  |  |
| `file_sha256` | text | yes |  |  |
| `content_sha256` | text | no |  |  |
| `request_id` | uuid | yes |  |  |
| `total_rows` | integer | no |  |  |
| `valid_rows` | integer | no |  |  |
| `rejected_rows` | integer | no |  |  |
| `staged_at` | timestamptz | no | now() |  |
| `staged_by` | uuid | no |  |  |
| `expires_at` | timestamptz | no |  |  |
| `committed_at` | timestamptz | yes |  |  |
| `committed_by` | uuid | yes |  |  |
| `import_job_id` | uuid | yes |  | mfin.import_job(id) |
| `commit_result` | jsonb | yes |  |  |
| `closed_at` | timestamptz | yes |  |  |
| `closed_by` | uuid | yes |  |  |
| `close_reason` | text | yes |  |  |
| `as_of_date` | date | yes |  |  |
| `accounting_book_id` | uuid | yes |  | mfin.accounting_book(id) |
| `origin` | text | no | 'IMPORT_CENTER' |  |
| `migration_run_id` | uuid | yes |  |  |
| `journal_entry_id` | uuid | yes |  | mfin.journal_entry(id) |

Constraints:
- `constraint chk_mfin_import_stage_job_state check ( (status = 'STAGED' and committed_at is null and closed_at is null) or (status = 'COMMITTED' and committed_at is not null and committed_by is not null and import_job_id is not null and commi`
- `import_stage_job_import_type_check: CHECK (import_type in ('customer', 'vendor', 'project', 'account', 'open-ar', 'open-ap', 'opening-tb'))`
- `chk_mfin_import_stage_job_tb_params: CHECK ((import_type = 'opening-tb') = (as_of_date is not null and accounting_book_id is not null))`
- `chk_mfin_import_stage_job_state: CHECK ( (status = 'STAGED' and committed_at is null and closed_at is null) or (status = 'COMMITTED' and committed_at is not null and committed_by is not null and commit_result is not null and (import_job_id `
- `fk_mfin_import_stage_job_migration_run: FOREIGN KEY (migration_run_id) references mfin.migration_run (id)`

## `mfin.import_stage_row`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `job_id` | uuid | no |  | mfin.import_stage_job(id) |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `row_number` | integer | no |  |  |
| `row_key` | text | yes |  |  |
| `payload` | jsonb | yes |  |  |
| `stage_status` | text | no |  |  |
| `stage_issues` | jsonb | no | '[]'::jsonb |  |
| `commit_status` | text | yes |  |  |
| `commit_issues` | jsonb | yes |  |  |
| `record_id` | uuid | yes |  |  |

Constraints:
- `constraint uq_mfin_import_stage_row unique (job_id, row_number)`

## `mfin.journal_entry`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `accounting_book_id` | "uuid" | no |  |  |
| `accounting_period_id` | "uuid" | no |  |  |
| `posting_batch_id` | "uuid" | yes |  |  |
| `journal_number` | "public"."citext" | no |  |  |
| `journal_date` | "date" | no |  |  |
| `source_module_code` | "text" | no |  |  |
| `source_document_type` | "text" | no |  |  |
| `source_document_id` | "uuid" | no |  |  |
| `description` | "text" | no |  |  |
| `transaction_currency_code` | character(3) | yes |  |  |
| `functional_currency_code` | character(3) | no |  |  |
| `exchange_rate` | numeric(19,9) | yes | 1 |  |
| `status_code` | "text" | no |  |  |
| `posted_at` | timestamp with time zone | yes |  |  |
| `reversal_journal_entry_id` | "uuid" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `journal_entry_pkey: PRIMARY KEY ("id")`
- `fk_journal_entry_accounting_book_id: FOREIGN KEY ("accounting_book_id") REFERENCES "mfin"."accounting_book"("id")`
- `fk_journal_entry_accounting_period_id: FOREIGN KEY ("accounting_period_id") REFERENCES "mfin"."accounting_period"("id")`
- `fk_journal_entry_functional_currency_code: FOREIGN KEY ("functional_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_journal_entry_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_journal_entry_posting_batch_id: FOREIGN KEY ("posting_batch_id") REFERENCES "mfin"."posting_batch"("id")`
- `fk_journal_entry_reversal_journal_entry_id: FOREIGN KEY ("reversal_journal_entry_id") REFERENCES "mfin"."journal_entry"("id")`
- `fk_journal_entry_transaction_currency_code: FOREIGN KEY ("transaction_currency_code") REFERENCES "mfin"."currency"("currency_code")`

## `mfin.journal_entry_line`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `journal_entry_id` | "uuid" | no |  |  |
| `line_number` | integer | no |  |  |
| `account_id` | "uuid" | no |  |  |
| `description` | "text" | no |  |  |
| `debit_amount` | numeric(19,4) | no | 0 |  |
| `credit_amount` | numeric(19,4) | no | 0 |  |
| `customer_id` | "uuid" | yes |  |  |
| `vendor_id` | "uuid" | yes |  |  |
| `project_id` | "uuid" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `journal_entry_line_pkey: PRIMARY KEY ("id")`
- `fk_journal_entry_line_account_id: FOREIGN KEY ("account_id") REFERENCES "mfin"."account"("id")`
- `fk_journal_entry_line_customer_id: FOREIGN KEY ("customer_id") REFERENCES "mfin"."customer"("id")`
- `fk_journal_entry_line_journal_entry_id: FOREIGN KEY ("journal_entry_id") REFERENCES "mfin"."journal_entry"("id")`
- `fk_journal_entry_line_project_id: FOREIGN KEY ("project_id") REFERENCES "mfin"."project"("id")`
- `fk_journal_entry_line_vendor_id: FOREIGN KEY ("vendor_id") REFERENCES "mfin"."vendor"("id")`

## `mfin.legal_entity`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `parent_legal_entity_id` | "uuid" | yes |  |  |
| `legal_entity_code` | "public"."citext" | no |  |  |
| `legal_name` | "text" | no |  |  |
| `registration_number` | "text" | yes |  |  |
| `tax_registration_number` | "text" | yes |  |  |
| `country_id` | bigint | no |  |  |
| `functional_currency_code` | character(3) | no |  |  |
| `incorporation_date` | "date" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `legal_entity_pkey: PRIMARY KEY ("id")`
- `fk_legal_entity_country_id: FOREIGN KEY ("country_id") REFERENCES "core"."country"("country_id")`
- `fk_legal_entity_functional_currency_code: FOREIGN KEY ("functional_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_legal_entity_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_legal_entity_parent_legal_entity_id: FOREIGN KEY ("parent_legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`

## `mfin.legal_entity_currency`

Source: live-structure-snapshot, migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `currency_code` | character(3) | no |  |  |
| `is_functional` | boolean | no | false |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `CONSTRAINT "legal_entity_currency_functional_active_chk" CHECK (((NOT "is_functional") OR ("status" = 'ACTIVE'::"text")))`
- `legal_entity_currency_key: UNIQUE ("legal_entity_id", "currency_code")`
- `legal_entity_currency_pkey: PRIMARY KEY ("id")`
- `fk_lec_currency: FOREIGN KEY ("currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_lec_legal_entity: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`

## `mfin.migration_acl_backup_20261109150000`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `function_signature` | text | no |  |  |
| `grantee` | text | no |  |  |
| `is_grantable` | boolean | no | false |  |
| `saved_at` | timestamptz | no | now() |  |

Constraints:
- `primary key (function_signature, grantee)`

## `mfin.migration_grant_ledger`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `migration_code` | text | no |  |  |
| `role_id` | bigint | no |  |  |
| `interface_id` | bigint | no |  |  |
| `privilege_id` | bigint | no |  |  |
| `inserted_at` | timestamptz | no | now() |  |

Constraints:
- `primary key (migration_code, role_id, interface_id, privilege_id)`

## `mfin.migration_run`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `accounting_book_id` | uuid | no |  | mfin.accounting_book(id) |
| `cutover_date` | date | no |  |  |
| `status` | text | no | 'IN_PROGRESS' |  |
| `source_tb_debits` | numeric(18,2) | yes |  |  |
| `source_tb_credits` | numeric(18,2) | yes |  |  |
| `source_ar_total` | numeric(18,2) | yes |  |  |
| `source_ap_total` | numeric(18,2) | yes |  |  |
| `source_tb_version` | integer | no | 0 |  |
| `version` | integer | no | 1 |  |
| `request_id` | uuid | yes |  |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |
| `completed_at` | timestamptz | yes |  |  |
| `completed_by` | uuid | yes |  |  |
| `completion_note` | text | yes |  |  |
| `completion_compare` | jsonb | yes |  |  |
| `signed_off_with_differences` | boolean | yes |  |  |
| `reopened_at` | timestamptz | yes |  |  |
| `reopened_by` | uuid | yes |  |  |
| `reopen_reason` | text | yes |  |  |
| `reopen_count` | integer | no | 0 |  |

Constraints:
- `migration_run_status_check: CHECK (status in ('IN_PROGRESS', 'COMPLETED')), add column completed_at timestamptz, add column completed_by uuid, add column completion_note text check (completion_note is null or length(completion_note) <= 2000`
- `chk_mfin_migration_run_completed: CHECK ( (status = 'COMPLETED') = (completed_at is not null and completed_by is not null and completion_compare is not null and signed_off_with_differences is not null))`

## `mfin.migration_source_tb_line`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `run_id` | uuid | no |  | mfin.migration_run(id) |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `tb_version` | integer | no |  |  |
| `line_number` | integer | no |  |  |
| `source_code` | text | no |  |  |
| `source_name` | text | yes |  |  |
| `debit` | numeric(18,2) | no | 0 |  |
| `credit` | numeric(18,2) | no | 0 |  |

Constraints:
- `constraint chk_mfin_migration_source_tb_line_side check (debit = 0 or credit = 0)`

## `mfin.operation_log`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  |  |
| `correlation_id` | uuid | no | gen_random_uuid() |  |
| `error_code` | text | no |  | mfin.business_error(error_code) |
| `context` | jsonb | no | '{}'::jsonb |  |
| `occurred_at` | timestamptz | no | now() |  |
| `actor` | uuid | yes |  |  |

## `mfin.payment`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `vendor_id` | "uuid" | no |  |  |
| `payment_number` | "public"."citext" | no |  |  |
| `payment_date` | "date" | no |  |  |
| `accounting_period_id` | "uuid" | no |  |  |
| `transaction_currency_code` | character(3) | no |  |  |
| `functional_currency_code` | character(3) | no |  |  |
| `exchange_rate` | numeric(19,9) | no | 1 |  |
| `exchange_rate_date` | "date" | no |  |  |
| `exchange_rate_source` | "text" | no |  |  |
| `transaction_amount` | numeric(19,4) | no | 0 |  |
| `functional_amount` | numeric(19,4) | no | 0 |  |
| `payment_method_code` | "text" | no |  |  |
| `bank_or_cash_account_id` | "uuid" | no |  |  |
| `reference_number` | "text" | yes |  |  |
| `status_code` | "text" | no |  |  |
| `posted_journal_entry_id` | "uuid" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |
| `accounting_book_id` | "uuid" | no |  |  |

Constraints:
- `CONSTRAINT "payment_amount_positive_ck" CHECK (("transaction_amount" > (0)::numeric))`
- `CONSTRAINT "payment_exchange_rate_positive_ck" CHECK (("exchange_rate" > (0)::numeric))`
- `CONSTRAINT "payment_func_amount_positive_ck" CHECK (("functional_amount" > (0)::numeric))`
- `payment_pkey: PRIMARY KEY ("id")`
- `fk_payment_accounting_period_id: FOREIGN KEY ("accounting_period_id") REFERENCES "mfin"."accounting_period"("id")`
- `fk_payment_bank_or_cash_account_id: FOREIGN KEY ("bank_or_cash_account_id") REFERENCES "mfin"."account"("id")`
- `fk_payment_functional_currency_code: FOREIGN KEY ("functional_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_payment_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_payment_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_payment_posted_journal_entry_id: FOREIGN KEY ("posted_journal_entry_id") REFERENCES "mfin"."journal_entry"("id")`
- `fk_payment_transaction_currency_code: FOREIGN KEY ("transaction_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_payment_vendor_id: FOREIGN KEY ("vendor_id") REFERENCES "mfin"."vendor"("id")`
- `payment_accounting_book_id_fkey: FOREIGN KEY ("accounting_book_id") REFERENCES "mfin"."accounting_book"("id")`

## `mfin.payment_allocation`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `payment_id` | "uuid" | no |  |  |
| `ap_invoice_id` | "uuid" | no |  |  |
| `allocated_txn_amount` | numeric(19,4) | no | 0 |  |
| `allocated_func_amount` | numeric(19,4) | no | 0 |  |
| `allocation_date` | "date" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `CONSTRAINT "payment_alloc_func_positive_ck" CHECK (("allocated_func_amount" > (0)::numeric))`
- `CONSTRAINT "payment_alloc_txn_positive_ck" CHECK (("allocated_txn_amount" > (0)::numeric))`
- `payment_allocation_pkey: PRIMARY KEY ("id")`
- `fk_payment_allocation_ap_invoice_id: FOREIGN KEY ("ap_invoice_id") REFERENCES "mfin"."ap_invoice"("id")`
- `fk_payment_allocation_payment_id: FOREIGN KEY ("payment_id") REFERENCES "mfin"."payment"("id")`

## `mfin.payment_term`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `term_code` | "public"."citext" | no |  |  |
| `term_name` | "text" | no |  |  |
| `due_days` | integer | no |  |  |
| `discount_days` | integer | yes |  |  |
| `discount_percent` | numeric(9,4) | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `payment_term_pkey: PRIMARY KEY ("id")`
- `fk_payment_term_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.period_status_event`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  | admin.organization(organization_id) |
| `accounting_period_id` | uuid | no |  | mfin.accounting_period(id) |
| `action_code` | text | no |  |  |
| `reason` | text | yes |  |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `fiscal_year_id` | uuid | yes |  | mfin.fiscal_year(id) |
| `from_status_code` | text | yes |  |  |
| `to_status_code` | text | yes |  |  |

Constraints:
- `period_status_event_exactly_one_target: CHECK ((accounting_period_id is not null) <> (fiscal_year_id is not null))`
- `period_status_event_action_code_check: CHECK (action_code in ('CLOSE', 'REOPEN', 'SOFT_CLOSE', 'ROLLOVER', 'BACKFILL'))`

## `mfin.posting_batch`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `accounting_book_id` | "uuid" | no |  |  |
| `batch_number` | "public"."citext" | no |  |  |
| `batch_date` | "date" | no |  |  |
| `source_module_code` | "text" | no |  |  |
| `status_code` | "text" | no |  |  |
| `posted_at` | timestamp with time zone | yes |  |  |
| `posted_by` | "uuid" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `posting_batch_pkey: PRIMARY KEY ("id")`
- `fk_posting_batch_accounting_book_id: FOREIGN KEY ("accounting_book_id") REFERENCES "mfin"."accounting_book"("id")`
- `fk_posting_batch_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.posting_batch_review`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `batch_id` | uuid | no |  | mfin.posting_batch(id) |
| `organization_id` | bigint | no |  |  |
| `outcome` | text | no |  |  |
| `note` | text | yes |  |  |
| `rule_applied` | text | no |  |  |
| `reviewed_by` | uuid | no |  |  |
| `reviewed_at` | timestamptz | no | now() |  |

Constraints:
- `constraint chk_posting_batch_review_flagged_note check (outcome <> 'FLAGGED' or coalesce(btrim(note), '') <> '')`

## `mfin.project`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `customer_id` | "uuid" | no |  |  |
| `project_code` | "public"."citext" | no |  |  |
| `project_name` | "text" | no |  |  |
| `billing_type_code` | "text" | yes |  |  |
| `payment_term_id` | "uuid" | no |  |  |
| `billing_currency_code` | character(3) | no |  |  |
| `customer_bill_rate` | numeric(19,4) | yes |  |  |
| `total_hours` | numeric(19,2) | no | 0 |  |
| `billable_hours` | numeric(19,2) | no | 0 |  |
| `budget_amount` | numeric(19,4) | yes |  |  |
| `start_date` | "date" | yes |  |  |
| `end_date` | "date" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `project_pkey: PRIMARY KEY ("id")`
- `fk_project_billing_currency_code: FOREIGN KEY ("billing_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_project_customer_id: FOREIGN KEY ("customer_id") REFERENCES "mfin"."customer"("id")`
- `fk_project_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_project_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_project_payment_term_id: FOREIGN KEY ("payment_term_id") REFERENCES "mfin"."payment_term"("id")`

## `mfin.project_budget`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | no |  |  |
| `project_id` | uuid | no |  | mfin.project(id) |
| `fiscal_year_id` | uuid | no |  | mfin.fiscal_year(id) |
| `version` | int | no |  |  |
| `currency_code` | text | no |  |  |
| `status` | text | no | 'DRAFT' |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |

Constraints:
- `constraint project_budget_status_check check (status in ('DRAFT', 'ACTIVE', 'ARCHIVED'))`
- `constraint project_budget_version_positive check (version > 0)`
- `constraint project_budget_project_fiscal_year_version_key unique (project_id, fiscal_year_id, version)`

## `mfin.project_budget_period`

Source: migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | uuid | no | gen_random_uuid() |  |
| `project_budget_id` | uuid | no |  | mfin.project_budget(id) |
| `accounting_period_id` | uuid | yes |  | mfin.accounting_period(id) |
| `quarter_number` | int | yes |  |  |
| `cost_category` | text | no |  |  |
| `resource_type` | text | yes |  |  |
| `budget_hours` | numeric | yes |  |  |
| `budget_amount` | numeric | no | 0 |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by` | uuid | no |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by` | uuid | no |  |  |

Constraints:
- `constraint project_budget_period_quarter_check check (quarter_number is null or (quarter_number between 1 and 4))`
- `constraint project_budget_period_exactly_one_grain check ((accounting_period_id is not null) <> (quarter_number is not null))`

## `mfin.project_vendor`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `project_id` | "uuid" | no |  |  |
| `vendor_id` | "uuid" | no |  |  |
| `vendor_cost_rate` | numeric(19,4) | yes |  |  |
| `cost_currency_code` | character(3) | no |  |  |
| `role_on_project` | "text" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `project_vendor_pkey: PRIMARY KEY ("id")`
- `fk_project_vendor_cost_currency_code: FOREIGN KEY ("cost_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_project_vendor_project_id: FOREIGN KEY ("project_id") REFERENCES "mfin"."project"("id")`
- `fk_project_vendor_vendor_id: FOREIGN KEY ("vendor_id") REFERENCES "mfin"."vendor"("id")`

## `mfin.receipt`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `customer_id` | "uuid" | no |  |  |
| `receipt_number` | "public"."citext" | no |  |  |
| `receipt_date` | "date" | no |  |  |
| `accounting_period_id` | "uuid" | no |  |  |
| `transaction_currency_code` | character(3) | no |  |  |
| `functional_currency_code` | character(3) | no |  |  |
| `exchange_rate` | numeric(19,9) | no | 1 |  |
| `exchange_rate_date` | "date" | no |  |  |
| `exchange_rate_source` | "text" | no |  |  |
| `transaction_amount` | numeric(19,4) | no | 0 |  |
| `functional_amount` | numeric(19,4) | no | 0 |  |
| `payment_method_code` | "text" | no |  |  |
| `bank_or_cash_account_id` | "uuid" | no |  |  |
| `reference_number` | "text" | yes |  |  |
| `status_code` | "text" | no |  |  |
| `posted_journal_entry_id` | "uuid" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |
| `accounting_book_id` | "uuid" | no |  |  |

Constraints:
- `CONSTRAINT "receipt_amount_positive_ck" CHECK (("transaction_amount" > (0)::numeric))`
- `CONSTRAINT "receipt_exchange_rate_positive_ck" CHECK (("exchange_rate" > (0)::numeric))`
- `CONSTRAINT "receipt_func_amount_positive_ck" CHECK (("functional_amount" > (0)::numeric))`
- `receipt_pkey: PRIMARY KEY ("id")`
- `fk_receipt_accounting_period_id: FOREIGN KEY ("accounting_period_id") REFERENCES "mfin"."accounting_period"("id")`
- `fk_receipt_bank_or_cash_account_id: FOREIGN KEY ("bank_or_cash_account_id") REFERENCES "mfin"."account"("id")`
- `fk_receipt_customer_id: FOREIGN KEY ("customer_id") REFERENCES "mfin"."customer"("id")`
- `fk_receipt_functional_currency_code: FOREIGN KEY ("functional_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_receipt_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_receipt_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_receipt_posted_journal_entry_id: FOREIGN KEY ("posted_journal_entry_id") REFERENCES "mfin"."journal_entry"("id")`
- `fk_receipt_transaction_currency_code: FOREIGN KEY ("transaction_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `receipt_accounting_book_id_fkey: FOREIGN KEY ("accounting_book_id") REFERENCES "mfin"."accounting_book"("id")`

## `mfin.receipt_allocation`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `receipt_id` | "uuid" | no |  |  |
| `ar_invoice_id` | "uuid" | no |  |  |
| `allocated_txn_amount` | numeric(19,4) | no | 0 |  |
| `allocated_func_amount` | numeric(19,4) | no | 0 |  |
| `allocation_date` | "date" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `CONSTRAINT "receipt_alloc_func_positive_ck" CHECK (("allocated_func_amount" > (0)::numeric))`
- `CONSTRAINT "receipt_alloc_txn_positive_ck" CHECK (("allocated_txn_amount" > (0)::numeric))`
- `receipt_allocation_pkey: PRIMARY KEY ("id")`
- `fk_receipt_allocation_ar_invoice_id: FOREIGN KEY ("ar_invoice_id") REFERENCES "mfin"."ar_invoice"("id")`
- `fk_receipt_allocation_receipt_id: FOREIGN KEY ("receipt_id") REFERENCES "mfin"."receipt"("id")`

## `mfin.service_item`

Source: live-structure-snapshot, migration · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `chart_of_accounts_id` | "uuid" | no |  |  |
| `item_code` | "text" | no |  |  |
| `item_name` | "text" | no |  |  |
| `unit_code` | "text" | no |  |  |
| `billing_model_code` | "text" | no |  |  |
| `default_revenue_account_id` | "uuid" | yes |  |  |
| `default_cogs_account_id` | "uuid" | yes |  |  |
| `project_required` | boolean | no | true |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `service_item_pkey: PRIMARY KEY ("id")`
- `fk_service_item_chart: FOREIGN KEY ("chart_of_accounts_id") REFERENCES "mfin"."chart_of_accounts"("id")`
- `fk_service_item_cogs_account: FOREIGN KEY ("default_cogs_account_id", "chart_of_accounts_id") REFERENCES "mfin"."account"("id", "chart_of_accounts_id")`
- `fk_service_item_revenue_account: FOREIGN KEY ("default_revenue_account_id", "chart_of_accounts_id") REFERENCES "mfin"."account"("id", "chart_of_accounts_id")`

## `mfin.tax_category`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `tax_regime_id` | "uuid" | no |  |  |
| `category_code` | "public"."citext" | no |  |  |
| `category_name` | "text" | no |  |  |
| `recoverable` | boolean | no | false |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `tax_category_pkey: PRIMARY KEY ("id")`
- `fk_tax_category_tax_regime_id: FOREIGN KEY ("tax_regime_id") REFERENCES "mfin"."tax_regime"("id")`

## `mfin.tax_jurisdiction`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `tax_regime_id` | "uuid" | no |  |  |
| `parent_jurisdiction_id` | "uuid" | yes |  |  |
| `jurisdiction_code` | "public"."citext" | no |  |  |
| `jurisdiction_name` | "text" | no |  |  |
| `jurisdiction_level_code` | "text" | no |  |  |
| `country_id` | bigint | no |  |  |
| `state_id` | bigint | no |  |  |
| `city_id` | bigint | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `tax_jurisdiction_pkey: PRIMARY KEY ("id")`
- `fk_tax_jurisdiction_city_id: FOREIGN KEY ("city_id") REFERENCES "core"."city"("city_id")`
- `fk_tax_jurisdiction_country_id: FOREIGN KEY ("country_id") REFERENCES "core"."country"("country_id")`
- `fk_tax_jurisdiction_parent_jurisdiction_id: FOREIGN KEY ("parent_jurisdiction_id") REFERENCES "mfin"."tax_jurisdiction"("id")`
- `fk_tax_jurisdiction_state_id: FOREIGN KEY ("state_id") REFERENCES "core"."state"("state_id")`
- `fk_tax_jurisdiction_tax_regime_id: FOREIGN KEY ("tax_regime_id") REFERENCES "mfin"."tax_regime"("id")`

## `mfin.tax_rate`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `tax_category_id` | "uuid" | no |  |  |
| `tax_jurisdiction_id` | "uuid" | no |  |  |
| `rate_percent` | numeric(9,4) | no |  |  |
| `effective_from` | "date" | no |  |  |
| `effective_to` | "date" | yes |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `tax_rate_pkey: PRIMARY KEY ("id")`
- `fk_tax_rate_tax_category_id: FOREIGN KEY ("tax_category_id") REFERENCES "mfin"."tax_category"("id")`
- `fk_tax_rate_tax_jurisdiction_id: FOREIGN KEY ("tax_jurisdiction_id") REFERENCES "mfin"."tax_jurisdiction"("id")`

## `mfin.tax_regime`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `regime_code` | "public"."citext" | no |  |  |
| `regime_name` | "text" | no |  |  |
| `country_id` | bigint | no |  |  |
| `regime_type_code` | "text" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |

Constraints:
- `tax_regime_pkey: PRIMARY KEY ("id")`
- `fk_tax_regime_country_id: FOREIGN KEY ("country_id") REFERENCES "core"."country"("country_id")`
- `fk_tax_regime_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`

## `mfin.user_role_assignment_ledger`

Source: migration, proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `change_code` | text | no |  |  |
| `user_role_id` | bigint | no |  |  |
| `auth_user_id` | uuid | no |  |  |
| `organization_id` | bigint | no |  |  |
| `role_id` | bigint | no |  |  |
| `application_id` | bigint | no |  |  |
| `module_id` | bigint | no |  |  |
| `interface_id` | bigint | no |  |  |
| `interface_code` | text | no |  |  |
| `inserted_at` | timestamptz | no | now() |  |
| `inserted_by` | text | no | current_user |  |

Constraints:
- `primary key (change_code, user_role_id)`

## `mfin.vendor`

Source: live-structure-snapshot · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `id` (PK) | "uuid" | no | "gen_random_uuid"() |  |
| `organization_id` | bigint | no |  |  |
| `legal_entity_id` | "uuid" | no |  |  |
| `vendor_code` | "public"."citext" | no |  |  |
| `vendor_name` | "text" | no |  |  |
| `tax_identifier` | "text" | yes |  |  |
| `default_currency_code` | character(3) | no |  |  |
| `payment_term_id` | "uuid" | no |  |  |
| `payable_account_id` | "uuid" | no |  |  |
| `bank_name` | "text" | yes |  |  |
| `bank_account_last4` | "text" | yes |  |  |
| `is_1099` | boolean | no | false |  |
| `w9_status` | "text" | no |  |  |
| `status` | "text" | no | 'ACTIVE'::"text" |  |
| `created_at` | timestamp with time zone | no | "now"() |  |
| `created_by` | "uuid" | no |  |  |
| `updated_at` | timestamp with time zone | no | "now"() |  |
| `updated_by` | "uuid" | no |  |  |
| `vendor_description` | "text" | yes |  |  |
| `address_line_1` | "text" | yes |  |  |
| `address_line_2` | "text" | yes |  |  |
| `country_id` | bigint | yes |  |  |
| `state_id` | bigint | yes |  |  |
| `city_id` | bigint | yes |  |  |
| `postal_code` | character varying(32) | yes |  |  |
| `image_url` | "text" | yes |  |  |
| `website_url` | "text" | yes |  |  |
| `vendor_email` | "public"."citext" | yes |  |  |
| `primary_contact_name` | "text" | yes |  |  |
| `primary_contact_email` | "public"."citext" | yes |  |  |
| `primary_contact_phone` | character varying(50) | yes |  |  |
| `primary_contact_mobile` | character varying(50) | yes |  |  |
| `fax_number` | character varying(50) | yes |  |  |
| `legal_name` | "text" | yes |  |  |

Constraints:
- `vendor_pkey: PRIMARY KEY ("id")`
- `fk_vendor_default_currency_code: FOREIGN KEY ("default_currency_code") REFERENCES "mfin"."currency"("currency_code")`
- `fk_vendor_legal_entity_id: FOREIGN KEY ("legal_entity_id") REFERENCES "mfin"."legal_entity"("id")`
- `fk_vendor_organization_id: FOREIGN KEY ("organization_id") REFERENCES "core"."organization"("organization_id")`
- `fk_vendor_payable_account_id: FOREIGN KEY ("payable_account_id") REFERENCES "mfin"."account"("id")`
- `fk_vendor_payment_term_id: FOREIGN KEY ("payment_term_id") REFERENCES "mfin"."payment_term"("id")`
- `vendor_city_fk: FOREIGN KEY ("city_id") REFERENCES "core"."city"("city_id") ON UPDATE RESTRICT ON DELETE RESTRICT`
- `vendor_country_fk: FOREIGN KEY ("country_id") REFERENCES "core"."country"("country_id") ON UPDATE RESTRICT ON DELETE RESTRICT`
- `vendor_state_fk: FOREIGN KEY ("state_id") REFERENCES "core"."state"("state_id") ON UPDATE RESTRICT ON DELETE RESTRICT`

## `mfin.wage_tax_rule`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `rule_id` (PK) | uuid | no | gen_random_uuid() |  |
| `organization_id` | bigint | yes |  | admin.organization(organization_id) |
| `country_code` | char(2) | no |  |  |
| `state_code` | text | no |  |  |
| `tax_type` | text | no |  |  |
| `method` | text | yes |  |  |
| `rate` | numeric(9, 6) | yes |  |  |
| `allowed_percents` | numeric(9, 6)[] | yes |  |  |
| `effective_from` | date | no |  |  |
| `status` | text | no | 'draft' |  |
| `source_note` | text | yes |  |  |
| `approved_by_auth_user_id` | uuid | yes |  |  |
| `approved_at` | timestamptz | yes |  |  |
| `created_at` | timestamptz | no | now() |  |
| `created_by_auth_user_id` | uuid | yes |  |  |
| `updated_at` | timestamptz | no | now() |  |
| `updated_by_auth_user_id` | uuid | yes |  |  |

Constraints:
- `constraint wage_tax_rule_type_chk check ((country_code = 'US' and tax_type = 'STATE_INCOME_TAX') or (country_code = 'IN' and tax_type = 'PROFESSIONAL_TAX'))`
- `constraint wage_tax_rule_none_chk check (method is distinct from 'NONE' or rate is null or rate = 0)`
- `constraint wage_tax_rule_approved_chk check (status <> 'approved' or (method is not null and approved_at is not null and organization_id is not null))`

## `mfin.wage_tax_slab`

Source: proposal · RLS enabled: yes

| Column | Type | Null | Default | References |
|---|---|---|---|---|
| `slab_id` (PK) | uuid | no | gen_random_uuid() |  |
| `rule_id` | uuid | no |  | mfin.wage_tax_rule(rule_id) |
| `from_amount` | numeric(14, 2) | no |  |  |
| `to_amount` | numeric(14, 2) | yes |  |  |
| `amount` | numeric(14, 2) | no |  |  |

Constraints:
- `constraint wage_tax_slab_band_chk check (to_amount is null or to_amount > from_amount)`
