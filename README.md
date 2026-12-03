# LX Mail Intelligence

LX Mail Intelligence is a desktop-first email workspace with IMAP/MIME ingestion, SMTP sending, and an AI-assisted relationship and communication layer.

## Development setup

1. Copy `.env.example` to `.env.local`.
2. Set `VITE_NEON_AUTH_URL` to the Neon Auth URL shown in `docs/NEON-AUTH-SETUP.md`.
3. Set `VITE_CLOUDFLARE_WORKER_EMAIL_URL` after the email relay has been deployed.
4. Install and validate:

```sh
npm install
npm test
npm run typecheck
npm run build
npm run dev:web
```

The desktop application uses Tauri 2. The email relay is a separate Cloudflare Worker under `workers/email-relay`.

## Security notes

- Neon Managed Auth is the identity provider; the frontend must never contain a Neon server key or database credential.
- Protected email relay endpoints require a Neon Auth bearer JWT.
- Configure the Worker `MAIL_SERVER_HOSTS` allowlist with exact approved SMTP/IMAP hostnames before use.
- Never commit mailbox passwords or local environment files.
- See `docs/NEON-AUTH-SETUP.md` and `docs/IMPLEMENTATION-STATUS.md` for integration status and known limitations.

## Current development branch

The IMAP/MIME and Neon Auth work is in `feature/imap-mime-engine`. It has not been merged into `main` or deployed.
