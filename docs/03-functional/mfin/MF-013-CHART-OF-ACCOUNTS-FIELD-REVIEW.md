# MF-013 — Chart of Accounts field review

Reviewed against the supplied `chart_of_accounts` table screenshot.

| Database column | Ownership | MFIN Chart of Accounts setup |
| --- | --- | --- |
| `id` | System primary key | Not editable |
| `organization_id` | Set from the signed-in organization | Not editable |
| `legal_entity_id` | User-selected foreign key | Legal entity lookup |
| `coa_code` | User-entered natural key | Chart code |
| `coa_name` | User-entered | Chart name |
| `status` | User-entered state | Active / Inactive |
| `created_at`, `created_by`, `updated_at`, `updated_by` | Audit-managed | Not editable |

## Result

There are no missing user-editable columns in the screenshot. The existing
MFIN Chart of Accounts form writes exactly `legal_entity_id`, `coa_code`,
`coa_name`, and `status`; it does not expose the primary key, tenancy key, or
audit columns for editing.

Accounts themselves are maintained beneath a selected chart in the same screen.
Their separate hierarchy (`parent_account_id`) is intentionally not a column of
the `chart_of_accounts` header table.
