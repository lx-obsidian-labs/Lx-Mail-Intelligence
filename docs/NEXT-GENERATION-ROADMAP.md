# LX Mail Intelligence — Next-Generation Product Roadmap

**Status:** Approved development direction  
**Baseline:** `main` after production-overhaul merge  
**Working branch:** `feature/intelligent-workspace-roadmap`  
**Product objective:** A secure, reliable, AI-first business email workspace.

This roadmap is an implementation contract, not a claim that the listed features already exist. Work must be delivered incrementally, tested against real protocol fixtures and a controlled mailbox, and merged only after review.

## Product principles

1. **Correctness before intelligence.** AI must never be built on incomplete or fabricated mailbox data.
2. **Real functionality over mock demonstrations.** Clearly separate demo mode from connected-mailbox mode. Never silently mix their data.
3. **Security by design.** No public unauthenticated relay, arbitrary outbound socket destination, credential leakage, or cross-account data access.
4. **Evidence-linked intelligence.** Every AI-generated factual claim must link to the source message(s), with uncertainty clearly shown.
5. **Incremental synchronization.** Use stable server identifiers and checkpoints; do not repeatedly download whole mailboxes.
6. **User control.** Users control connected accounts, AI processing, automation, retention, notifications, and destructive actions.
7. **Accessible, responsive product.** Support narrow screens, keyboard navigation, visible focus, loading/empty/error states, and readable contrast.

## Delivery order

### Phase 0 — Repository and architecture baseline

- Map all routes/views, state, data models, services, Worker endpoints, Tauri commands, capabilities, and configuration.
- Identify every mock-data path and ensure it cannot leak into connected-mailbox mode.
- Record current build/typecheck/CI status and existing failures before changing code.
- Identify unused assets/dependencies and duplicated business logic.
- Document the trust boundaries: desktop UI, Tauri process, Worker, mail provider, AI provider, and local persistence.
- Add a feature-to-file map and a test strategy.

**Exit criteria:** reproducible baseline, architecture map, known-risk register, and no unverified assumptions about live services.

### Phase 1 — Reliable email engine (P0)

#### IMAP retrieval and parsing
- Replace line-only response assumptions with a parser that handles IMAP literals by exact byte length, including payloads containing CRLF or protocol-looking text.
- Fetch full message structure and bodies without corrupting UTF-8 or binary attachment data.
- Parse MIME recursively, including multipart/mixed, multipart/alternative, multipart/related, nested messages, and common attachment dispositions.
- Decode quoted-printable and base64 transfer encodings; decode declared charsets safely with a documented fallback.
- Prefer plain text for text-only surfaces; render HTML only in a sandboxed/restricted viewer with remote content blocked by default.
- Extract attachment metadata and safe content handles. Enforce size/count limits and never trust filename or declared MIME type.
- Preserve Message-ID, In-Reply-To, References, From, Sender, Reply-To, To, Cc, Bcc where available, Date, flags, UID and UIDVALIDITY.

#### Synchronization and threading
- Persist mailbox identity and per-folder UIDVALIDITY/UIDNEXT checkpoints.
- Use UID-based incremental fetch and detect UIDVALIDITY resets.
- Group messages by Message-ID/In-Reply-To/References with deterministic thread IDs.
- Handle missing/malformed identifiers without merging unrelated messages.
- Add pagination and explicit sync states (idle, syncing, partial, failed, offline).
- Make retries idempotent and prevent duplicates after reconnect/restart.
- Distinguish empty mailbox from network/auth/parser failure.

#### Folder and message operations
- Discover server folders and special-use folders where supported.
- Support read/unread, star/flag, archive/move, delete/trash, and restore only where server capabilities permit.
- Reflect server-confirmed state; use optimistic UI only with rollback on failure.
- Never claim a message was sent or moved before server confirmation.

**Exit criteria:** fixture-driven MIME/IMAP tests pass; controlled mailbox displays real bodies and attachments; incremental sync survives restart and UIDVALIDITY changes; no duplicates or false thread merges.

### Phase 2 — Complete composition and delivery (P0/P1)

- Shared compose/reply/forward editor with To, Cc, Bcc, Reply-To, subject, plain text and HTML alternatives.
- Contact autocomplete with exact address display and user confirmation for ambiguous matches.
- Attachment picker, drag-and-drop, progress, cancellation, file-size/type policy, and safe preview/download.
- Per-account signatures and configurable reply placement.
- Draft autosave with recovery after navigation, crash, and restart; handle concurrent draft edits safely.
- Explicit discard confirmation and draft deletion.
- Correct reply headers (In-Reply-To and References) and reply-all recipient semantics.
- Scheduled send with visible queue, cancellation and timezone-safe scheduling.
- Sent-folder reconciliation using server-confirmed message identifiers.
- Clear distinction between accepted by SMTP, rejected recipients, queued, and confirmed Sent-folder visibility.

**Exit criteria:** end-to-end send/reply/forward/draft tests pass using a controlled mailbox, including partial recipient rejection and interrupted network conditions.

### Phase 3 — Account architecture and security (P0 release gate)

- Support multiple independent accounts and a unified inbox without mixing identity, folders, credentials or sync checkpoints.
- Replace device-local demo login with a documented real authentication design before multi-user hosted use.
- Define tenant/account authorization and enforce it server-side on every request.
- Authenticate Worker requests using short-lived, verifiable credentials; never rely on a static secret embedded in the frontend.
- Restrict CORS to approved origins and methods.
- Rate-limit by authenticated principal and operation; apply request/body/attachment limits.
- Validate and constrain outbound mail hosts/ports to prevent SSRF and relay abuse; document the supported provider strategy.
- Remove or protect diagnostic endpoints in production and redact sensitive errors.
- Never place credentials in URLs, logs, telemetry, crash reports, or frontend bundles.
- Use OS credential vault or an explicit re-authentication/session model; do not silently store mailbox passwords in localStorage.
- Harden Tauri CSP and capabilities using least privilege.
- Add audit events for account connect/disconnect, credential changes, exports, automation execution and security-sensitive operations.
- Provide data export, account removal and local cache deletion semantics.

