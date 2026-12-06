# LX Mail Intelligence

**A desktop email workspace prototype with mailbox connectivity, relationship views, and AI-assisted inbox workflows.**

LX Mail Intelligence combines a React and TypeScript interface with a Tauri 2 desktop shell. Optional Cloudflare Workers provide AI chat and SMTP/IMAP relay services. The repository is under active development; capabilities described here are based on the checked-in implementation and should not be read as a production-readiness guarantee.

> **Important security status:** The current Worker APIs do not implement application authentication or tenant isolation, and the email relay accepts caller-supplied mail-server hosts. Do not expose these Workers as a public production service or use real mailbox credentials until the security work in [Security and operations](docs/SECURITY-AND-OPERATIONS.md) is complete.

## Product at a glance

- Desktop app built with Tauri 2, React 18, TypeScript, and Vite.
- Local account and demo flows, onboarding, inbox, relationships, themes, and settings views.
- Optional SMTP send and IMAP header-fetch through the email-relay Worker.
- Optional AI chat through a Cloudflare Workers AI proxy, with a local fallback response path.
- Cloudflare Worker source and Wrangler configuration are maintained in this repository.

Mailbox and AI functionality depends on external service configuration. Some UI and intelligence content is seeded demo data. IMAP currently fetches selected headers rather than full message bodies, and fetched messages are not yet synchronized into stable conversations. See [Implementation status](docs/IMPLEMENTATION-STATUS.md).

## Repository map

```text
src/                         React application, components, state, styles and utilities
src/data/                    Seeded/demo content
src-tauri/                   Tauri desktop configuration and Rust commands
workers/ai-chat/             Cloudflare Workers AI chat proxy
workers/email-relay/         Cloudflare SMTP/IMAP relay
.github/workflows/           GitHub Actions validation workflow
docs/                        Architecture, status, plans and operator guidance
```

More detail: [Architecture](docs/ARCHITECTURE.md), [Development guide](docs/DEVELOPMENT.md), and [Security and operations](docs/SECURITY-AND-OPERATIONS.md).

## Requirements

- Node.js 20 or later (CI currently uses Node.js 20).
- npm.
- Rust toolchain and platform-specific Tauri prerequisites to run or package the desktop application. Follow the [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your operating system.
- Cloudflare account and Wrangler CLI only if you intend to deploy the Workers.

## Get started

```bash
git clone https://github.com/lx-obsidian-labs/Lx-Mail-Intelligence.git
cd Lx-Mail-Intelligence
npm ci
npm run dev:web
```

Vite serves the browser build at `http://127.0.0.1:1420`. This is useful for interface development; native Tauri commands require the desktop shell.

To run the desktop app:

```bash
npm run dev
```

To type-check and create a production frontend build:

```bash
npm run typecheck
npm run build
```

To preview the generated frontend bundle:

```bash
npm run preview
```

`npm run build` runs TypeScript checking and then Vite. Desktop packaging is configured as:

```bash
npm run desktop:build
```

Desktop packaging requires the Rust and system dependencies for your platform. Packaging has not been verified by the repository's current CI workflow.

## Optional service configuration

The frontend reads these Vite environment variables at build/runtime. Create a local `.env` file as needed; never put passwords, API tokens, or other secrets in `VITE_*` variables because Vite exposes them to browser code.

| Variable | Purpose |
| --- | --- |
| `VITE_CLOUDFLARE_WORKER_EMAIL_URL` | Base URL for the email-relay Worker. |
| `VITE_CLOUDFLARE_WORKER_AI_URL` | Base URL for the AI chat Worker. |
| `VITE_SMTP_HOST`, `VITE_SMTP_PORT`, `VITE_SMTP_SECURE`, `VITE_SMTP_USER` | Optional SMTP defaults used by the email client configuration helper. |
| `VITE_IMAP_HOST`, `VITE_IMAP_PORT`, `VITE_IMAP_SECURE`, `VITE_IMAP_USER` | Optional IMAP defaults used by the email client configuration helper. |

The email client sends mailbox passwords in HTTPS request bodies when users connect, send, or fetch. The Worker can also be configured with `SMTP_PASSWORD` and `IMAP_PASSWORD` Cloudflare secrets, but these are shared Worker-level credentials rather than a user or tenant authentication system. Do not configure production secrets until the service is appropriately access-controlled.

The AI Worker uses the Cloudflare Workers AI binding declared in `workers/ai-chat/wrangler.toml`. An optional `AI_MODEL` Worker variable selects the primary model; otherwise the Worker uses the model defaults in its source.

## Quality checks

```bash
npm run typecheck
npm run build
```

GitHub Actions runs those two checks for pull requests targeting `main` and pushes to `main` or `feature/**`. There is currently no npm test script or automated Worker protocol test suite. Do not report tests or desktop packaging as passing unless they have actually been run.

## Documentation

- [Architecture and data flows](docs/ARCHITECTURE.md)
- [Development guide](docs/DEVELOPMENT.md)
- [Security and operations](docs/SECURITY-AND-OPERATIONS.md)
- [Implementation status](docs/IMPLEMENTATION-STATUS.md)
- [Production overhaul plan](docs/PRODUCTION-OVERHAUL-PLAN.md)
- [Next-generation roadmap](docs/NEXT-GENERATION-ROADMAP.md)

## Project status

This is an evolving prototype, not a fully hardened mail client or hosted multi-user service. The current documented gaps include incomplete MIME/body retrieval, unstable message threading and synchronization, no server-side application authentication or tenant isolation, no persistent secure credential vault, and a permissive Tauri CSP configuration. Review the status and security documents before using real accounts or deploying a Worker.

## Maintainers

LX Obsidian Labs — [GitHub](https://github.com/lx-obsidian-labs)
