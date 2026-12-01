# Data protection

**Owner:** Security owner + Database owner · **Status:** proposed 30 Nov 2026 · **Rules:** A1–A3, C13, D1–D11, E1–E5, F4–F6, J2

## 1. Data classes

| Class | Examples | Allowed in Git | Allowed in DEV/TEST | Allowed in PROD |
|---|---|---|---|---|
| Public | Product docs, mockups | Yes | Yes | Yes |
| Internal | Architecture, contracts, synthetic fixtures | Yes (private repos) | Yes | Yes |
| Confidential | Customer org data, vendor data, invoices | **No** | **No**, synthetic only | Yes, RLS + audit |
| Restricted | Salary, bank accounts, tax IDs (PAN/SSN/Aadhaar), payslips, candidate documents, passwords | **No** | **No**, synthetic only | Yes, field policies + masked display + audit on read/export |
| Secret | Service-role keys, provider keys, webhook secrets, DB passwords | **Never** | Secrets manager only | Secrets manager only |

## 2. Rules every developer follows

1. **Synthetic data only** outside PROD. Fixtures use clearly fake values (`EMP-0001`, `ABCDE1234F`, `@example.com`). Never copy a PROD row "to test something".
2. **No secrets in code, bundles or Git** (A1, A5). The browser gets only the Supabase publishable/anon key. `.env` files stay ignored; `.env.example` holds names only.
3. **Separate everything per environment** (A2, D1): project, database, keys, storage buckets. A test key must fail against PROD.
4. **Restricted fields** (salary, bank, tax ID) are never returned to a role without the explicit sensitive-view privilege, never logged, never sent to telemetry or AI context (C13), and masked in UI by default.
5. **No direct table writes from the browser.** Writes go through RPCs/APIs that derive actor and tenant from the session, never from request data.
6. **Storage**: no public buckets; signed, expiring URLs (F5). Uploads checked for size, type, decompression bombs and malware (F6).
7. **Destructive operations** (D3–D7, D10, D11): server-enforced privilege, record cap, count shown before action, typed confirmation, soft delete for user records, owner approval for anything destructive in PROD, every deletion logged. Financial records use reversal, never deletion.

## 3. Backups and recovery (E1–E5)

- PROD: automated backups + point-in-time recovery; one isolated copy production credentials cannot delete.
- Restore test every quarter into a separate environment, then verify the app works on restored data.
- RPO, RTO and backup cost per environment are approved by the owner before go-live. Not assumed.

## 4. Retention (F4)

Security audit logs: longest retention. Operational telemetry: shorter. Temp files: deleted on schedule. Prompt/response logs: personal data masked, retention-limited, prefer not storing sensitive prompts at all.

## 5. Evidence

The `SEC-*` items in `tests/security/SEC-CHECKLIST.md` (SEC-01, 02, 11, 12, 13, 14) are the release evidence that these rules hold.
