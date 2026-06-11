# Stackd

**One number tells you what's safe to spend today.**

Stackd is a mobile-first web app (React PWA) that helps college students manage
spending through behavioral psychology rather than traditional budgeting. The
core mechanic is a single **safe-to-spend** number on the home screen. No bank
connection is required on the free tier — manual logging is intentional, because
the act of logging is what builds spending awareness. Bank sync via Plaid is a
**Plus** (paid) feature.

The tone is encouraging, never guilt-inducing. The visual identity is a **black
background, white text, and a green accent** reserved for positive
reinforcement.

```
┌───────────────────────────┐
│  Stackd            (Demo)  │
│                            │
│  SAFE TO SPEND TODAY       │
│      $43                   │   ← screenshot placeholder
│  Resets Friday · $46/day   │
│  ▓▓▓▓▓▓▓░░░░░░              │
│                            │
│  🔥 7 days   ● ● ● ● ● ● ○ │
└───────────────────────────┘
```

---

## Tech stack

| Concern        | Choice                                                        |
| -------------- | ------------------------------------------------------------- |
| Framework      | React 19 + Vite (strict TypeScript, no `any`)                 |
| Styling        | Tailwind CSS v4 (CSS-first config in `src/index.css`)         |
| Routing        | React Router v7                                               |
| Backend / Auth | Supabase (Postgres + Auth + Row Level Security)               |
| Payments       | Stripe subscriptions (free vs Plus) via Supabase Edge Funcs   |
| State          | Zustand                                                       |
| Forms          | React Hook Form + Zod                                         |
| Charts         | Recharts                                                      |
| PWA / Push     | `vite-plugin-pwa` + hand-written `public/sw.js`               |
| Email          | Resend (transactional, from the webhook function)             |
| Hosting        | Vercel (app) + Supabase (DB & functions)                      |

> **Note on the design tokens.** The brief's high-level identity (black + green
> + white) and its component-level notes (navy `#1E2A9B`) conflict. We followed
> the stated *visual identity* — black background, green accent — and
> centralized every color in the `@theme` block of `src/index.css`. To switch to
> navy, change `--color-accent`/`--color-surface-2` there; nothing else needs to
> change.
>
> The `check_ins` table also gained a nullable `mood` column to support the
> daily check-in feature (😬 / 😐 / 😊), which the brief's behavioral spec
> requires but its schema omitted.

---

## Prerequisites

- **Node 18+** (this repo was built and tested on Node 24, which runs the
  TypeScript seed script natively).
- **Supabase CLI** — <https://supabase.com/docs/guides/cli>
- **Stripe CLI** — <https://docs.stripe.com/stripe-cli> (only needed to test the
  Plus upgrade flow locally).

---

## Environment variables

Copy `.env.example` to `.env` and fill it in. Anything prefixed `VITE_` is
bundled into the browser — never put a secret behind `VITE_`.

### Client (browser)

| Variable                        | Description                                            |
| ------------------------------- | ------------------------------------------------------ |
| `VITE_SUPABASE_URL`             | Your Supabase project URL.                             |
| `VITE_SUPABASE_ANON_KEY`        | Supabase publishable/anon key (safe to expose).        |
| `VITE_STRIPE_PUBLISHABLE_KEY`   | Stripe publishable key (`pk_...`).                     |
| `VITE_STRIPE_PRICE_ID_MONTHLY`  | Price ID for the $4.99/mo plan.                        |
| `VITE_STRIPE_PRICE_ID_ANNUAL`   | Price ID for the $29.99/yr plan.                       |
| `VITE_APP_URL`                  | Public base URL (Stripe success/cancel redirects).     |
| `VITE_STRIPE_PORTAL_URL`        | *(optional)* Stripe customer-portal login URL.         |

### Edge functions only (set with `supabase secrets set`, never `VITE_`)

| Variable                      | Description                                  |
| ----------------------------- | -------------------------------------------- |
| `STRIPE_SECRET_KEY`           | Stripe secret key (`sk_...`).                |
| `STRIPE_WEBHOOK_SECRET`       | Webhook signing secret (`whsec_...`).        |
| `STRIPE_PRICE_ID_MONTHLY`     | Monthly price ID (mirror of the client var). |
| `STRIPE_PRICE_ID_ANNUAL`      | Annual price ID.                             |
| `RESEND_API_KEY`              | Resend API key for transactional email.      |
| `APP_URL`                     | App base URL for checkout redirects.         |

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically into
deployed functions; for local function runs the CLI provides them too.

