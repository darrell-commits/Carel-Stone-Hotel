# Carel Stone

Next.js App Router application built on the original CAREL STONE landing page. It uses MySQL for hotel data, bcrypt for account passwords, database-backed sessions, role-checked internal routes, reservation management, and either offline demo payments or server-side Midtrans Snap.

## Requirements

- Node.js 20.9 or later and npm
- MySQL 8.0+ (Laragon MySQL is suitable)

## Local setup

1. Install packages: `npm install`
2. Copy `.env.example` to `.env.local` and set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`. Keep `PAYMENT_MODE=offline` for local demonstrations.
3. Create the schema using the MySQL client or phpMyAdmin by importing `database/schema.sql`. The script creates the shared `carel_stone` database.
4. Apply any incremental schema updates: `npm run db:migrate`.
5. Seed the room catalogue and internal demonstration accounts: `npm run db:seed`.
6. Start the website: `npm run dev`, then open `http://localhost:3000`.

The Laragon root account shown in `.env.example` is only a local-development example. Use a dedicated, least-privilege MySQL account outside local development, and never commit `.env.local`.

The seed creates these internal demonstration accounts and stores password hashes using bcrypt:

| Role | Username | Password |
|---|---|---|
| Manager | `manager123` | `manager123` |
| Staff/Petugas | `staf123` | `staf123` |
| Admin | `admin123` | `admin123` |

Use the username at `/portal/login`. Running the seed again resets these demo accounts to the listed credentials. These intentionally simple credentials are for local demonstrations only; never use them in production. Guest passwords require at least 8 characters.

Guest routes: `/login`, `/register`, `/rooms`, `/account`. Internal sign-in: `/portal/login`. Admin can create team accounts and update roles at `/portal/admin/users`. Staff has separate operational workspaces at `/portal/staff`: dashboard, reservations/walk-ins, check-in, in-house guests, check-out, and room readiness. Walk-in guest details, front-desk payments, identity verification, check-in/out, and housekeeping transitions are stored in the shared MySQL database. Run `npm run db:migrate` after updating an existing database; it adds the front-desk payment provider and reservation audit fields. Manager reports are available at `/portal/manager/reports`. The MD5 classroom demonstration is isolated at `/learning/md5`; it is not used for account passwords. Landing-page photographs, the supplied Carel Stone monogram, and the original Cormorant Garamond/DM Sans fonts are included locally for offline use.

## Payment modes

- **Offline**: `PAYMENT_MODE=offline`. Payment simulation only updates local demonstration records and never charges money.
- **Midtrans**: set `PAYMENT_MODE=midtrans`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET_KEY`, `MIDTRANS_IS_PRODUCTION`, and `APP_URL`. The Server Key from the dashboard's **Server Keys** list authorizes Snap requests and needs **Snap Checkout: Write** permission. The separate Signature Secret Key verifies notification signatures. Use Sandbox keys when `MIDTRANS_IS_PRODUCTION=false` and production keys only when it is `true`. The current hosted Snap Redirect flow uses the Server Key; the optional Client Key is only needed for a Snap.js popup. Restart the dev server after changing `.env.local`.

  Configure Midtrans notifications to POST to `/api/payments/midtrans/notification`. For local testing, expose port 3000 with `ngrok http 3000`, then set the Midtrans notification URL to `https://<your-ngrok-host>/api/payments/midtrans/notification`. Keep the tunnel running while testing and update the notification URL when its public host changes. `APP_URL=http://localhost:3000` remains suitable for the finish page in a local browser. Only the backend uses the Server Key and confirms payment from signature-verified notifications; the finish/return URL is not proof of payment.

For sandbox testing, set `MIDTRANS_IS_PRODUCTION=false`. No Midtrans credentials are included in this repository.

## Production deployment

This application requires a Node.js server and a reachable MySQL database; do not deploy it as a static export.

Before the first deployment:

1. Provision a hosted MySQL database and a dedicated database user. Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in the hosting provider's secret environment settings, not in GitHub.
2. Set `APP_URL` to the public HTTPS site URL. Configure `PAYMENT_MODE=midtrans` and start with matching Sandbox credentials and `MIDTRANS_IS_PRODUCTION=false`.
3. Create the production database from `database/schema.sql`, then run `npm run db:migrate`. Do not run `npm run db:seed` in production; it creates or resets accounts with demonstration passwords.
4. Configure Midtrans notifications to POST to `https://<public-site-host>/api/payments/midtrans/notification`. For local testing, use the Ngrok instructions above.
5. Run `npm run typecheck`, `npm run lint`, and `npm run build`; the production server starts with `npm run start`.

Keep the Midtrans Server Key and Signature Secret Key private. Switch to production credentials and `MIDTRANS_IS_PRODUCTION=true` only after the Sandbox flow and webhook have been verified.

## Checks

- `npm run typecheck`
- `npm run lint`
- `npm run build`

Database-backed pages and APIs require the schema and a reachable MySQL server. Midtrans sandbox checkout requires valid sandbox credentials and a publicly reachable notification endpoint; without those credentials only the explicitly labelled offline demo mode can be tested.
