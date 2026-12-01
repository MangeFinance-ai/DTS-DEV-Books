# RPC and function catalog — DTS-DEV-Books (generated)

Neither source proves a function is live in DEV: check before wiring. Identity and organization come from the session, never from arguments.

| Function | Arguments | Returns | Privileges | Source |
|---|---|---|---|---|
| `mfin.fn_mfin_account_by_code` | p_legal_entity_id uuid, p_sample_account_id uuid, p_code text | uuid |  | migration |
| `mfin.fn_mfin_account_class` | p_type text | text |  | migration |
| `mfin.fn_mfin_account_hierarchy_guard` |  | trigger | UPDATE | migration |
| `mfin.fn_mfin_aging_bucket` | p_days int | text |  | migration |
| `mfin.fn_mfin_allocate_payment` | "p_payload" "jsonb" | "jsonb" | CREATE | live-structure-snapshot, migration |
| `mfin.fn_mfin_allocate_payment_many` | p_payload jsonb | jsonb |  | migration |
| `mfin.fn_mfin_allocate_receipt` | "p_payload" "jsonb" | "jsonb" | CREATE | live-structure-snapshot, migration |
| `mfin.fn_mfin_allocate_receipt_many` | p_payload jsonb | jsonb |  | migration |
| `mfin.fn_mfin_ap_invoice_one_time_supplier` |  | trigger |  | proposal |
| `mfin.fn_mfin_assert_entity_alignment` | "p_legal_entity_id" "uuid", "p_entity" "text", "p_id" "uuid" | "void" |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_assert_functional_currency` |  | "trigger" |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_assert_payload_keys` | "p_payload" "jsonb", "p_allowed" "text"[], "p_what" "text" | "void" |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_assert_tenant_fk` | "p_organization_id" bigint, "p_entity" "text", "p_id" "uuid" | "void" |  | live-structure-snapshot, migration, proposal |
| `mfin.fn_mfin_bank_gl_balance` | p_bank_account_id uuid, p_book_id uuid, p_as_of date default current_date | numeric | READ | proposal |
| `mfin.fn_mfin_bank_recon_add_prestart_item` | p_reconciliation_id uuid, p_item_date date, p_amount numeric, p_reference text, p_note text | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_bank_recon_approve` | p_reconciliation_id uuid, p_expected_version int default null | jsonb | APPROVE | proposal |
| `mfin.fn_mfin_bank_recon_auto_match` | p_reconciliation_id uuid | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_bank_recon_certificate` | p_reconciliation_id uuid | jsonb |  | proposal |
| `mfin.fn_mfin_bank_recon_clear_exception` | p_reconciliation_id uuid, p_statement_line_id uuid | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_bank_recon_confirm_suggestion` | p_reconciliation_id uuid, p_match_id uuid | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_bank_recon_history` | p_reconciliation_id uuid | jsonb |  | proposal |
| `mfin.fn_mfin_bank_recon_is_first` | p_bank_account_id uuid, p_period_end date | boolean |  | proposal |
| `mfin.fn_mfin_bank_recon_line_in_pool` | p_r mfin.bank_reconciliation, p_statement_line_id uuid | boolean |  | proposal |
| `mfin.fn_mfin_bank_recon_lock` | p_reconciliation_id uuid, p_org bigint, p_status text, p_expected_version int default null | mfin.bank_reconciliation |  | proposal |
| `mfin.fn_mfin_bank_recon_mark_statement` | p_reconciliation_id uuid, p_actor uuid | jsonb |  | proposal |
| `mfin.fn_mfin_bank_recon_match` | p_reconciliation_id uuid, p_statement_line_id uuid, p_gl_line_id uuid default null, p_prestart_item_id uuid default null | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_bank_recon_matches` | p_reconciliation_id uuid | jsonb |  | proposal |
| `mfin.fn_mfin_bank_recon_reject` | p_reconciliation_id uuid, p_note text, p_expected_version int default null | jsonb | APPROVE | proposal |
| `mfin.fn_mfin_bank_recon_report` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_bank_recon_set_exception` | p_reconciliation_id uuid, p_statement_line_id uuid, p_disposition text, p_note text, p_journal_entry_id uuid default null | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_bank_recon_start` | p_bank_account_id uuid, p_statement_id uuid, p_period_end date, p_auto_confirm_level text default 'HIGH_ONLY' | jsonb | CREATE | proposal |
| `mfin.fn_mfin_bank_recon_submit` | p_reconciliation_id uuid, p_expected_version int default null | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_bank_recon_summary` | p_reconciliation_id uuid | jsonb |  | proposal |
| `mfin.fn_mfin_bank_recon_unmatch` | p_reconciliation_id uuid, p_match_id uuid | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_bank_recon_void_prestart_item` | p_reconciliation_id uuid, p_prestart_item_id uuid | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_batch_for` | p_org bigint, p_book uuid, p_date date, p_module text, p_actor uuid | uuid |  | migration |
| `mfin.fn_mfin_batch_review_summary` | p_batch_id uuid | jsonb | APPROVE | proposal |
| `mfin.fn_mfin_clean_organization_probe` | p_organization_id bigint | jsonb |  | migration |
| `mfin.fn_mfin_close_period` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_collections_summary` | p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_create_ap_credit_note` | p_header jsonb, p_lines jsonb | uuid | CREATE | migration |
| `mfin.fn_mfin_create_ap_invoice` | "p_header" "jsonb", "p_lines" "jsonb" | "uuid" | CREATE | live-structure-snapshot, migration, proposal |
| `mfin.fn_mfin_create_ap_invoice_core` | p_header jsonb, p_lines jsonb | uuid | CREATE | migration |
| `mfin.fn_mfin_create_ar_credit_note` | p_header jsonb, p_lines jsonb | uuid | CREATE | migration |
| `mfin.fn_mfin_create_ar_invoice` | "p_header" "jsonb", "p_lines" "jsonb" | "uuid" | CREATE | live-structure-snapshot, migration |
| `mfin.fn_mfin_create_ar_invoice_core` | p_header jsonb, p_lines jsonb | uuid | CREATE | migration |
| `mfin.fn_mfin_create_ar_invoice_held` | p_header jsonb, p_lines jsonb | uuid |  | migration |
| `mfin.fn_mfin_create_bank_transfer` | p_header jsonb | jsonb | CREATE | proposal |
| `mfin.fn_mfin_create_manual_journal` | p_header jsonb, p_lines jsonb | jsonb |  | migration |
| `mfin.fn_mfin_create_manual_journal_core` | p_header jsonb, p_lines jsonb | jsonb | CREATE | migration |
| `mfin.fn_mfin_create_payment` | "p_payload" "jsonb" | "uuid" | CREATE | live-structure-snapshot, migration |
| `mfin.fn_mfin_create_payment_core` | p_payload jsonb | uuid | CREATE | migration |
| `mfin.fn_mfin_create_receipt` | "p_payload" "jsonb" | "uuid" | CREATE | live-structure-snapshot, migration |
| `mfin.fn_mfin_create_receipt_core` | p_payload jsonb | uuid | CREATE | migration |
| `mfin.fn_mfin_crosswalk_json` | p_id uuid | jsonb |  | migration, proposal |
| `mfin.fn_mfin_crosswalk_list` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_crosswalk_review_queue` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_crosswalk_save` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_customer_statement` | p_customer_id uuid, p_date_from date default null, p_date_to date default current_date | jsonb |  | migration, proposal |
| `mfin.fn_mfin_dashboard_summary` | p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_document_folder_create` | p_payload jsonb | jsonb | CREATE | migration, proposal |
| `mfin.fn_mfin_document_folder_list` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_document_folder_rename` | p_payload jsonb | jsonb | UPDATE | migration, proposal |
| `mfin.fn_mfin_document_folder_soft_delete` | p_payload jsonb | jsonb | DELETE | migration, proposal |
| `mfin.fn_mfin_document_header_guard` |  | trigger |  | migration |
| `mfin.fn_mfin_document_line_guard` |  | trigger |  | migration |
| `mfin.fn_mfin_document_list` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_document_move` | p_payload jsonb | jsonb | UPDATE | migration, proposal |
| `mfin.fn_mfin_document_register` | p_payload jsonb | jsonb | CREATE | migration, proposal |
| `mfin.fn_mfin_document_soft_delete` | p_payload jsonb | jsonb | DELETE | migration, proposal |
| `mfin.fn_mfin_document_vault_limits` |  | jsonb |  | migration, proposal |
| `mfin.fn_mfin_ensure_currency` | p_currency_code text, p_actor uuid | text |  | migration |
| `mfin.fn_mfin_ensure_fiscal_years` | p_legal_entity_id uuid, p_through date, p_actor uuid | jsonb |  | migration |
| `mfin.fn_mfin_ensure_fiscal_years_from` | p_legal_entity_id uuid, p_from date, p_actor uuid | integer |  | migration |
| `mfin.fn_mfin_ensure_opening_equity_account` | p_legal_entity_id uuid, p_actor uuid | uuid |  | migration |
| `mfin.fn_mfin_ensure_other_vendor` | p_payload jsonb | uuid | CREATE | proposal |
| `mfin.fn_mfin_general_ledger` | p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_get_journal_entry` | p_id uuid | jsonb |  | migration |
| `mfin.fn_mfin_get_posting_batch` | p_id uuid | jsonb |  | migration |
| `mfin.fn_mfin_gl_lines` | p_book uuid, p_from date, p_to date | table (entry_id uuid, line_id uuid, journal_date date, journ |  | migration |
| `mfin.fn_mfin_guard_account` |  | trigger |  | migration |
| `mfin.fn_mfin_guard_account_crosswalk` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_account_crosswalk_no_delete` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_accounting_period` |  | trigger | DELETE | migration |
| `mfin.fn_mfin_guard_allocation` |  | trigger |  | migration |
| `mfin.fn_mfin_guard_bank_reconciliation_immutable` |  | trigger |  | proposal |
| `mfin.fn_mfin_guard_bank_statement_locked` |  | trigger |  | proposal |
| `mfin.fn_mfin_guard_billing_document_project` |  | trigger |  | migration |
| `mfin.fn_mfin_guard_document_folder_active` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_document_folder_no_delete` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_document_no_delete` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_document_period` |  | trigger | UPDATE | migration, proposal |
| `mfin.fn_mfin_guard_document_sequence` |  | trigger | DELETE | migration |
| `mfin.fn_mfin_guard_fiscal_year_status` |  | trigger |  | migration |
| `mfin.fn_mfin_guard_import_mapping_no_delete` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_import_mapping_shape` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_import_stage_no_delete` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_journal_entry_immutable` |  | trigger | DELETE | proposal |
| `mfin.fn_mfin_guard_journal_entry_line_immutable` |  | trigger | DELETE | proposal |
| `mfin.fn_mfin_guard_journal_period` |  | trigger |  | migration |
| `mfin.fn_mfin_guard_legal_entity` |  | trigger |  | migration |
| `mfin.fn_mfin_guard_migration_lock` |  | trigger | UPDATE | migration, proposal |
| `mfin.fn_mfin_guard_migration_no_delete` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_period_status` |  | trigger |  | migration |
| `mfin.fn_mfin_guard_posting_batch_review_immutable` |  | trigger | DELETE | proposal |
| `mfin.fn_mfin_guard_posting_date` |  | trigger |  | migration, proposal |
| `mfin.fn_mfin_guard_project_hierarchy` |  | trigger |  | migration |
| `mfin.fn_mfin_guard_recon_adjustment_alignment` |  | trigger |  | proposal |
| `mfin.fn_mfin_guard_recon_adjustment_immutable` |  | trigger |  | proposal |
| `mfin.fn_mfin_guard_recon_event_immutable` |  | trigger | DELETE | proposal |
| `mfin.fn_mfin_guard_recon_event_org` |  | trigger |  | proposal |
| `mfin.fn_mfin_guard_recon_match_alignment` |  | trigger |  | proposal |
| `mfin.fn_mfin_guard_recon_match_immutable` |  | trigger |  | proposal |
| `mfin.fn_mfin_guard_recon_prestart_item` |  | trigger | DELETE, UPDATE | proposal |
| `mfin.fn_mfin_has_privilege` | p_organization_id bigint, p_interface_codes text[], p_privilege_code text DEFAULT 'READ'::text | boolean |  | migration |
| `mfin.fn_mfin_import_bool` | p text | boolean |  | migration |
| `mfin.fn_mfin_import_center_content_hash` | p_norm jsonb | text |  | migration, proposal |
| `mfin.fn_mfin_import_center_core_patch` |  | table (ord int, old_text text, new_text text) | CREATE | migration, proposal |
| `mfin.fn_mfin_import_center_field_spec` | p_type text | table (field_key text, required boolean, max_length integer, |  | migration, proposal |
| `mfin.fn_mfin_import_center_gate` | p_type text | bigint | CREATE | migration, proposal |
| `mfin.fn_mfin_import_center_job_json` | p_job uuid | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_center_job_params` | p_type text, p_payload jsonb, p_org bigint | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_center_normalise` | p_rows jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_center_refuse` | p_job uuid, p_type text, p_code text, p_message text, p_detail jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_center_screen` | p_type text | text |  | migration, proposal |
| `mfin.fn_mfin_import_commit` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_context` |  | boolean |  | migration |
| `mfin.fn_mfin_import_discard` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_field_spec` | p_entity text | table (field_key text, required boolean, max_length integer, |  | migration |
| `mfin.fn_mfin_import_issue` | p_code text, p_field text, p_message text | jsonb |  | migration |
| `mfin.fn_mfin_import_jobs` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_mapping_delete` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_mapping_json` | p_id uuid | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_mapping_problems` | p_type text, p_mapping jsonb, p_transforms jsonb | text[] |  | migration, proposal |
| `mfin.fn_mfin_import_mapping_save` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_mappings` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_presets` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_preview` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_run` | p_entity text, p_file_name text, p_rows jsonb, p_dry_run boolean default false | jsonb |  | migration |
| `mfin.fn_mfin_import_stage` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_tb_check` | p_org bigint, p_book uuid, p_as_of date, p_rows jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_import_template` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_is_active_app_user` |  | boolean |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_issue_credit_note` | p_payload jsonb | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_issue_document_number` | "p_organization_id" bigint, "p_legal_entity_id" "uuid", "p_document_type_code" "text", "p_fiscal_year_id" "uuid" | "text" |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_journal_entry_json` | p_id uuid | jsonb |  | migration |
| `mfin.fn_mfin_legal_entity_currency_guard` |  | trigger | UPDATE | migration |
| `mfin.fn_mfin_list_collections` | p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_list_expenses` | p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_list_journal_entries` | p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_list_posting_batches` | p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_log_audit_event` | p_event_type text, p_entity_type text, p_entity_id uuid, p_detail jsonb default '{}'::jsonb | uuid |  | proposal |
| `mfin.fn_mfin_migration_amount` | p_value jsonb, p_what text | numeric |  | migration, proposal |
| `mfin.fn_mfin_migration_book_locked` | p_book uuid | boolean |  | migration, proposal |
| `mfin.fn_mfin_migration_compare` | p_query jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_migration_compare_core` | p_run uuid | jsonb |  | migration, proposal |
| `mfin.fn_mfin_migration_complete` | p_payload jsonb | jsonb | APPROVE | migration, proposal |
| `mfin.fn_mfin_migration_get` | p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_migration_reopen` | p_payload jsonb | jsonb | APPROVE | migration, proposal |
| `mfin.fn_mfin_migration_run_for` | p_run uuid, p_org bigint, p_lock boolean | uuid |  | migration, proposal |
| `mfin.fn_mfin_migration_run_json` | p_run uuid | jsonb |  | migration, proposal |
| `mfin.fn_mfin_migration_set_source_tb` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_migration_start` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_migration_update` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_next_journal_number` | p_org bigint, p_prefix text, p_date date | text |  | migration |
| `mfin.fn_mfin_norm_text` | p text | text |  | migration |
| `mfin.fn_mfin_normalize_master_data` |  | trigger |  | migration |
| `mfin.fn_mfin_notify_bank_reconciliation_event` |  | trigger | APPROVE | proposal |
| `mfin.fn_mfin_on_organization_application_grant` |  | trigger | UPDATE | migration |
| `mfin.fn_mfin_oob_account_spec` |  | TABLE |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_oob_code_value_spec` |  | TABLE("list_code" "text", "list_name" "text", "value_code" " |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_oob_country_currency_spec` |  | table (country_code text, currency_code text) |  | migration |
| `mfin.fn_mfin_oob_currency_spec` |  | table (currency_code text, currency_name text, currency_symb |  | migration |
| `mfin.fn_mfin_oob_document_type_spec` |  | TABLE("document_type_code" "text", "prefix" "text") |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_oob_payment_term_spec` |  | TABLE("term_code" "text", "term_name" "text", "due_days" int |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_oob_service_item_spec` |  | TABLE("item_code" "text", "item_name" "text", "unit_code" "t |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_open_period_for` | p_book uuid, p_date date | uuid |  | migration |
| `mfin.fn_mfin_opening_balance_status` | p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_org_entitled` | p_organization_id bigint | boolean |  | migration |
| `mfin.fn_mfin_org_of_ap_invoice` | "p_ap_invoice_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_ar_invoice` | "p_ar_invoice_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_chart_of_accounts` | "p_chart_of_accounts_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_fiscal_calendar` | "p_fiscal_calendar_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_fiscal_year` | "p_fiscal_year_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_legal_entity` | "p_legal_entity_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_payment_allocation` | "p_payment_id" "uuid", "p_ap_invoice_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_project_budget` | p_project_budget_id uuid | bigint |  | migration |
| `mfin.fn_mfin_org_of_receipt_allocation` | "p_receipt_id" "uuid", "p_ar_invoice_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_tax_rate` | "p_tax_category_id" "uuid", "p_tax_jurisdiction_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_of_tax_regime` | "p_tax_regime_id" "uuid" | bigint |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_org_today` | p_organization_id bigint | date |  | migration, proposal |
| `mfin.fn_mfin_peek_ar_invoice_number` | p_legal_entity_id uuid, p_accounting_period_id uuid | jsonb | CREATE | migration |
| `mfin.fn_mfin_period_for_date` | p_book uuid, p_date date | uuid |  | migration |
| `mfin.fn_mfin_period_of_org` | p_period uuid | table (organization_id bigint, period_name text, status_code |  | migration |
| `mfin.fn_mfin_post_ar_invoice` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_post_credit_note` | p_kind text, p_id uuid | uuid |  | migration |
| `mfin.fn_mfin_post_credit_note_on_commit` |  | trigger |  | migration |
| `mfin.fn_mfin_post_document` | p_kind text, p_id uuid | uuid |  | migration |
| `mfin.fn_mfin_post_held_before_allocation` |  | trigger |  | migration |
| `mfin.fn_mfin_post_held_invoice` | p_invoice_id uuid | uuid |  | migration |
| `mfin.fn_mfin_post_on_commit` |  | trigger |  | migration |
| `mfin.fn_mfin_post_opening_balances` | p_payload jsonb | jsonb | CREATE | migration |
| `mfin.fn_mfin_post_pending_documents` |  | jsonb | CREATE | migration |
| `mfin.fn_mfin_post_pending_for_organization` | p_organization_id bigint | jsonb |  | migration |
| `mfin.fn_mfin_posting_batch_json` | p_id uuid | jsonb |  | migration, proposal |
| `mfin.fn_mfin_privileged_orgs` | p_interface_codes text[], p_privilege_code text DEFAULT 'READ'::text | bigint[] |  | migration |
| `mfin.fn_mfin_project_lifecycle` |  | trigger |  | migration |
| `mfin.fn_mfin_project_status_for_stage` | p_stage text | text |  | migration |
| `mfin.fn_mfin_provision_organization_defaults` | p_organization_id bigint, p_actor uuid, p_template text default 'SIMPLE_IT_CONSULTING' | jsonb |  | migration |
| `mfin.fn_mfin_provision_simple_consulting` | "p_legal_entity_id" "uuid", "p_country_code" "text" DEFAULT 'US'::"text" | "jsonb" | CREATE | live-structure-snapshot, migration |
| `mfin.fn_mfin_purge_demo_data` | p_organization_id bigint | jsonb |  | migration |
| `mfin.fn_mfin_query_date` | p_query jsonb, p_key text | date |  | migration |
| `mfin.fn_mfin_raise` | p_error_code text, p_context jsonb default '{}'::jsonb | void |  | proposal |
| `mfin.fn_mfin_read_org` | p_interface text | bigint | READ | migration |
| `mfin.fn_mfin_recompute_ap_invoice_settlement` | "p_ap_invoice_id" "uuid" | "void" |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_recompute_ar_invoice_settlement` | "p_ar_invoice_id" "uuid" | "void" |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_recon_ref_tokens` | p_text text | text[] |  | proposal |
| `mfin.fn_mfin_recon_snapshot_hash` | p_snapshot jsonb | text |  | proposal |
| `mfin.fn_mfin_recon_words` | p_text text | text[] |  | proposal |
| `mfin.fn_mfin_refuse_held_credit_note` |  | trigger |  | migration |
| `mfin.fn_mfin_reopen_period` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_report_export` | p_report_key text, p_query jsonb default '{}'::jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_request_claim` | p_rpc text, p_key uuid | jsonb |  | migration |
| `mfin.fn_mfin_request_complete` | p_rpc text, p_key uuid, p_result jsonb | void |  | migration |
| `mfin.fn_mfin_request_key` | p_payload jsonb | uuid |  | migration |
| `mfin.fn_mfin_resolve_book` | p_organization_id bigint, p_book_code text | uuid |  | migration |
| `mfin.fn_mfin_reverse_journal` | p_journal_entry_id uuid, p_date date, p_actor uuid, p_reason text | uuid |  | migration |
| `mfin.fn_mfin_reverse_journal_entry` | p_payload jsonb | jsonb | CREATE | migration |
| `mfin.fn_mfin_review_posting_batch` | p_batch_id uuid, p_outcome text, p_note text default null | uuid | APPROVE | proposal |
| `mfin.fn_mfin_rollover_fiscal_calendar` | p_fiscal_calendar_id uuid, p_actor uuid | jsonb |  | migration |
| `mfin.fn_mfin_run_report` | p_report_key text, p_query jsonb default '{}'::jsonb | jsonb |  | migration |
| `mfin.fn_mfin_save_fx_rate` | p_organization_id bigint, p_payload jsonb | jsonb | UPDATE | proposal |
| `mfin.fn_mfin_service_item_guard` |  | trigger |  | migration |
| `mfin.fn_mfin_settlement_amount` | "p_raw" "text", "p_label" "text" | numeric |  | live-structure-snapshot, migration |
| `mfin.fn_mfin_settlement_guard` |  | trigger |  | migration |
| `mfin.fn_mfin_setup_organization` | p_template text default 'SIMPLE_IT_CONSULTING' | jsonb | CREATE | migration |
| `mfin.fn_mfin_setup_status` |  | jsonb | CREATE | migration |
| `mfin.fn_mfin_soft_close_period` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_system_actor` | p_organization_id bigint | uuid |  | migration |
| `mfin.fn_mfin_tmp_route_policy_expr` | p_expr text | text |  | migration |
| `mfin.fn_mfin_unallocate_payment` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_unallocate_receipt` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_update_ap_invoice` | "p_invoice_id" "uuid", "p_patch" "jsonb" | "uuid" | UPDATE | live-structure-snapshot, migration |
| `mfin.fn_mfin_update_ap_invoice_unpaid` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_update_ar_invoice` | "p_invoice_id" "uuid", "p_patch" "jsonb" | "uuid" | UPDATE | live-structure-snapshot, migration |
| `mfin.fn_mfin_update_ar_invoice_draft` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_vendor_statement` | p_vendor_id uuid, p_date_from date default null, p_date_to date default current_date | jsonb |  | migration, proposal |
| `mfin.fn_mfin_void_ap_invoice` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_void_ar_invoice` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_void_credit_note` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_void_invoices` | p_payload jsonb | jsonb |  | migration, proposal |
| `mfin.fn_mfin_void_payment` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_void_receipt` | p_payload jsonb | jsonb | UPDATE | migration |
| `mfin.fn_mfin_write_journal` | p_org bigint, p_book uuid, p_date date, p_number text, p_module text, p_source_type text, p_description text, p_lines jsonb, p_actor uuid, p | uuid |  | migration |
| `mfin.fn_mfin_write_org` | p_interface text, p_privilege text | bigint |  | migration |
| `mfin.fn_state_tax_estimate` | p_employee_id uuid, p_gross numeric, p_as_of date default current_date | jsonb | READ | proposal |
| `mfin.fn_wage_tax_rule_approve` | p_organization_id bigint, p_rule_id uuid | jsonb | APPROVE | proposal |
| `mfin.fn_wage_tax_rule_freeze` |  | trigger | DELETE | proposal |
| `mfin.fn_wage_tax_rule_json` | p_rule mfin.wage_tax_rule | jsonb |  | proposal |
| `mfin.fn_wage_tax_rule_save` | p_organization_id bigint, p_rule_id uuid, p_payload jsonb | jsonb | CREATE, UPDATE | proposal |
| `mfin.fn_wage_tax_rules_list` | p_organization_id bigint, p_filters jsonb default '{}'::jsonb | jsonb | READ | proposal |
| `mfin.fn_wage_tax_session` | p_organization_id bigint, p_interface text[], p_privilege text, p_what text | void |  | proposal |
| `mfin.fn_wage_tax_slab_insert_guard` |  | trigger |  | proposal |
