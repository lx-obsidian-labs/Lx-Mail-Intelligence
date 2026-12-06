# Security and operations

> **Status: not production-ready for real mailbox data or unrestricted public deployment.** This guide records risks visible in the checked-in source and operational boundaries for maintainers. It is not a security certification or penetration-test report.

## High-priority security gaps

The current implementation has several material risks that must be resolved and independently verified before production use:

1. **Worker APIs are unauthenticated.** Both Workers accept requests without application identity or tenant authorization. The current wildcard CORS policy is not access control.
2. **Email relay is an outbound socket proxy.** Callers can supply SMTP and IMAP host/port values. Add strict destination allowlists or equivalent egress controls, authentication, per-user authorization, abuse prevention, and rate limits before deployment.
3. **Diagnostic route is unauthenticated.** `POST /api/email/diag` opens a caller-selected socket and returns connection details. Remove it from production or protect it with appropriately restrictive controls.
4. **Tauri CSP is unset.** `src-tauri/tauri.conf.json` currently sets `csp` to `null`. Define and test a restrictive Content Security Policy before distributing desktop builds.
5. **Account state is device-local.** The current account/session implementation uses browser local storage and Web Crypto. It is not server-side authentication, account recovery, or multi-device identity.
6. **Mailbox credentials have no persistent secure vault.** Passwords are held in memory by the frontend and sent in HTTPS request bodies. Do not persist them in local storage, logs, URLs, analytics, or crash reports. A secure OS credential store or deliberate re-authentication design is still needed.
7. **AI data provenance is incomplete.** Seeded contacts, threads, and insights remain in the application and local fallback. Do not claim that generated answers are grounded in a complete synchronized mailbox until the data path and evidence references are implemented and tested.

These observations are consistent with the outstanding work in [Implementation status](IMPLEMENTATION-STATUS.md) and [Production overhaul plan](PRODUCTION-OVERHAUL-PLAN.md). Re-audit source and deployment settings after changes; a documentation update alone does not close these risks.

## Secret handling

- Never commit mailbox passwords, Cloudflare tokens, API keys, private certificates, or production `.env` files.
- Treat every `VITE_*` variable as public frontend configuration. Worker URLs are configuration, not secrets.
- If using Cloudflare Worker secrets such as `SMTP_PASSWORD` or `IMAP_PASSWORD`, restrict account access, rotate them when exposure is suspected, and understand that shared Worker secrets do not create tenant separation.
- Avoid logging request bodies, authorization material, email contents, or provider credentials. Review Cloudflare observability and retention settings before enabling production traffic.
- Use synthetic accounts and non-sensitive messages for development and demonstrations.

## Deployment review checklist

Do not deploy the email relay for general public use until all applicable items are verified:

- [ ] Worker routes, intended origins, and environment are documented and reviewed.
- [ ] Authentication and per-tenant authorization are enforced server-side.
- [ ] Caller-controlled hosts/ports are restricted to approved mail-provider destinations; arbitrary socket access is blocked.
- [ ] Diagnostic access is removed or restricted.
- [ ] CORS allows only the intended application origins and is not mistaken for authentication.
- [ ] Request size, recipient count, rate, concurrency, and abuse limits are enforced.
- [ ] SMTP/IMAP TLS behavior is tested with representative providers; plaintext credential fallback is rejected.
- [ ] Secrets are provisioned through the secret manager, access is limited, and rotation/revocation procedures are tested.
- [ ] Tauri CSP and capabilities are reviewed using least privilege.
- [ ] Error responses and observability are checked for credential, message-content, and personal-data leakage.
- [ ] Worker protocol tests and desktop build/signing verification are available and pass.
- [ ] Privacy notice, data processing, retention, deletion, and incident-response responsibilities are defined.

## Operational health and limits

- Email Worker health: `GET /api/email/health`. Current response indicates Worker identity/version and whether shared SMTP/IMAP secrets are configured; it does not prove that a mailbox can authenticate or send.
- AI Worker health: `GET /api/ai/health`. Current response indicates Worker identity and the selected/default model; it does not prove a successful completion.
- Use `/api/email/test` only with an authorized, controlled mailbox and only after access controls are in place.
- Avoid sending sensitive message content to the AI Worker until user consent, data handling, provider behavior, retention, and audit requirements are defined.
- The repository CI workflow validates the frontend typecheck and build only. It does not provide production service health or Worker protocol verification.

## Incident response basics

If a credential, Worker endpoint, or mailbox data may have been exposed:

1. Disable or restrict the affected Worker route immediately.
2. Revoke/rotate exposed mailbox credentials and Cloudflare secrets with the relevant provider.
3. Review Cloudflare and mail-provider logs for suspicious requests, without copying sensitive content into public issues.
4. Preserve necessary incident evidence securely and notify affected account owners according to applicable obligations.
5. Fix the root cause, add a regression check, and verify recovery before restoring service.

## Release record template

For each release, record:

- Commit SHA and release identifier.
- Typecheck, frontend build, Worker tests, and desktop packaging results (with logs/links).
- Worker deployment environment and configuration review reference; never include secret values.
- Smoke-test scope and results using controlled test accounts.
- Known limitations, rollback owner, and rollback steps.
- Security/privacy review status and any outstanding acceptance risks.
