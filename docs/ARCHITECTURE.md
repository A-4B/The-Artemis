# CycleSense — Architecture Plan

> Working name. A mobile-first, responsive PWA for cycle tracking + an Indian-diet
> wellness score. **Not a medical device and not a contraceptive.**

## Confirmed decisions

| Decision | Choice |
| --- | --- |
| Database | **Supabase (Postgres)** accessed through Prisma (`DATABASE_URL` + `DIRECT_URL`) |
| Auth | **Email/password live** (argon2id + httpOnly session cookies). **Google sign-in wired but keyless** — appears in the UI, returns a clear "not configured" notice until OAuth keys are supplied. |
| Package manager | npm |
| Testing | Vitest (+ `@vitest/coverage-v8`) for pure-logic units |

`docs/CONTETX.md` remains the source-of-truth specification. No rule in it is
altered by this plan. Anything that would change the **scoring rules** or the
**privacy behaviour** is left as a config value and is called out in `README.md`.

## 1. Layering

```
Route (app/**/page.tsx)  — server components fetch, client components mutate
        │
API (app/api/**/route.ts) — validates (Zod), authorises (session), rate-limits
        │
Services (src/server/services) — orchestration, ownership checks, transactions
        │
Domain (src/lib/cycle, src/lib/diet) — PURE functions, no I/O, fully unit-tested
        │
Prisma (src/server/db.ts) — Postgres
```

**Domain purity rule:** `src/lib/cycle` and `src/lib/diet` import nothing from
Prisma/Next/React. Every prediction and score is a pure function of its inputs.
That is what makes the required unit tests meaningful.

## 2. Config-first (no magic numbers)

- [src/config/scoring.ts](../src/config/scoring.ts) — every diet-score weight,
  threshold and cap. Changing a weight changes the score, so this file is the
  single place the spec's "make weights configurable" requirement is satisfied.
- [src/config/cycle.ts](../src/config/cycle.ts) — luteal-phase length range,
  ovulation-window width, confidence bands, the "cycles considered" window.
- [src/config/health.ts](../src/config/health.ts) — soft-alert thresholds
  (short/long cycles, long bleeding, heavy flow, amenorrhoea, pain).
- [src/config/app.ts](../src/config/app.ts) — app names (normal + discreet),
  hydration defaults, locales.

## 3. Domain logic

### 3.1 Cycle engine (`src/lib/cycle`)
- `summariseCycles(entries)` → cycle lengths from consecutive period starts,
  plus rolling average and variability (standard deviation).
- `predictNextPeriod(...)` → average of the last 3–6 *completed* cycles, falls
  back to onboarding defaults (marked **estimated**) when <2 cycles exist.
- `estimateOvulation(...)` → next-period-start **minus** the luteal length
  range (never "day 14"), surfaced as a ~3-day window.
- `getPhaseForDate(...)` → menstrual / follicular / ovulation / luteal.
- `confidence(...)` → low / medium / high from regular-cycle ratio + spread.
- `learnUsualLengths(...)` → after ≥3 logged cycles, replaces the estimated
  onboarding defaults with computed averages (per spec §2A).

### 3.2 Diet engine (`src/lib/diet`)
- `scoreDay(meals, dailyLog, profile, config)` → `{ total, breakdown[] }`.
  Seven transparent components (see `src/config/scoring.ts`).
- `scoreRolling(days, config)` → 7-day rolling mean (missing days are *not*
  treated as zero-intake — they are excluded, never silently penalised).
- `lowIntakeGuard(...)` → never rewards extreme restriction; emits a caring
  message instead of a high score.
- `tipsFor(breakdown, phase)` → 2–3 kind, specific, action-oriented tips.

## 4. Data model (Prisma)

`User`, `Session`, `CycleEntry`, `DailyLog`, `FoodItem`, `MealLog`,
`DietScore`, `Settings` — plus `AuditConsent` (timestamped consent evidence for
DPDP compliance). Sensitive `DailyLog.notes` and `Settings` PIN hash are stored
as ciphertext / hash respectively where feasible.