---

## Local development, step by step

```bash
# 1. Install dependencies
npm install

# 2. Configure env
cp .env.example .env        # then fill in the values

# 3. Start Supabase locally (Postgres + Auth + Studio in Docker)
supabase start
#    This applies supabase/migrations/*.sql automatically.
#    For an existing remote project instead: supabase db push

# 4. Run the app
npm run dev                 # http://localhost:5173
```

### Run the database migrations against a remote project

```bash
supabase link --project-ref <your-project-ref>
supabase db push            # applies 001_schema.sql + 002_rls_policies.sql
```

### Seed demo data

The seeder creates a demo user (onboarding complete) plus a realistic two weeks
of data: a $1,400/mo biweekly budget, fixed expenses (Rent/Spotify/Phone), four
categories, 30 transactions, a Spring Break goal, and a 7-day check-in streak.

It needs the **service-role key** (it bypasses RLS):

```bash
# PowerShell
$env:SUPABASE_URL="https://<ref>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
npm run seed

# bash / zsh
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed
```

Sign in afterward with `demo@stackd.app` / `stackd-demo-123` (override with
`SEED_USER_EMAIL` / `SEED_USER_PASSWORD`).

### Test the Stripe webhook locally

```bash
# Serve the functions
supabase functions serve

# In another terminal, forward Stripe events and grab the signing secret
stripe listen --forward-to http://localhost:54321/functions/v1/stripe-webhook
#   Copy the printed whsec_... into STRIPE_WEBHOOK_SECRET, then:
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...

# Trigger a test event
stripe trigger checkout.session.completed
```

---

## Deployment

### App → Vercel

1. Import the repo into Vercel (framework preset: **Vite**).
2. Add every `VITE_*` variable from your `.env` to the Vercel project.
3. Deploy. The PWA manifest and service worker ship automatically.

### Database & functions → Supabase

```bash
supabase db push                                  # migrations

supabase functions deploy create-checkout-session
supabase functions deploy stripe-webhook --no-verify-jwt   # Stripe signs it

supabase secrets set \
  STRIPE_SECRET_KEY=sk_live_... \
  STRIPE_WEBHOOK_SECRET=whsec_... \
  STRIPE_PRICE_ID_MONTHLY=price_... \
  STRIPE_PRICE_ID_ANNUAL=price_... \
  RESEND_API_KEY=re_... \
  APP_URL=https://your-app.vercel.app
```

In the Stripe Dashboard, add a webhook endpoint pointing at
`https://<ref>.supabase.co/functions/v1/stripe-webhook` subscribed to
`checkout.session.completed`, `customer.subscription.deleted`, and
`invoice.payment_failed`.

---

## Notifications & scheduled jobs

The **daily check-in reminder** works at two levels:

1. **Foreground** — while the app is open or a backgrounded tab/PWA is alive, a
   client scheduler (`src/hooks/useCheckInReminder.ts`) fires a local
   notification at the user's chosen time.
2. **Background Web Push** — fires even when the app is fully closed, via the
   `send-reminders` edge function (below).

### Background push reminders — setup

1. **Generate VAPID keys:**
   ```bash
   npx web-push generate-vapid-keys
   ```
2. **Apply the migration** (adds `push_subscriptions` + reminder columns on
   `users`): `supabase db push` (runs `004_push.sql`).
3. **Client env** — add the public key (Vercel + `.env`):
   ```
   VITE_VAPID_PUBLIC_KEY=<public key>
   ```
4. **Function secrets:**
   ```bash
   supabase secrets set \
     VAPID_PUBLIC_KEY=<public key> \
     VAPID_PRIVATE_KEY=<private key> \
     VAPID_SUBJECT=mailto:you@example.com \
     CRON_SECRET=<any random string>
   ```
5. **Deploy the function:**
   ```bash
   supabase functions deploy send-reminders --no-verify-jwt
   ```
