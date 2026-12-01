# Security, Cost & Data-Loss Guardrails v1 — rule register

**Owner:** Security owner · **Status:** supplied 30 Nov 2026; `[A]` = already required, `[P]` = proposed, awaiting owner approval; unmarked = supplied requirement, confirm rollout and thresholds with the owner.
**Use:** Every story, PR and release cites the rule IDs it satisfies. The PR template turns K1 into the `SEC-01 … SEC-16` checklist (mapping in `tests/security/SEC-CHECKLIST.md`).
**Source:** Appendix of `docs/07-engineering/developer-implementation-guide.md` (V4.3), reproduced unchanged below so the IDs have one home.

## 09 / Appendix — A & B: secrets and cost (1/2)

### A. Secrets and keys
- **A1** No secret keys in front-end code, mobile bundles, or repo. Browser gets only the Supabase publishable/anon key; service-role keys and provider keys live in AWS Secrets Manager / server env only. [A]
- **A2** Separate keys per environment (DEV, TEST, UAT, PROD). A test key must fail against prod and vice versa. [A]
- **A3** Every service has its own credentials and DB role; no shared "god" key. [A]
- **A4** Leaked-key runbook: revoke → replace → redeploy → review usage logs for the exposure window. Target: revoke within 1 hour of detection. [P]
- **A5** Secret scanning on every PR and push (gitleaks/GitHub secret scanning + push protection). [A]
- **A6** Provider keys (OpenAI, Bedrock, etc.) carry provider-side spend limits too, as a second fence behind our own. [P]

### B. Cost and abuse controls (B1–B11)
- **B1** All AI and paid third-party calls go through the server (LiteLLM gateway / backend), never from the browser.
- **B2** Rate limit per user **and** per IP, on the server, for every public and authenticated endpoint.
- **B3** Daily quota per user and per organization (requests, tokens, $). Reserve quota **before** the paid call; release/settle after.
- **B4** Lock model choice and `max_tokens` server-side. Client cannot pick the model or raise limits.
- **B5** Cap input tokens, chat history length (truncate/summarise), and output tokens on every call.
- **B6** Limit simultaneous requests per user (concurrency cap) and per org.
- **B7** Idempotency keys on every billable request so retries and double-clicks don't bill twice.
- **B8** Retries: bounded (max 3, exponential backoff + jitter), never retry permanent errors (4xx, policy, auth).
- **B9** Timeouts on every external/AI call and every background job.
- **B10** Bot checks (Turnstile/hCaptcha) on public forms: signup, login, password reset, contact, trial.
- **B11** Limit fake signups and trial abuse: email verification, disposable-domain block, one trial per org/card/device fingerprint, trial credit cap.

**Implementation note:** A4 and A6 remain proposed. Provider spend controls and local rate limits must be verified against actual provider capabilities. Never assume a warning alert is a hard spend cap.

## 10 / Appendix — B & C: cost and AI (2/2)

### B. Cost and abuse controls (B12–B22)
- **B12** Limit verification emails and SMS per user, per IP, per destination per hour (SMS pumping protection).
- **B13** Verify paid access/entitlement on the server for every paid feature (Platform & Tenant service). Never trust a client flag.
- **B14** Cap autoscaling and serverless concurrency (ECS max tasks, Lambda/edge concurrency) so an attack can't scale the bill.
- **B15** Limit batch sizes and query result sizes (pagination required; hard max rows per request).
- **B16** Prevent recursive triggers (function → write → trigger → function). Recursion depth guard and loop detection on events.
- **B17** Scheduled jobs: no overlap (advisory lock / single-flight), job timeout, idempotent.
- **B18** Spend tracking by user, org, service and provider; dashboard in Telemetry.
- **B19** Spend-spike detection (e.g., hour vs 7-day baseline) and alerts at 50/80/100% of budget.
- **B20** Hard stop: when a user/org/service budget is exhausted, paid requests are refused with a clear message.
- **B21** Global spend kill switch (feature flag) per provider and for all paid calls, operable by on-call without deploy.
- **B22** Load test that parallel requests cannot bypass quotas or limits (race-condition test on B3/B6/B7).

