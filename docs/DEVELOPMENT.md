# Development guide

This guide covers local setup, the main development commands, repository conventions, and current verification limits.

## Prerequisites

- Node.js 20+ and npm.
- Rust and operating-system dependencies required by Tauri 2 for desktop development or packaging. See the [official Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).
- Cloudflare Wrangler and an appropriately configured account only for Worker deployment.

## Install and run

```bash
npm ci
npm run dev:web
```

Vite binds to `127.0.0.1:1420` and uses a strict port. For the Tauri desktop shell:

```bash
npm run dev
```

The Tauri dev command runs the Vite frontend through the `beforeDevCommand` configured in `src-tauri/tauri.conf.json`.

## Available npm scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Tauri desktop development workflow. |
| `npm run dev:web` | Start the Vite frontend only. |
| `npm run build` | Type-check with `tsc --noEmit`, then build the frontend into `dist/`. |
| `npm run typecheck` | Run TypeScript checks only. |
| `npm run preview` | Preview the built frontend with Vite. |
| `npm run desktop:build` | Package the Tauri application for the current host/configuration. |
| `npm run tauri` | Invoke the Tauri CLI. |

No test script is defined in `package.json` at this time.

## Optional frontend environment

Create a local `.env` file for endpoint configuration when working with deployed or local Workers:

```dotenv
VITE_CLOUDFLARE_WORKER_EMAIL_URL=https://your-email-worker.example.workers.dev
VITE_CLOUDFLARE_WORKER_AI_URL=https://your-ai-worker.example.workers.dev
```

Do not put passwords or secrets in a `VITE_*` variable: those values are bundled into frontend code. For endpoint and security caveats, see [Security and operations](SECURITY-AND-OPERATIONS.md).

## Worker development

Each Worker is independent and has its own Wrangler configuration:

```bash
cd workers/ai-chat
npx wrangler dev
```

```bash
cd workers/email-relay
npx wrangler dev
```

The AI Worker declares an `AI` binding. The email Worker uses Cloudflare socket support for SMTP/IMAP connections. Local development may require Cloudflare's supported runtime and suitable test mail infrastructure. Never use real mailbox credentials in an uncontrolled local or shared environment.

Deployments require Cloudflare account access and explicit review of secrets, routes, CORS, authentication, rate limiting, and egress controls. The current Worker code is not safe to publish as an unrestricted public relay; the documented commands are for controlled development and do not imply production readiness.

## Code organization

- Add or update UI in `src/components/` and keep view-specific work in its existing feature folder.
- Use `src/state/AppContext.tsx` for application-wide actions and state only when they genuinely span views.
- Keep API request handling in the relevant `src/utils/` client and keep response types aligned with `src/types/`.
- Keep Cloudflare Worker behavior in its matching `workers/<worker>/` directory.
- Keep Tauri configuration and Rust command changes in `src-tauri/`.
- Update documentation when changing API contracts, local storage behavior, service configuration, or release procedures.

## Verification

Run before submitting frontend changes:

```bash
npm ci
npm run typecheck
npm run build
```

The checked-in GitHub Actions workflow currently runs typecheck and frontend build on Node.js 20. No automated Worker integration tests, frontend unit tests, or desktop package checks are configured. Include the exact commands and results you ran in a change summary; do not infer passing checks from source inspection alone.

## Troubleshooting

- **Vite reports the port is occupied:** stop the process using port `1420`; the server is configured with `strictPort: true`.
- **Email features report an unconfigured relay:** set `VITE_CLOUDFLARE_WORKER_EMAIL_URL` to the intended Worker base URL and restart the frontend process.
- **AI uses local answers:** configure `VITE_CLOUDFLARE_WORKER_AI_URL`, verify the Worker health route, and inspect browser/network errors. Local fallback answers use seeded content.
- **Desktop build fails before Rust compilation:** verify the platform-specific Tauri prerequisites and Rust toolchain are installed.