## 5. Privacy & security

- Argon2id password hashing; opaque session tokens stored **hashed** in DB.
- `httpOnly`, `SameSite=Lax`, `Secure`-in-prod cookies.
- CSRF: double-submit token for all mutating API routes.
- Rate limiting on auth + write endpoints (in-memory fixed window; documented as
  single-instance and swappable for Redis).
- Zod validation at every boundary.
- No third-party ad/tracking scripts. Analytics is **opt-in and off by default**
  (first-party counter only).
- "Download my data" (JSON) and "Delete my account and all data" (hard delete,
  cascading).
- Optional PIN app-lock; discreet mode (neutral name/icon + neutral notification
  copy).

## 6. UI/UX

Mobile-first, pastel (lavender / peach / sage), rounded cards, large type, light
& dark mode, WCAG-AA contrast, keyboard nav, aria labels. i18n scaffold for
`en` (live) / `hi` / `bn` (structure ready). Pages: Landing, Onboarding,
Dashboard, Calendar, Log Day, Food Log, Diet Score Details, Insights,
Settings/Privacy, About & Disclaimer, plus Login/Signup.

## 7. File list

```
.env.example
README.md
package.json  tsconfig.json  next.config.mjs
tailwind.config.ts  postcss.config.mjs
vitest.config.ts
prisma/schema.prisma
prisma/seed.ts
docs/ARCHITECTURE.md
public/manifest.webmanifest  public/sw.js  public/icons/*

src/config/app.ts            src/config/scoring.ts
src/config/cycle.ts          src/config/health.ts
src/config/index.ts

src/lib/cycle/average.ts     src/lib/cycle/predict.ts
src/lib/cycle/phase.ts       src/lib/cycle/confidence.ts
src/lib/cycle/types.ts       src/lib/cycle/index.ts
src/lib/diet/score.ts        src/lib/diet/rolling.ts
src/lib/diet/tips.ts         src/lib/diet/foods.ts
src/lib/diet/types.ts        src/lib/diet/index.ts
src/lib/date.ts              src/lib/rate-limit.ts
src/lib/csrf.ts              src/lib/crypto.ts
src/lib/validation.ts        src/lib/format.ts
src/lib/i18n/dictionaries.ts src/lib/i18n/index.ts

src/data/indian-foods.ts     (150+ items, IFCT 2017 / ICMR-NIN cited)

src/server/db.ts             src/server/auth.ts
src/server/session.ts        src/server/services/user.ts
src/server/services/cycle.ts src/server/services/log.ts
src/server/services/meal.ts  src/server/services/diet.ts
src/server/services/insights.ts
src/server/services/account.ts

src/app/layout.tsx           src/app/page.tsx
src/app/globals.css          src/app/onboarding/page.tsx
src/app/(auth)/login/page.tsx        src/app/(auth)/signup/page.tsx
src/app/dashboard/page.tsx   src/app/calendar/page.tsx
src/app/log/page.tsx         src/app/food-log/page.tsx
src/app/diet-score/page.tsx  src/app/insights/page.tsx
src/app/settings/page.tsx    src/app/privacy/page.tsx
src/app/about/page.tsx

src/app/api/auth/{signup,login,logout,me}/route.ts
src/app/api/auth/google/route.ts
src/app/api/cycles/route.ts  src/app/api/cycles/[id]/route.ts
src/app/api/logs/route.ts    src/app/api/logs/[id]/route.ts
src/app/api/foods/route.ts
src/app/api/meals/route.ts   src/app/api/meals/[id]/route.ts
src/app/api/diet-score/route.ts
src/app/api/insights/route.ts
src/app/api/settings/route.ts
src/app/api/account/export/route.ts
src/app/api/account/delete/route.ts

src/components/... (design system + feature components)
src/tests/*.test.ts
```

## 8. Delivery order

1. ✅ Architecture + file list (this document)
2. ✅ Data model + cycle prediction logic + tests
3. ✅ Food database + scoring engine + tests
4. ✅ UI pages wired to the API
5. ✅ Privacy features, PWA setup, README
