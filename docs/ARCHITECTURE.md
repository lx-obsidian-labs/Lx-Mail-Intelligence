# Architecture

This document describes the checked-in structure and request paths of LX Mail Intelligence. It distinguishes implemented code paths from planned product behavior; see [Implementation status](IMPLEMENTATION-STATUS.md) for known gaps.

## System context

```mermaid
flowchart LR
  User[User] --> UI[React + TypeScript frontend]
  UI --> Store[AppContext and browser local storage]
  UI -->|HTTPS JSON| Email[Cloudflare email-relay Worker]
  Email -->|SMTP / IMAP over TLS| Mail[User mail server]
  UI -->|HTTPS JSON| AI[Cloudflare AI chat Worker]
  AI -->|Workers AI binding| Model[Cloudflare Workers AI]
  UI --> Shell[Tauri 2 desktop shell]
  Shell --> Native[Rust commands]
```

The browser-facing frontend can run independently through Vite. The desktop build wraps the same frontend in Tauri and exposes Rust commands. The current React email utility calls the email Worker directly; the Rust source also defines commands that proxy requests to a Worker URL. Do not assume every UI action is routed through those Rust commands.

## Frontend layers

- `src/main.tsx` starts the React application and providers.
- `src/App.tsx` selects the login, onboarding, or workspace stage.
- `src/components/` contains auth, layout, settings, common, intelligence, and workspace views.
- `src/state/AppContext.tsx` owns workspace state and actions, including inbox interactions, mailbox requests, local demo content, and AI chat.
- `src/data/` contains seeded content; this data is not synchronized mailbox evidence.
- `src/utils/email.ts` builds requests to the email Worker.
- `src/utils/ai.ts` calls the AI Worker when configured and falls back to local seeded-data answers otherwise.
- `src/utils/auth.ts` implements device-local account/session behavior using browser storage and Web Crypto; it is not a remote identity provider.

The browser `localStorage` persistence is used for workspace/demo state, account/session metadata, theme, and mailbox configuration. The mailbox password is held in an in-memory reference in the app state and is not retained across reloads. This is not equivalent to an OS credential vault.

## Desktop shell

`src-tauri/` contains the Tauri 2 configuration and Rust backend. The configured window has a 1440 × 920 initial size and a 1080 × 700 minimum size. `src-tauri/src/lib.rs` registers `test_email_connection`, `send_email`, and `fetch_emails` commands. They read `CLOUDFLARE_WORKER_EMAIL_URL` from the process environment and proxy HTTP requests.

The current Tauri configuration sets `app.security.csp` to `null`. Treat this as a release hardening issue, not as a recommended deployment setting. The default capability grants `core:default` to the main window.

## Email relay flow

The frontend sends JSON requests over HTTPS to the email Worker. Mailbox passwords are included in request bodies for connection checks, sending, and fetching, unless shared Worker secrets are used instead. The Worker opens SMTP/IMAP sockets with Cloudflare's `cloudflare:sockets` API. When the configured mode is not implicit TLS, it requires the mail server to advertise STARTTLS before authenticating.

Implemented routes in `workers/email-relay/index.js`:

| Method | Route | Current purpose |
| --- | --- | --- |
| `GET` | `/api/email/health` | Reports Worker identity/version and whether shared SMTP/IMAP secrets are configured. |
| `POST` | `/api/email/diag` | Opens a socket and returns a server greeting and elapsed time. This diagnostic is unauthenticated in the current source; do not expose it publicly. |
| `POST` | `/api/email/test` | Tests SMTP and IMAP login using request fields and/or Worker secrets. |
| `POST` | `/api/email/send` | Sends a plain-text or HTML message using SMTP. |
| `POST` | `/api/email/fetch` | Selects INBOX and retrieves selected headers for recent messages using IMAP. |

The worker currently permits wildcard CORS. It has no application authentication, tenant isolation, or rate limiting. Since it accepts caller-supplied mail-server hostnames, deployment also requires outbound destination controls to prevent abuse. See [Security and operations](SECURITY-AND-OPERATIONS.md).

### Current mail limitations

- IMAP fetch requests `SUBJECT`, `FROM`, `TO`, and `DATE` headers; returned message bodies are empty.
- The UI displays fetched messages as individual generated threads. Stable IMAP UID synchronization and conversation threading are not implemented.
- A basic plain-text/HTML send path exists. Draft persistence, attachment handling, Cc/Bcc workflow, and reliable Sent-folder reconciliation are not established.
- Server success responses have not been independently verified against real mail providers in this documentation pass.

## AI flow

`src/utils/ai.ts` sends a bounded message history and a text context to `/api/ai/chat` when `VITE_CLOUDFLARE_WORKER_AI_URL` is configured. If no endpoint is configured or a request fails, the frontend uses a local response helper backed by seed threads and seed insights.

The AI Worker validates and truncates message/context input, constructs a system prompt, calls the configured Cloudflare Workers AI model, and tries a fallback model if the primary fails. Its health route returns the active model setting. The current Worker uses wildcard CORS and does not authenticate callers. The frontend context can include local/demo-derived data; it should not be represented as verified live-mail intelligence.

## Build and delivery

The frontend build is `tsc --noEmit && vite build`, outputting `dist/`. In Tauri configuration, `beforeBuildCommand` invokes this build and `frontendDist` points to `../dist`. Worker deployments are separate and use the Wrangler files in each Worker directory.

The GitHub Actions workflow currently performs frontend typechecking and a production Vite build on Node.js 20. It does not test Worker protocol behavior or package the desktop app.