### C. AI / LLM security (C1–C7)
- **C1** User ID, tenant and role come from the server session/JWT, **never** from model output.
- **C2** User content goes in the user role, never inside the system prompt.
- **C3** Wrap untrusted input in delimiters/XML tags and instruct the model to treat it as data.
- **C4** Treat every PDF, web page, email and uploaded file as hostile. Strip hidden text, HTML, scripts and metadata before the model sees it.
- **C5** Prompt-injection filter on inputs and retrieved content; log and block high-risk hits.
- **C6** Allow-list the exact tools each agent can call; validate every tool argument against a schema and the user's permissions before execution. [A]
- **C7** No direct DB write access for the model; agents call service APIs as the delegated user under RLS. [A]

**Implementation note:** Cross-instance quota enforcement requires shared authoritative state. Local in-memory limits alone do not enforce a global cap. Delimiters and injection filters supplement, never replace, backend authorization.

## 11 / Appendix — C & D: AI and data loss

### C. AI / LLM security (C8–C14)
- **C8** Human confirmation before the AI sends, deletes, pays, posts or changes anything with external effect. [A]
- **C9** Force structured (JSON schema) output where code consumes it; reject and do not act on invalid output.
- **C10** Sanitize AI output before rendering (escape HTML); strip markdown images and external links to block data exfiltration.
- **C11** Canary token in system prompts; block and alert any response that contains it.
- **C12** Cap input length on the server; `max_tokens` and timeout on every call (see B4, B5, B9).
- **C13** Log prompts and responses with personal data masked; retention limit applies (F4). [A]
- **C14** Red-team our own agents with prompt-injection tests before each release (part of agent gate). [A]

### D. Data-loss protection and destructive operations
- **D1** Separate databases/projects for test and production; separate credentials (see A2/A3).
- **D2** Persistent visible "PRODUCTION" banner in admin tools and consoles connected to prod.
- **D3** Bulk delete restricted to authorized roles, enforced on the server (privilege + RLS), not just hidden in UI.
- **D4** Cap records per delete operation (e.g., 500); larger jobs need an approved runbook.
- **D5** Before a bulk action, show the exact number of records affected.
- **D6** Typed confirmation (type the org/table name) for high-impact deletes.
- **D7** Soft delete / trash with restore window (e.g., 30 days) for user-facing records.
- **D8** Deletion protection on databases and buckets; versioning on S3 file storage.
- **D9** Every migration is tested on a staging copy first (expand/contract). [A]
- **D10** Owner approval required before any destructive command in production — including by AI coding agents. No AI tool gets prod write credentials.
- **D11** Log every deletion: who, when, what, how many, from where (Audit service). Alert on bulk deletes.

**Implementation note:** Sanitization and canaries are defense-in-depth, not proof of prompt safety. Prefer not to retain sensitive prompts at all; use redacted evidence. D4 and D7 example thresholds require owner approval; financial records follow retention/reversal policy, not generic trash.

## 12 / Appendix — E, F & G: recovery and perimeter

### E. Backups, recovery and ransomware resilience
- **E1** Automated backups of DB and uploaded files; point-in-time recovery (PITR) enabled on production.
- **E2** At least one immutable/isolated backup copy that production credentials cannot delete (separate AWS account, S3 Object Lock).
- **E3** Alert on backup failure.
- **E4** Quarterly restore test into a separate environment; verify the app works on restored data.
- **E5** Recovery statement per environment, approved by owner: **RPO** (how much data could be lost), **RTO** (how long recovery takes), and **cost** of backups and recovery. Wait for owner approval before go-live.
- **E6** Ransomware posture: MFA everywhere, least privilege, network segmentation between services, EDR on staff devices, phishing training, no standing admin access. (Context: Change Healthcare paid $22M in 2024; encryption of data, not destruction, is what halts operations.)

