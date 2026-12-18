# LX Mail Intelligence

Desktop email workspace prototype (Tauri 2 + React/TypeScript) by **LX Obsidian Labs**.

LX Mail Intelligence explores an AI-assisted inbox experience: a desktop UI for mailbox workflows, relationship/context views, and optional Cloudflare Worker services for AI chat and IMAP/SMTP relay.

> **Status:** Active prototype. Capabilities below reflect checked-in implementation, not production readiness.

## What this demonstrates

- **Desktop app engineering:** Tauri 2 shell + React 18 + TypeScript + Vite frontend.
- **Product UX:** onboarding, inbox, relationships, themes, settings, and demo/local account flows.
- **Integration work:** optional SMTP send and IMAP header fetch via Cloudflare Workers.
- **AI workflow exploration:** optional Workers AI chat proxy with local fallback path.
- **Security awareness:** explicit docs for known limitations and hardening work.

## Current capabilities (evidence-based)

- Desktop UI built with Tauri/React/TypeScript
- Local account/demo flows and seeded intelligence content
- Optional SMTP send / IMAP header fetch through `workers/email-relay`
- Optional AI chat through `workers/ai-chat` (Cloudflare Workers AI binding)
- Architecture/status/security docs in [`docs/`](./docs)

**Known limitations:** IMAP currently fetches selected headers (not full MIME bodies), fetched messages are not yet synchronized into stable conversations, and some UI/intelligence content is seeded demo data.

## Important security status

The current Worker APIs do **not** implement application authentication or tenant isolation, and the email relay accepts caller-supplied mail-server hosts. **Do not expose these Workers as a public production service or use real mailbox credentials** until the security/operations work in [`docs/SECURITY-AND-OPERATIONS.md`](docs/SECURITY-AND-OPERATIONS.md) is complete.

## Tech stack

- Frontend: React 18, TypeScript, Vite
- Desktop: Tauri 2 (Rust host)
- Backend services: Cloudflare Workers (AI chat, email relay)
- Tooling: npm, GitHub Actions (typecheck/build validation)

## Quick start

```bash
git clone https://github.com/lx-obsidian-labs/Lx-Mail-Intelligence.git
cd Lx-Mail-Intelligence
npm ci
npm run dev:web      # browser UI at http://127.0.0.1:1420
# npm run dev        # Tauri desktop shell (requires Rust + Tauri prerequisites)
```

Checks:

```bash
npm run typecheck
npm run build
```

## Configuration (optional)

Vite env vars (never put secrets in `VITE_*`): `VITE_CLOUDFLARE_WORKER_EMAIL_URL`, `VITE_CLOUDFLARE_WORKER_AI_URL`, and optional SMTP/IMAP defaults. Mailbox passwords are sent in HTTPS request bodies when users connect/send/fetch; Worker-level secrets are shared credentials, not a user auth system. See [`docs/SECURITY-AND-OPERATIONS.md`](docs/SECURITY-AND-OPERATIONS.md).

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Development guide](docs/DEVELOPMENT.md)
- [Security and operations](docs/SECURITY-AND-OPERATIONS.md)
- [Implementation status](docs/IMPLEMENTATION-STATUS.md)
- [Production overhaul plan](docs/PRODUCTION-OVERHAUL-PLAN.md)

## Maintainer

[Nathan Vilane](https://github.com/lx-obsidian-labs) / LX Obsidian Labs · vilanenathan@gmail.com
