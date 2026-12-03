# LX Mail Intelligence — Implementation Status

Updated: 3 December 2026

## Production-overhaul foundation

The production-overhaul work is recorded in the repository history and includes:

- Sender display-name parsing and normalized contact lookup.
- Clearing stale/demo inbox data after a successful mailbox connection.
- Compose Email dialog with validation, send progress and connection awareness.
- Separate public From address and SMTP/IMAP authentication usernames.
- STARTTLS enforcement when implicit TLS is not selected.
- SMTP recipient, subject-header and payload validation.
- Session-only mailbox credentials; no persistent credential vault is claimed.

## IMAP/MIME retrieval milestone — implementation complete

Implemented on `feature/imap-mime-engine`:

- A byte-buffered IMAP socket reader that handles fragmented lines, exact-length literals, binary/NUL bytes, trailing protocol data and truncated streams, with a 25 MB literal ceiling.
- IMAP retrieval using `UID SEARCH` and `UID FETCH`, including UID, UIDVALIDITY, flags and full message literals.
- MIME parsing for unfolded headers, encoded words, multipart bodies, quoted-printable/base64 transfer decoding, declared charsets, text/plain and text/html bodies.
- Attachment metadata extraction, RFC 2231 filename decoding, filename path/control-character sanitisation, a 20-attachment cap and a 10 MB per-attachment processing limit.
- Worker response mapping for stable message identifiers, message headers, body content, flags, attachment availability/reasons and parser warnings. Attachment bytes are intentionally not exposed by the API.
- Frontend message mapping uses server-derived body content and deterministic per-message IDs; empty bodies are not replaced with fabricated subject text.
- Automated MIME fixtures and standalone socket-reader protocol tests are included in the repository test suite.

## Verification

<badge>CI passed</badge>

GitHub Actions validation run **#54** (run ID `47107795272`) completed successfully for commit `57fdecf662456b728b8e8b9954e5544386d234b9`.

Verified jobs/steps:
- Dependency installation
- Email relay MIME tests
- IMAP socket-reader protocol tests
- TypeScript typecheck
- Frontend production build

This confirms automated repository checks for that commit. It does **not** constitute a live mailbox integration test, desktop/Tauri package verification, deployment verification or production security review.

## Security hardening started — mail-server egress allowlist

The relay now fails closed unless each SMTP/IMAP hostname is explicitly listed in the Worker `MAIL_SERVER_HOSTS` variable. It validates hostname syntax, applies protocol-specific port allowlists (SMTP 465/587; IMAP 143/993), and enforces these checks on diagnostics, connection tests, sending and fetching.

Before using the Worker, configure `MAIL_SERVER_HOSTS` with only the exact mail-server hostnames required by the deployment, comma-separated. Do not use wildcards or broad domain suffixes. This is a useful egress restriction, not a complete SSRF defence: production review must still account for DNS resolution/rebinding and Cloudflare network-level controls.

Example (replace with the actual provider hostnames):
```sh
npx wrangler secret put SMTP_PASSWORD
npx wrangler secret put IMAP_PASSWORD
npx wrangler secret put MAIL_SERVER_HOSTS
```
Use a Worker variable rather than a secret for the hostname allowlist if preferred; it is configuration, not a credential. Never commit mailbox passwords.

## Neon Managed Auth integration — code added, verification pending

The frontend now uses the official Neon Auth client for registration, sign-in, session restoration and sign-out. The local account/password-hash implementation has been removed. The local profile is a UI cache only; Neon is the authentication authority.

Email relay requests now attach a short-lived Neon Auth bearer token. The Worker verifies EdDSA JWT signatures against the configured Neon Auth JWKS and checks issuer/expiry before processing protected email endpoints. The health endpoint remains public. Missing Worker Auth configuration fails closed.

The Neon Auth trusted-origin list now includes `http://127.0.0.1:1420` and `http://localhost:1420`. The Worker Wrangler config contains the public Auth URL and JWKS URL. The new `.env.example` and `docs/NEON-AUTH-SETUP.md` document local setup and test cases.

**Not yet verified:** dependency installation/build, sign-up/sign-in against Neon, session restoration in Tauri, token rejection tests, and deployed Worker behaviour. Do not treat this integration as production-ready until those checks pass.

## Remaining work — outside this milestone

1. **Live mailbox validation:** test against controlled SMTP/IMAP accounts, including real-world MIME variations and provider-specific IMAP responses.
2. **Conversation threading:** group messages using Message-ID, In-Reply-To and References; current message records remain independent.
3. **Incremental synchronisation:** persist UIDVALIDITY/UID checkpoints and fetch only changes across restarts.
4. **Attachment access:** authenticated download/preview is not implemented. Do not expose attachment bytes until application authentication, mailbox ownership/tenant isolation and outbound-host controls exist.
5. **HTML safety:** HTML is extracted but must not be rendered as trusted application markup. Add a robust sanitisation and isolated rendering strategy before enabling HTML display.
6. **Worker/API security:** JWT authentication is now implemented in code, but restrictive CORS, rate limiting, abuse monitoring and a complete SSRF review remain release blockers. An exact mail-server hostname/port allowlist has been added, but it is not a complete SSRF defence.
7. **Credential storage:** credentials remain session-only/in-memory; implement an OS credential vault or deliberate secure re-authentication design before promising persistent mailbox access.
8. **AI grounding and desktop hardening:** ensure generated insights cite source messages; review Tauri CSP and least-privilege capabilities.

## Release boundary

The IMAP/MIME retrieval milestone is implemented and its automated CI checks pass. The application is **not production-ready** and this milestone must not be interpreted as authorisation to deploy the Worker publicly. No live mailbox test or deployment is claimed.

The feature branch remains separate from `main`; no merge or deployment is performed as part of this phase close-out.