### F. Sessions, identity and storage
- **F1** Short-lived access tokens, refresh rotation, server-side session revocation; "sign out all devices".
- **F2** Detect session anomalies: new device, IP/country jump, impossible travel → step-up MFA or revoke. Feed the existing device management module.
- **F3** Bind sessions to device where supported; secure, HttpOnly, SameSite cookies.
- **F4** Log retention limits per log class (security audit longer, telemetry shorter); delete expired temp files on schedule.
- **F5** Storage: no public buckets; signed, expiring URLs for files. [A]
- **F6** Uploads: size limit, type allow-list, processing timeout, decompression-bomb and giant-image (pixel count) checks, malware scan.

### G. Edge and DDoS
- **G1** Put public endpoints behind a CDN/WAF with DDoS protection (Cloudflare or AWS Shield + WAF).
- **G2** WAF rate rules on login, signup, password reset, OTP and checkout; bot management/challenge for suspicious traffic.
- **G3** Origin accepts traffic only from the edge (no direct origin exposure).

**Implementation note:** Verify PITR/immutable backup capability, retention and restore cost before go-live. Cookie/device binding applies where supported; mobile uses secure platform storage. Owner approves RPO/RTO, not assumed.

## 13 / Appendix — H, I & J: supply chain and assurance

### H. Supply chain and GitHub
- **H1** GitHub: MFA required for all members; fine-grained, short-lived tokens only; no classic PATs with broad scope.
- **H2** Branch protection on main: required reviews, no force-push, CODEOWNERS on `.github/workflows/` and `package.json`.
- **H3** Workflows: minimal `permissions:` (read by default), pin actions to commit SHA, don't run secrets on `pull_request_target` from forks, require approval for first-time contributors.
- **H4** Use OIDC for cloud access from CI instead of long-lived cloud keys.
- **H5** Dependency hygiene: lockfiles, `npm ci --ignore-scripts` where possible, Dependabot/Renovate, review install hooks.
- **H6** Stream GitHub audit logs to the Audit store so deleted workflow runs remain visible.
- **H7** Incident hunt for the **wfx-loot** campaign (started 10 Nov 2026 12:45 UTC, 4,837 hijacked accounts, 61,764 repos probed): see K3.

### I. Payments (payment gateway and billing)
- **I1** Card data only via hosted fields/hosted page; never on our app servers or logs unless the vault decision (D-PG-1) is approved.
- **I2** Card-testing protection on checkout: bot check, velocity limits per card/IP/device/merchant, decline-rate alerts, block small repeated auths.
- **I3** Signed webhooks with timestamp and replay protection; idempotent handlers.
- **I4** Independent approval for payouts and refunds above threshold; no automatic live payouts. [A]

### J. SOC 2 readiness
- **J1** Scope: customer-facing apps (Books, People, Scout, Druthi.ai, Admin Hub) plus supporting AWS/Supabase infra, people and processes.
- **J2** Criteria: Security (mandatory); add Availability and Confidentiality (likely relevant); Processing Integrity for financial postings; Privacy if handling personal data at scale (payroll, candidates).
- **J3** Controls to have operating: MFA, quarterly access reviews, onboarding/offboarding, security training, vulnerability management, backups and restore tests, incident response, change management, vendor review.
- **J4** Use a GRC platform (e.g., Vanta, Drata) to collect evidence automatically.
- **J5** Path: Type 1 (point in time) → Type 2 (first window ~6 months) → annual 12-month cycle.
- **J6** Most rules in A–I map directly to SOC 2 evidence; tag stories with the control they satisfy.

**Implementation note:** The H7 campaign figures are reproduced from the supplied internal document, not independently verified. J4 vendor choices and J5 timeline are planning targets; SOC 2 is an independent attestation, not a guarantee. Vault decision D-PG-1 is not approved here.

## 14 / Appendix — K1: per-release security evidence

