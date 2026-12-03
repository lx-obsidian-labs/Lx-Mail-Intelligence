# Neon Auth integration — setup and verification

Updated: 3 December 2026

## Neon project

- Project: `lx-mail-intelligence`
- Project ID: `crimson-bread-62918453`
- Branch: `main`
- Auth provider: Neon Managed Better Auth
- Auth URL: `https://ep-purple-butterfly-bbjlzv2a.neonauth.c-15.us-east-1.aws.neon.tech/lx_mail_intelligence/auth`
- JWKS: `https://ep-purple-butterfly-bbjlzv2a.neonauth.c-15.us-east-1.aws.neon.tech/lx_mail_intelligence/auth/.well-known/jwks.json`

No Neon server key, database connection string or other private credential is included in the frontend or repository.

## Frontend integration

The desktop/web frontend uses the official `@neon/auth` client with `BetterAuthReactAdapter`. Registration and sign-in are performed by Neon Managed Auth. The profile in local storage is only a display cache; it is not accepted as proof of authentication. On startup the app calls `getSession()` to restore the actual Neon session.

The email client obtains a short-lived Managed Auth JWT using `authClient.token()` and sends it as an Authorization bearer token to protected relay endpoints. Mailbox passwords are still submitted only for the individual SMTP/IMAP operation and are not stored by the auth module.

## Local configuration

Copy `.env.example` to `.env.local` (or the environment file used by your Vite workflow), then set:

- `VITE_NEON_AUTH_URL` to the branch Auth URL above.
- `VITE_CLOUDFLARE_WORKER_EMAIL_URL` to the deployed Worker URL when the Worker is ready.

The following local origins have been added to the Neon Auth trusted-origin list:

- `http://127.0.0.1:1420`
- `http://localhost:1420`
- `http://tauri.localhost` (Tauri v2 WebView origin on Windows)

Do not add a wildcard trusted origin. A production origin must be added explicitly after the final app/web origin is selected. The `tauri://localhost` scheme is not accepted by Neon Auth's trusted-origin validator; Tauri's supported `http://tauri.localhost` origin has been added. Confirm this against the actual packaged WebView on each target OS.

## Worker verification

The Worker imports `jose`, loads the configured JWKS, and verifies the bearer JWT signature, EdDSA algorithm, issuer and expiry before it handles any non-health email API endpoint. The user subject is required. Missing Worker Auth configuration fails closed with HTTP 503; missing or invalid bearer tokens return HTTP 401.

The Worker Wrangler configuration contains only public Auth URL/JWKS values. It does not contain a Neon secret key. The Worker must be deployed with the updated dependencies before the protected API can be used.

## Required local checks

Run:

```sh
npm install
npm test
npm run typecheck
npm run build
```

Then test:
1. Register a new account and confirm it appears in Neon Auth.
2. Sign out and sign in again.
3. Restart the app and confirm the Neon session is restored.
4. Try an incorrect password and confirm sign-in fails.
5. Call `/api/email/test`, `/api/email/send`, `/api/email/fetch`, and `/api/email/diag` without a token; each must return 401.
6. Repeat with a valid token; the request should pass authentication and continue to normal mail-server validation.
7. Confirm a token from a different Neon branch/project is rejected.

## Important limitations

- These code changes have not yet been run through GitHub Actions or tested in a local Tauri runtime.
- The Worker has not been deployed. Its Auth check is code-only until deployment.
- The relay still needs a restrictive, exact `MAIL_SERVER_HOSTS` allowlist configured in Cloudflare.
- The current wildcard CORS response remains a production hardening item. Bearer authentication is required on protected endpoints, but CORS should still be restricted to the final app origins.
- This is per-user authentication, not a persistent multi-tenant mailbox database. Mailbox records, owner mapping, quotas and rate limiting still need a separate design before shared/team mailbox features.
- Neon Auth email verification is currently disabled in the provisioned project. Shared Neon SMTP is configured; enable verification before public production signup and verify the email delivery flow.
- Do not deploy or merge until the above checks and remaining security work are complete.
