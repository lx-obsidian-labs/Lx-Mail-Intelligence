# LX Mail Intelligence — Production Overhaul Plan

## Baseline
Audited the current `main` branch at commit `59718bb7a0a1603d9fefb9fda9364dcc7f528f2f` (3 December 2026). The application is a React 18 + TypeScript + Vite + Tauri 2 desktop client, with Cloudflare Workers for SMTP/IMAP relay and AI chat.

This is an additive rebuild on a feature branch. Keep `main` intact until each phase passes checks and is reviewed.

## Confirmed defects and architectural risks

### P0 — Mail identity and transport correctness
- **Sender names resolve to Unknown:** fetched threads store raw email addresses in `participants`, but `getContact()` only searches seeded contact IDs. The message's `from` field is a generated `ext-...` ID, which also cannot resolve to a contact. Introduce a real Contact/Participant identity model keyed by normalized email; resolve display name from RFC 5322 display-name, address book, and safe fallback (never the literal Unknown when an address exists).
- **SMTP/IMAP usernames are conflated:** the UI collects `smtpUser` and `imapUser`, but the Worker authenticates both protocols using one `email` field. Pass protocol-specific usernames end-to-end.
- **Security mode contract is inconsistent:** UI offers auto/SSL/STARTTLS/none but the client sends only legacy booleans. The Worker treats every non-SSL connection as STARTTLS-capable; explicit none and auto are not faithfully represented. Define one enum contract and implement explicit TLS negotiation and downgrade refusal.
- **Fetch only retrieves headers:** IMAP requests HEADER.FIELDS and returns an empty body. The UI therefore cannot show real message content. Implement MIME-aware body/attachment parsing, charset and transfer-encoding decoding, multipart/alternative selection, and safe HTML rendering.
- **Fetch does not preserve threads:** each fetched message becomes a separate thread. Use Message-ID, In-Reply-To, References, UIDVALIDITY and UID to group and sync deterministically.
- **Empty fetch leaves stale state:** when no messages are returned, the previous inbox remains visible. Distinguish empty mailbox from fetch failure and update state safely.

### P0 — Security and abuse resistance
- Email and AI Workers currently return wildcard CORS and have no application authentication/rate limiting.
- Email relay accepts caller-provided SMTP/IMAP hosts and ports. Add authenticated, tenant-scoped requests, destination validation/egress controls, rate limits, payload limits, and abuse monitoring to prevent relay abuse and server-side request forgery.
- Validate recipient addresses and SMTP command/header values; reject CR/LF injection and malformed payloads.
- Remove unauthenticated diagnostic access from production; redact server errors and never expose credentials or secrets.
- Define secure credential lifecycle. Current mailbox password is memory-only and lost on reload, while mailbox account configuration is stored in localStorage. Do not silently persist mailbox passwords; implement a deliberate OS credential-vault/session strategy.
- Configure a restrictive Tauri CSP and least-privilege capabilities; current `csp: null` needs remediation.
- The current login/register is device-local localStorage authentication, not a multi-user identity system. Clearly label demo/local mode until a real auth service exists.

### P1 — UI and workflow
- Establish a coherent responsive design system: spacing/type/color tokens, consistent components, keyboard focus, empty/loading/error states, accessible contrast, and compact desktop/tablet layouts. Current Tauri minimum width is 1080px.
- Add a first-class **Compose** action in the app shell and Inbox. Include To/Cc/Bcc, contact autocomplete, subject, rich/plain-text body, signature, attachment handling, drafts, discard confirmation, and send status.
- Keep reply and compose on a shared validated message editor, but retain correct reply headers and recipient semantics.
- Add sent-mail visibility only when the backend can confirm and synchronize Sent folder state; do not optimistically claim delivery.
- Improve inbox rows with resolved sender identity, multi-participant labels, attachment indicators, unread state, and reliable timestamps.
- Replace hard-coded “Alex Morgan” / “Acid Labs” identity fallbacks and seeded demo contacts from production views.

### P1 — Intelligence quality
- Separate demo fixtures from production data. Current AI context mixes live thread state with seeded contacts/insights, and local fallback answers are hard-coded to mock data.
- Build intelligence from synchronized real messages: follow-up detection, intent/opportunity/risk classification, relationship timelines, and evidence-linked summaries.
- Every insight must cite the source message/thread and show confidence/why it was generated. Never fabricate revenue, dates, names, or commitments.
- Add user controls for AI processing, data minimization, retention, and deletion.

### P2 — Reliability and release engineering
- Add unit tests for address parsing, identity resolution, MIME decoding, threading, SMTP validation, and state transitions.
- Add Worker integration tests with protocol fixtures and failure/timeout cases.
- Add frontend component tests, end-to-end compose/reply/mailbox tests, and GitHub Actions for typecheck/build/test.
- Replace the stale `build_output.txt` failure snapshot with reproducible CI results; current file records a Cargo.toml comma parse error, while the current Cargo.toml must be revalidated.
- Add structured, redacted observability, health checks, deployment/version compatibility, backup/restore, and release documentation.
- Review and remove unrelated `src/data/backupMovies.ts` if confirmed unused.

## Implementation sequence

1. **Design/UI foundation:** redesign the shell, navigation, inbox list/detail, responsive behavior, and interaction states. Add a visible Compose entry point and shared composer UI.
2. **Identity correctness:** normalize addresses; parse display names; resolve contacts by email; preserve unknown-but-valid addresses; unify participant rendering across inbox, message bubbles, relationships, and AI context.
3. **Mail protocol contract:** protocol-specific usernames; explicit security enum; TLS-first behavior; safe host/port validation; protocol tests.
4. **Real mailbox engine:** IMAP UID-based synchronization, full MIME parsing, attachments, conversation threading, pagination, folders, read/star/archive synchronization where supported.
5. **Compose and delivery:** To/Cc/Bcc validation, drafts, attachments, signatures, HTML/plain-text alternatives, send result semantics, Sent folder sync.
6. **Security/auth:** authenticated Worker API, tenant boundaries, rate limiting, destination controls, secrets/credential lifecycle, Tauri CSP/capabilities, real account auth decision.
7. **Intelligence:** live-mail-only grounding, explainable signals, relationship intelligence, follow-up workflows, user privacy controls.
8. **Verification/release:** automated tests, CI, build, Tauri packaging, migration notes, rollback and release checklist.

## Acceptance criteria
- No sender is displayed as Unknown when a valid address or parsed display name exists; unknown contacts show a stable, readable address fallback and can be saved as contacts.
- SMTP and IMAP can use different usernames and explicitly selected TLS modes; no silent plaintext downgrade.
- Real fetched messages show decoded body content and attachment metadata; related messages group into stable conversations.
- Compose can send to validated recipients with Cc/Bcc and attachments; drafts survive navigation and app restart without leaking credentials.
- No unauthenticated public relay or unrestricted arbitrary-host socket access remains.
- Live intelligence uses only synchronized mailbox data and links every claim to its source.
- Typecheck, unit/integration tests, frontend build, and desktop package all pass before merge.

## Known verification limits
This is a source-level audit of the repository. No live mailbox credentials, production Worker secrets, or deployed service access were used. Therefore SMTP/IMAP behavior and deployment configuration still require integration tests in a controlled test mailbox. Do not deploy security-sensitive Worker changes until authentication and egress controls are in place.