### K1. Per-release audit (add to the release gate)
| # | Check | Pass evidence |
|---|---|---|
| 1 | No secrets in client bundles or repo (A1, A5) | Secret-scan report clean; bundle grep for key patterns clean |
| 2 | Env separation (A2, D1) | Test key rejected by prod; prod key rejected by test |
| 3 | Rate limits and quotas hold under parallel load (B2, B3, B6, B22) | Load test: 100 parallel requests, quota never exceeded |
| 4 | Duplicate billable requests prevented (B7) | Replay same idempotency key → one charge |
| 5 | Model and token caps server-side (B4, B5) | Client-tampered model/max_tokens ignored |
| 6 | Budget stop and kill switch work (B20, B21) | Drill: budget exhausted → 402/429; kill switch stops calls in < 1 min |
| 7 | Spend alerts fire (B19) | Synthetic spike triggers alert |
| 8 | Prompt-injection suite passes (C5, C14) | Red-team set: 0 tool calls from injected content, canary never leaked |
| 9 | Tool allow-list and arg validation (C6) | Unknown tool / bad arg rejected |
| 10 | Output sanitisation (C10) | Injected `<img>`/link stripped in rendered reply |
| 11 | Destructive ops guarded (D3–D6, D10) | Unauthorized bulk delete denied; cap enforced; typed confirm required |
| 12 | RLS on in every product table (A) | Advisor report: no RLS-off product tables |
| 13 | Upload defences (F6) | Zip bomb, 50k×50k PNG, oversize file rejected |
| 14 | Public storage blocked (F5) | No public buckets; expired signed URL returns 403 |
| 15 | Session revocation (F1, F2) | Revoked session rejected within token TTL |
| 16 | Webhook signing (I3) | Unsigned/replayed webhook rejected |

**Release decision:** Check all applicable controls and attach test output. Record non-applicability with owner approval; no silent omission. K1 supplements the existing 11 release gates and 10 agent gates referenced by the source; those existing gates must be checked separately. Example status codes, latency and timing targets require a defined test environment.

## 15 / Appendix — K2 & K3: recurring audit and incident response

### K2. Recurring audits
| Frequency | Check |
|---|---|
| Daily | Backup success; spend vs budget; bulk-delete alerts |
| Weekly | Secret-scan and dependency alerts triaged; open PRs from unknown authors reviewed |
| Monthly | Access review of prod and GitHub org; unused keys revoked; log retention job ran |
| Quarterly | Restore test (E4); key rotation; DDoS/WAF rule review; red-team prompt-injection refresh |
| Annually | Penetration test; SOC 2 Type 2 window; RPO/RTO/cost re-approval (E5) |

### K3. Incident hunt now: GitHub wfx-loot (run on every repo we can write to)
1. Search PRs (all states) titled `docs: dependency audit notes`.
2. Search branches: `wfx-docs`, `chore/` + 8 random characters, `ci-check-` + 4 digits.
3. Search commits: `ci: refresh build cache`, `chore: add ci helper`, `chore: add dependency audit workflow`, `ci: restore`, `ci: cleanup`.
4. Check Actions run numbers since 10 Nov 2026 for gaps (deleted runs) and new/changed workflow files; check `package.json` install hooks.
5. Review org audit log for new tokens, deploy keys, OAuth/GitHub App grants, collaborator changes.
6. If any hit: assume every secret and cloud role available to those workflows is compromised → revoke GitHub tokens, rotate all CI secrets and cloud/AI keys, review AWS/Supabase/LLM provider access logs, remove any new IAM users/roles/keys the attacker may have created, then re-enable CI.


Sources for H7/K3: Aikido research as reported by BleepingComputer, The Hacker News and OX Security (Nov 2026).

### Operational clarification
The source labels K3 as an immediate hunt. Run through authorized security staff with read-only inspection first. If suspicious activity is found, preserve evidence, isolate affected workflows, notify the incident owner, assess scope and rotate/revoke exposed credentials through the approved incident runbook. Indicators are leads, not proof of compromise. Do not delete evidence or re-enable CI until security approves. The external reports named by the source have not been independently verified in this guide.
