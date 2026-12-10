# Overhaul implementation status

Updated: 10 December 2026

## Implemented on `feature/production-overhaul`

- Sender display names are now parsed from RFC-style `Display Name <address>` values.
- Contact lookup now matches normalized email addresses as well as seeded contact IDs.
- Unknown external senders display their parsed name or email address instead of a generic Unknown label whenever the source contains one.
- IMAP fetch now preserves the original From header in participant/message identity instead of replacing it with an opaque synthetic ID.
- A successfully fetched empty mailbox now clears stale inbox data and selection.
- Added a first-class Compose Email dialog in the Inbox with From, To, Subject and Message fields, validation, send progress, connection awareness, and responsive layout.
- Added a separate mailbox From address setting. SMTP and IMAP authentication usernames can differ from the public sender address.
- The frontend now sends `smtpUser` and `imapUser` separately; the Worker authenticates each protocol with its own username.
- SMTP envelope/header From now uses the mailbox address, not necessarily the SMTP login username.
- SMTP and IMAP now refuse to authenticate over plaintext when the server does not advertise STARTTLS. Implicit TLS remains supported through the existing SSL mode.
- The send endpoint validates recipient syntax/count, rejects subject header line breaks, limits message payload size, and the fetch endpoint no longer accepts credentials through GET query parameters.
- Corrected RFC-style folded-header extraction so display-name and subject headers can be unfolded before MIME-word decoding.
- Added a GitHub Actions workflow to run TypeScript typechecking and a production frontend build for PRs and feature-branch pushes.
- The compose dialog now catches unexpected send exceptions and prevents accidental closing while a send is in progress.

## Not yet complete — do not treat this branch as production-ready

1. **Full MIME retrieval and decoding:** current IMAP implementation still fetches only selected headers and returns an empty body. A correct implementation needs literal-length-aware IMAP parsing, MIME multipart parsing, charset/transfer decoding, safe HTML handling, and attachment extraction.
2. **Conversation threading and stable sync:** messages are still represented as independent threads with generated IDs. Implement IMAP UID/UIDVALIDITY sync plus Message-ID, In-Reply-To and References grouping.
3. **Compose parity:** current composer is a basic plain-text send form. Cc/Bcc, rich-text editor, file attachments, signatures, autosaved drafts, and Sent-folder reconciliation remain to be implemented.
4. **Production API security:** the Worker still needs real application authentication, tenant isolation, rate limiting, restrictive CORS, abuse monitoring, and outbound-host/egress controls. Do not expose this relay publicly until these controls are implemented. A token embedded in a frontend bundle is not a secure substitute.
5. **Credential storage:** mailbox credentials remain memory-only. Add an OS credential vault or a deliberate secure re-authentication/session design before promising persistent mailbox access.
6. **AI grounding:** separate mock data from live mailbox data and ensure every generated insight is traceable to source messages.
7. **Desktop hardening:** review and set a restrictive Tauri CSP and least-privilege capabilities.
8. **Automated verification:** GitHub Actions runs frontend typechecking and a production build. Frontend unit tests, Worker protocol tests, and desktop packaging are not part of the current workflow and still need coverage before production release.

## Verification

GitHub Actions [run 47686621500](https://github.com/lx-obsidian-labs/Lx-Mail-Intelligence/actions/runs/47686621500) completed successfully on 6 December 2026 for `main` at commit `24b622e458f09eb0259de36318a906aac4111d2f`. The run installed dependencies, passed `npm run typecheck`, and passed `npm run build` on Node.js 20. This verifies the frontend checks only; it does not verify desktop packaging, Worker protocols, or live SMTP/IMAP behavior. No live mailbox credentials or deployed Worker environment were available.
