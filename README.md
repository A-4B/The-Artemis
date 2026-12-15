# CycleSense

A mobile-first, installable (PWA) web app for girls and women in India to track
their menstrual cycle and get a transparent **diet score out of 10** based on a
typical Indian diet.

> **This app is not a medical device and not a contraceptive.**
> Predictions are estimates. The diet score is a general wellness estimate based
> on the ICMR-NIN Dietary Guidelines for Indians — it is **not** medical or
> nutritional advice.

The full specification lives in [docs/CONTETX.md](docs/CONTETX.md); the
architecture and file map live in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## 1. What it does

- **Onboarding** — nickname, age (13+), last period, period/cycle length (or
  "I don't know", which defaults to 28 / 5 and is marked *estimated* until 3
  cycles are logged). Explicit consent screen required to continue.
- **Period & symptom logging** — period start/end + flow, and a daily log for
  mood, energy, pain (0–10), headache, bloating, acne, sleep, water and notes.
  Past entries can be edited and backdated.
- **Cycle phase tracking & prediction** — colour-coded calendar and current
  phase (menstrual / follicular / ovulation / luteal). Ovulation is estimated as
  *next period start minus a 12–16 day luteal range* (never a hardcoded day 14),
  shown as a ~3-day window. Next period uses the average of the last 3–6
  completed cycles, with a low/medium/high confidence label.
- **Gentle health insights** — a soft "consider talking to a doctor" banner for
  repeatedly short/long cycles, long or very heavy bleeding, 3+ missed months, or
  severe pain. It never diagnoses anything (no PCOS/PCOD, endometriosis, etc.).
- **Food logging & diet score (out of 10)** — pick from a searchable database of
  **227 Indian foods** with serving sizes (katori, piece, glass, tbsp), plus
  custom foods. Daily and 7-day rolling score with a full "why you got x/10"
  breakdown, 2–3 kind actionable tips, and phase-aware suggestions (worded as
  "may help").
- **Dashboard** — today's phase/day, days to next period, today's diet score,
  water tracker, quick log buttons, charts (cycle length, 30-day diet trend,
  symptom patterns by phase) and a printable monthly report for a doctor.
- **Privacy** — DPDP-Act-in-spirit: download-my-data (JSON/CSV), delete account
  and all data, optional PIN app-lock, discreet mode (neutral name + notification
  copy), and opt-in first-party-only analytics.

---

## 2. Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js (App Router) + TypeScript + Tailwind CSS, PWA |
| Backend | Next.js API routes |
| Database | PostgreSQL via Prisma (Supabase pooler + direct URLs) |
| Auth | Email/password (argon2id + httpOnly session cookies); Google OAuth |
| Charts / dates / validation | Recharts · date-fns · Zod |
| Tests | Vitest (`@vitest/coverage-v8`) |

---

## 3. Prerequisites

- **Node.js ≥ 20.11** and npm
- A **PostgreSQL** database. Supabase is what this repo targets: create a
  project and copy the **pooler** (runtime) and **direct** (migrations/seed)
  connection strings.

---

## 4. Setup

```bash
# 1. Install dependencies (also runs `prisma generate`)
npm install

# 2. Create your environment file and fill it in
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env

# 3. Create the tables, then seed the food database (+ a demo user in dev)
npm run db:push          # or: npm run db:migrate   (versioned migrations)
npm run db:seed

# 4. Run the dev server
npm run dev              # http://localhost:3000
```

### Environment variables ([.env.example](.env.example))

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Supabase **pooler** URL used at runtime (`?pgbouncer=true&connection_limit=1`). |
| `DIRECT_URL` | yes | **Direct** (non-pooled) URL for `db push` / `migrate` / `seed`. |
| `SESSION_SECRET` | yes | 32+ random bytes, base64. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. |
| `APP_URL` | yes | Base URL, e.g. `http://localhost:3000`. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional | Leave blank to keep Google sign-in *wired but keyless* (see honesty note below). |
| `ENABLE_ANALYTICS` | optional | `false` (default) → opt-in, first-party counters only. |

---

## 5. Seed data

`npm run db:seed` is idempotent (foods are upserted on `(name, servingLabel)`),
so it is safe to re-run.

- **227 Indian foods** — calories, protein, carbs, fat, fibre, iron, calcium, a
  food-group tag and search tags, with serving labels/weights. Source strings
  cite **IFCT 2017 / ICMR-NIN** and are labelled *approximate* everywhere they
  surface. See [src/data/indian-foods.ts](src/data/indian-foods.ts).
- **A demo account** (`demo@cyclesense.app` / `cyclesense-demo`) with 4 slightly
  irregular cycles, ~2 weeks of daily logs and 5 days of meals, so the dashboard,
  prediction and charts have real data to show. Created in development only;
  skipped in production unless `SEED_DEMO_USER=true`.

---

