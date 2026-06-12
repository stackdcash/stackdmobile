# Stackd — Mobile

**One number tells you what's safe to spend today.**

This is the native mobile app for Stackd, built with **React Native + Expo**.
It's a ground-up native redesign of the web app (in the repo root), not a
webview port — and it talks to the **same Supabase project**, so an account
created on the web works here with all its data, and vice versa.

```
┌─────────────────────────────┐
│  Stackd                 (K) │
│                             │
│  SAFE TO SPEND TODAY        │
│      $43                    │
│  Resets Friday · $46/day    │
│  ▓▓▓▓▓▓▓░░░░░░               │
│                             │
│  🔥 7 days   ● ● ● ● ● ● ○  │
│                             │
│  ⌂    ⟋    (+)    ◎    ≡   │
└─────────────────────────────┘
```

## What's native about it

- **Tab bar with a raised green + button** — Home / Trends / **Add** / Goals /
  Activity. Add opens as a modal with a custom haptic keypad.
- **Calendar lives inside Activity** as a List ⇄ Calendar segmented control;
  Settings is pushed from the avatar — 7 web nav items became a clean 5-slot bar.
- **Haptics everywhere** (expo-haptics): key ticks, success thunks on log,
  warning buzzes on over-budget confirmations.
- **Spring-physics bottom sheets** with drag-to-dismiss (Reanimated 4), and
  forms that mount fresh on every open.
- **Count-up hero number, animated progress bars and bar charts, confetti
  celebrations** — all Reanimated, no chart library.
- **Pull-to-refresh** on Home.
- **Native date/time pickers** (system dialog on Android, inline spinner on iOS).
- **Real local notifications** for the daily check-in reminder — scheduled on
  device via expo-notifications, fires with the app fully closed (the web
  needed a server cron + Web Push for this).
- **Session persistence** in AsyncStorage with foreground token auto-refresh.

The business logic — safe-to-spend math, streaks, meal-plan pacing, spending
personality, goal projections — is the **same pure code** as the web app
(`src/lib/calculations.ts` is copied verbatim), and category icons use the same
Tabler keys stored in the database.

## Run it

```bash
cd mobile
npm install
cp .env.example .env        # fill in Supabase URL + anon key

npx expo start              # then press a (Android) / i (iOS) / scan QR in Expo Go
```

Everything works in **Expo Go** for development. For a standalone build (and
the most reliable notification behavior) create a dev build:

```bash
npx expo run:android        # or: npx expo run:ios (macOS)
```

## Environment

| Variable                              | Description                              |
| ------------------------------------- | ---------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`            | Your Supabase project URL.               |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY`       | Supabase publishable/anon key.           |
| `EXPO_PUBLIC_STRIPE_PRICE_ID_MONTHLY` | *(optional)* Plus monthly price ID.      |
| `EXPO_PUBLIC_STRIPE_PRICE_ID_ANNUAL`  | *(optional)* Plus annual price ID.       |
| `EXPO_PUBLIC_STRIPE_PORTAL_URL`       | *(optional)* Stripe customer portal URL. |

`EXPO_PUBLIC_` vars are inlined into the app bundle — never put secrets here.

### Google sign-in (optional)

The Google button uses Supabase OAuth via an in-app browser and redirects back
to the `stackd://` scheme. For it to work, add the redirect URL to Supabase →
Authentication → URL Configuration:

- `stackd://` (dev builds / production)
- the `exp://...` URL Expo Go prints, if testing OAuth inside Expo Go

Email/password auth needs no extra setup.

### Stripe (optional)

The upgrade flow calls the same `create-checkout-session` edge function as the
web app and opens Stripe's hosted checkout in the browser. Until real price IDs
are set, the Plus screen shows a friendly "coming soon" notice.

## Project structure

```
src/
  app/                expo-router routes
    _layout.tsx       fonts, auth init, theme, root stack
    index.tsx         entry redirect (auth → onboarding → tabs)
    auth.tsx          sign in / sign up (+ Google)
    onboarding.tsx    6-step setup wizard with reveal celebration
    add.tsx           keypad logging (modal)
    settings.tsx      account, budget, categories, notifications, …
    upgrade.tsx       Go Plus (modal)
    (tabs)/           home · trends · goals · activity + custom tab bar
  lib/                theme, calculations (pure), format, types, supabase,
                      icons, catalog, haptics, notifications, stripe
  store/              zustand stores (auth, budget, streak, prefs)
  hooks/              useSafeToSpend, useTransactions, useStreak, …
  components/
    ui/               design system: Txt, Tap, Card, Button, Sheet, Field,
                      Toggle, ProgressBar, Chip, Segmented, DateField, Donut,
                      Sparkline, CelebrationOverlay, Screen, …
    home/ add/ trends/ goals/ activity/ settings/ upgrade/
scripts/gen-assets.js  regenerates icon/splash PNGs from the bar mark (no deps)
```

## Scripts

| Command              | What it does                                |
| -------------------- | ------------------------------------------- |
| `npm start`          | Start the Expo dev server.                  |
| `npm run android`    | Start + open on Android.                    |
| `npm run ios`        | Start + open on iOS (macOS).                |
| `npm run typecheck`  | `tsc --noEmit`.                             |
| `npm run lint`       | ESLint (expo config).                       |
| `npm run gen-assets` | Regenerate icon/splash PNGs.                |

## Design tokens

The identity (black background, white text, green accent reserved for positive
reinforcement) lives in `src/lib/theme.ts` and mirrors the web app's
`src/index.css` `@theme` block — re-theme both apps by editing those two files.