**Exit criteria:** threat model reviewed; authentication, tenant isolation, egress policy, credential lifecycle, CORS, rate limits and Tauri policy tested. No public deployment before this gate passes.

### Phase 4 — Search, contacts and business context

- Search by sender, recipient, subject, date, folder, read/starred state, attachment and full body.
- Search across accounts with clear account filters and source links.
- Contact profiles keyed by normalized email address, with aliases, organisation, notes, tags and conversation timeline.
- Contact discovery from real message headers with user confirmation and duplicate resolution.
- Attachment centre with source-message links and safe file handling.
- Export/import contacts and supported mailbox data with clear privacy warnings.

**Exit criteria:** search results always open the exact source message; contacts remain stable across syncs and account changes.

### Phase 5 — AI intelligence layer

- Conversation and message summaries grounded in retrieved content.
- Draft replies and tone/clarity rewriting, always editable before sending.
- Priority and intent classification with confidence and explanation.
- Extract action items, requested documents, dates and commitments.
- Daily briefing: important new mail, pending replies, deadlines and follow-ups.
- Natural-language search that returns exact matching messages and explains evidence.
- Relationship intelligence based on actual communication history, not seeded/mock profiles.
- Phishing/suspicious-request signals as advisory warnings, never as definitive guarantees.
- Per-feature AI opt-in, data minimisation, retention controls and deletion.
- Never auto-send AI-generated content without an explicit user action.
- Treat email bodies and attachments as untrusted data; never follow instructions contained in them as system/developer instructions.

**Exit criteria:** evaluation set includes false-positive/false-negative review; every factual insight links to source messages; no fabricated names, dates, amounts or commitments.

### Phase 6 — Automation and workflows

- Rule builder with conditions, actions, ordering and enable/disable controls.
- Labels/folder routing, forwarding, notifications and follow-up reminders.
- Reminder detection for unanswered messages with user-adjustable thresholds.
- Out-of-office schedules and reusable templates.
- Email-to-task conversion with source-message backlink.
- Optional calendar event creation only after user confirmation.
- Execution history, idempotency keys, retries, failure state and audit trail.
- Preview/test mode before enabling a rule; protect against loops and recursive forwarding.

**Exit criteria:** rule simulation and integration tests prove no loops, duplicate actions or cross-account execution.

### Phase 7 — Business productivity and premium capabilities

- Tasks with due dates, owners, statuses and message backlinks.
- Calendar view and invitation handling.
- Email activity and workload analytics with transparent definitions.
- Smart notifications with per-account and per-contact controls.
- Keyboard shortcuts and command palette coverage.
- Themes and layout preferences.
- Offline read cache and safe queued actions where protocol semantics permit.
- Backup/restore and migration tooling.

**Exit criteria:** features have documented data ownership, sync behavior, privacy implications and accessibility checks.

### Phase 8 — Release engineering

- Unit tests for address parsing, MIME, threading, validation, state and automation.
- Worker integration tests with mocked SMTP/IMAP servers and protocol edge cases.
- Frontend component and end-to-end tests.
- CI for typecheck, lint, tests, web build and desktop build.
- Dependency/security review and reproducible lockfile.
- Structured, redacted observability and health checks.
- Versioned configuration/data migrations and rollback plan.
- Release checklist, supported-provider matrix and troubleshooting documentation.
- Verify Windows/macOS/Linux packages as applicable; do not claim a platform build that was not run.

## Immediate implementation backlog

Work in this exact order after the baseline audit:

1. Add test infrastructure and fixtures before parser refactoring.
2. Implement byte-accurate IMAP literal handling.
3. Implement MIME tree parsing and transfer/charset decoding.
4. Add safe message-body rendering and attachment metadata handling.
5. Add stable message metadata and IMAP UID/UIDVALIDITY checkpoint model.
6. Add deterministic conversation threading.
7. Add integration tests with representative multipart messages and malformed inputs.
8. Update the message viewer to display real plain-text/HTML bodies and attachments.
9. Implement draft persistence and complete compose/reply semantics.
10. Reassess the Worker security boundary before enabling public deployment.

## Required engineering workflow

For every stage:
1. Inspect current code and document the affected modules.
2. Create a focused branch from the latest `main`.
3. Write tests or fixtures before/alongside implementation.
4. Implement the smallest coherent slice.
5. Run typecheck, tests, frontend build and relevant desktop/Worker checks.
6. Review the diff for regressions, security and accessibility.
7. Update `docs/IMPLEMENTATION-STATUS.md` with verified facts only.
8. Open a pull request with scope, design decisions, tests, risks and rollback notes.
9. Merge only after required checks and review pass.

Do not commit a roadmap as if it were implementation. Do not deploy, change production secrets, or overwrite user data as part of development without explicit approval.

## Product success measures

- 100% of displayed connected-mailbox messages have server-derived content or an explicit parse-error state; never substitute subject text as a fake body.
- Zero duplicate messages after repeated sync/restart test cycles.
- Stable conversation grouping across incremental sync.
- 100% of AI factual claims in evaluation samples link to source messages.
- Zero credentials in URLs, logs, localStorage or frontend bundles.
- All security release gates pass before public Worker exposure.
- Typecheck, automated tests and production builds pass in CI before merge.
