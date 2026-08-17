# Nifty OI Dashboard

Next.js 14 (App Router) app for Nifty option-chain open-interest analysis.

- **Auth**: NextAuth (Credentials provider, JWT sessions) + MongoDB, register/login pages
- **UI**: shadcn/ui components, dark theme by default (Tailwind CSS variables)
- **Charts**: Chart.js via `react-chartjs-2`
  - Bar chart: change in OI per strike, CE vs PE
  - Line chart: CE vs PE OI-change trend across strikes
- **Broker credentials**: users store/edit their broker API key/secret in Settings; stored
  AES-256-GCM encrypted in MongoDB. A daily session token is generated automatically the
  first time it's needed each day (or manually from Settings), cached ~20h.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in:
   - `MONGODB_URI` — your MongoDB connection string
   - `NEXTAUTH_SECRET` — `openssl rand -base64 32`
   - `CREDENTIALS_ENCRYPTION_KEY` — `openssl rand -hex 32` (must be 64 hex chars)
   - `BROKER_API_BASE_URL` — your broker's REST base URL (defaults to Flattrade's)
3. Run the dev server:
   ```bash
   npm run dev
   ```
4. Visit `http://localhost:3000` → redirects to `/login`. Register an account, then log in.

## Wiring up your real broker

`src/lib/broker.ts` is the single place that:
- generates the daily session token (`generateDailyToken`) — the request/response shape
  in there is a **placeholder based on Flattrade's `QuickAuth` endpoint**; swap in your
  broker's actual login sequence (for Flattrade, this typically means completing the TOTP
  request-code exchange once, then this function can refresh the resulting `susertoken`
  daily as long as it stays valid).
- fetches the option chain (`fetchOptionChain`) and normalizes the response into
  `OptionChainRow[]` — update the field mapping to match your broker's real response.

Until real credentials are saved, `/api/option-chain` serves generated demo data so the
dashboard is fully browsable out of the box. Once you save credentials in Settings, it
switches to live data automatically (and falls back to demo data with an error banner if
a live call fails, so the UI never breaks).

## Project structure

```
src/
  app/
    login/, register/            — public auth pages
    (dashboard)/dashboard/        — OI charts (protected)
    (dashboard)/settings/         — credential management (protected)
    api/auth/[...nextauth]/       — NextAuth handler
    api/register/                 — account creation
    api/credentials/              — GET/POST/DELETE encrypted broker credentials
    api/token/generate/           — manually trigger daily token generation
    api/option-chain/             — live/demo option-chain data for charts
  components/ui/                  — shadcn primitives (button, input, card, tabs, label)
  components/charts/              — Chart.js bar/line components
  lib/                            — mongodb, auth, encryption, broker client, utils
  models/                         — User, BrokerCredential (mongoose)
  middleware.ts                   — protects /dashboard and /settings
```

## Security notes

- Passwords hashed with bcrypt (12 rounds).
- Broker API key/secret/token encrypted with AES-256-GCM before being stored; the GET
  `/api/credentials` endpoint only ever returns a masked identifier, never decrypted
  values.
- Set a strong, unique `CREDENTIALS_ENCRYPTION_KEY` and `NEXTAUTH_SECRET` per environment
  and never commit `.env.local`.