6. **Schedule it** (every 15 min) with `pg_cron` + `pg_net` — enable both
   extensions (Database → Extensions), then run in the SQL editor:
   ```sql
   select cron.schedule('send-reminders', '*/15 * * * *', $$
     select net.http_post(
       url := 'https://uedoriepwykpadfjhlet.supabase.co/functions/v1/send-reminders',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'Authorization', 'Bearer <CRON_SECRET>'
       )
     );
   $$);
   ```

When a user toggles **Daily check-in reminder** on in Settings, the app
subscribes the device (`src/lib/push.ts`) and mirrors their reminder time +
timezone to the DB. The function then pushes at the right local time to anyone
who hasn't checked in that day — even with the app closed. (Push needs a
registered service worker, so it only works in a production build, not `dev`.)

### Still left as infrastructure (not yet wired)

- **Streak protection (9pm)** — message ready in `streakReminderMessage()`;
  add another scheduled function (or branch in `send-reminders`).
- **Weekly digest (Sun 6pm)** — email opted-in users (`weekly_digest` column)
  via Resend with spend vs. last week, top category, and streak.

---

## How to add a new spending category

Categories are data, not code — users add their own in **Settings → Categories →
Add category** (name, Tabler icon, color, optional weekly limit).

To add a new **icon choice** to the picker:

1. Open `src/lib/icons.tsx`.
2. Import the Tabler icon and add it to the `ICONS` map with a kebab-case key,
   e.g. `'paw': IconPaw`.
3. Add that key to `ICON_OPTIONS` so it shows in the picker.

To change the **default onboarding categories**, edit `DEFAULT_CATEGORIES` in the
same file.

---

## How to add a new Stripe webhook event handler

1. Open `supabase/functions/stripe-webhook/index.ts`.
2. Add a `case '<event.type>':` block inside the `switch (event.type)`.
   Cast the payload, e.g. `const x = event.data.object as Stripe.Invoice;`.
3. Subscribe to the new event type on your Stripe webhook endpoint.
4. Redeploy: `supabase functions deploy stripe-webhook --no-verify-jwt`.

---

## Project structure

```
src/
  lib/         supabase, stripe, calculations (pure), types, icons, seed
  store/        Zustand stores (auth, budget, streak)
  hooks/        useSafeToSpend, useTransactions, useStreak, useGoals
  pages/        Onboarding, Home, QuickAdd, Trends, Goals, Settings, Upgrade, Auth
  components/   layout · home · quickadd · trends · goals · shared
supabase/
  migrations/   001_schema.sql, 002_rls_policies.sql
  functions/    create-checkout-session, stripe-webhook
```

The safe-to-spend math, streak logic, category rollups, spending personality,
and goal projection live as **pure functions** in `src/lib/calculations.ts`.

---

## Scripts

| Command           | What it does                                |
| ----------------- | ------------------------------------------- |
| `npm run dev`     | Start the Vite dev server.                  |
| `npm run build`   | Type-check (`tsc -b`) and build for prod.   |
| `npm run preview` | Preview the production build.               |
| `npm run lint`    | Lint the source.                            |
| `npm run seed`    | Seed demo data (needs service-role env).    |

---

## Zero → running in under 20 minutes

1. `npm install`
2. Create a Supabase project (or `supabase start` for local).
3. Apply the schema: `supabase db push` (or it runs on `supabase start`).
4. In Supabase **Auth → Providers**, enable Email; optionally enable Google.
   For the smoothest local demo, turn **off** "Confirm email".
5. `cp .env.example .env` and fill in `VITE_SUPABASE_URL` +
   `VITE_SUPABASE_ANON_KEY`.
6. *(optional, for Plus)* Add your Stripe publishable key and the two price IDs
   to `.env`.
7. *(optional)* Seed demo data: set the service-role env vars and run
   `npm run seed`.
8. `npm run dev` and open <http://localhost:5173>.
9. Sign up (or sign in as the demo user), complete the 4-step onboarding, and
   you'll land on your safe-to-spend number.
10. *(optional, for Plus)* `supabase functions serve` +
    `stripe listen --forward-to .../functions/v1/stripe-webhook` to exercise
    checkout end-to-end.
#   s t a c k d  
 #   s t a c k d m o b i l e  
 