## 6. Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server. |
| `npm run build` | `prisma generate` + production build. |
| `npm run start` | Serve the production build. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Run all unit tests once. |
| `npm run test:watch` | Watch mode. |
| `npm run test:coverage` | Tests with coverage. |
| `npm run db:push` | Push the Prisma schema to the database. |
| `npm run db:migrate` | Create/apply a versioned migration. |
| `npm run db:seed` | Seed foods (+ demo user in dev). |

---

## 7. How the diet score works (and where to change it)

Every weight, threshold and cap is a single value in
[src/config/scoring.ts](src/config/scoring.ts) — this is the only place to edit
to change the score. The budget (out of 10):

| Component | Max |
| --- | --- |
| Variety across food groups | 2.5 |
| Protein adequacy (~0.8 g / kg body weight) | 2 |
| Vegetables & fruit (≥ 5 portions, incl. a leafy green) | 2 |
| Fibre & whole grains | 1.5 |
| Iron- & calcium-rich foods | 1 |
| Ultra-processed / fried / sugary (bonus **+** penalty) | +0.5 … −0.5 |
| Hydration (adjustment) | ±0.5 |

The engine (`src/lib/diet`) is pure and rule-based. The UI always shows the
breakdown and kind tips, never shames the user, and a **low-intake guard** stops
extreme restriction from being rewarded with a high score — instead it shows a
caring message.

### Cycle prediction

Also config-driven ([src/config/cycle.ts](src/config/cycle.ts),
[src/config/health.ts](src/config/health.ts)): the luteal-phase length range,
ovulation-window width, confidence bands and alert thresholds. There is **no
hardcoded 28-day cycle and no "ovulation on day 14"** anywhere in the code.

---

## 8. Privacy & security

- Consent is explicit and timestamped (`AuditConsent`); a privacy policy page and
  a data-minimisation approach are in place. Data is never sold or shared.
- Passwords are hashed with **Argon2id**; session tokens are stored **hashed** in
  the database and sent as `httpOnly`, `SameSite=Lax`, `Secure`-in-prod cookies.
- **CSRF** double-submit tokens on mutating routes; **rate limiting** on auth and
  write endpoints (in-memory fixed window — single-instance, swappable for Redis).
- **Zod** validation at every boundary; per-request nonce-based **CSP** and other
  security headers via [src/middleware.ts](src/middleware.ts).
- "Download my data" (JSON / CSV) and "Delete my account and all data" (hard,
  cascading delete). Optional PIN app-lock; discreet mode.
- **No third-party ad or tracking scripts.** Analytics is opt-in and off by
  default, and is a first-party counter only.

---

## 9. Testing

```bash
npm test
```

Pure-logic units cover cycle averaging, next-period & ovulation estimation
(including irregular cycles) and the diet-score calculation with edge cases
(empty day, junk-only day, vegan day, very low intake). See
[src/tests/cycle.test.ts](src/tests/cycle.test.ts) and
[src/tests/diet.test.ts](src/tests/diet.test.ts).

---

## 10. Project structure (high level)

```
src/
  app/         Pages (App Router) + /api route handlers
  components/  Design system + feature components
  config/      All tunable numbers (scoring, cycle, health, app)
  data/        Indian food dataset (seed source)
  lib/         Pure domain logic (cycle, diet) + auth/i18n/format helpers
  server/      Services layer: orchestration, ownership checks, Prisma
  tests/       Vitest unit tests
prisma/        schema.prisma + seed.ts
public/        PWA manifest, service worker, icons
docs/          CONTETX.md (spec) + ARCHITECTURE.md (plan)
```

Layering: **route → API (validate/authorise/rate-limit) → services → pure domain
→ Prisma**. `src/lib/cycle` and `src/lib/diet` import nothing from Prisma/Next/
React, which is what makes the unit tests meaningful.

---

## 11. Honesty notes (configured but not live-verified)

- **Google sign-in is wired but keyless.** With `GOOGLE_CLIENT_ID` /
  `GOOGLE_CLIENT_SECRET` unset, the button renders a clear "not configured"
  notice instead of starting OAuth. The OAuth code exchange is not implemented
  in this build; supply keys *and* complete the exchange to go live.
- **Nutrition values are approximate**, adapted (not transcribed) from IFCT 2017 /
  ICMR-NIN, because home recipes vary. They are labelled as such in the UI.
- **Rate limiting is in-memory** and therefore per-instance; production should
  swap in Redis.
- Analytics loads only first-party counters and only after the user opts in.

---

## 12. Disclaimers

CycleSense is a wellness tool, not a medical device and not a contraceptive. It
does not diagnose any condition, and nothing in it is medical or nutritional
advice. If something feels wrong — very heavy or long bleeding, cycles under 21
or over 35 days, severe pain, or 3+ missed months — please talk to a doctor.
#   T h e - A r t e m i s 
 
 
