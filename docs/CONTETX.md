You are a senior full-stack engineer and UI/UX designer. Build "CycleSense" (working name), a mobile-first, responsive web app for girls and women in India to track their menstrual cycle and get a diet score out of 10 based on a typical Indian diet.

## 1. TECH STACK
- Frontend: Next.js (App Router) + TypeScript + Tailwind CSS. Make it a PWA (installable, works offline for logging).
- Backend: Next.js API routes (or Node/Express) + PostgreSQL via Prisma. Supabase is acceptable.
- Auth: email/password plus Google sign-in, with secure sessions (bcrypt/argon2, httpOnly cookies).
- Charts: Recharts. Dates: date-fns. Validation: Zod.
- Include a README with setup steps, .env.example, and seed data.

## 2. CORE FEATURES

### A. Onboarding
- Ask: name/nickname, age (13+ only), last period start date, usual period length, usual cycle length (or "I don't know").
- If the user doesn't know, default to 28 and 5 but mark them as "estimated". Replace them with computed averages after 3 logged cycles.
- Consent screen explaining what data is stored, with a checkbox required to continue.

### B. Period & Symptom Logging
- Log period start/end dates and flow intensity (spotting, light, medium, heavy).
- Daily log: mood, energy, cramps/pain (0-10), headache, bloating, acne, sleep hours, water intake, optional notes.
- Allow editing and backdating past entries.

### C. Cycle Phase Tracking and Prediction
Show the current phase and day of cycle, with a calendar view colour-coded by phase:
1. Menstrual (day 1 until bleeding ends)
2. Follicular (after bleeding until ovulation)
3. Ovulation (estimated window)
4. Luteal (after ovulation until next period)

Rules:
- Do NOT hardcode a 28-day cycle or "ovulation on day 14".
- Estimate ovulation as roughly 14 days before the predicted next period start (the luteal phase is about 12-16 days), and show it as a range of about 3 days.
- Predict the next period using the average of the last 3-6 cycles. Show a confidence label (low / medium / high) based on cycle regularity.
- Show a visible disclaimer: "Predictions are estimates. This app is not a contraceptive or a medical device."
- Each phase screen explains in simple language what is happening in the body and what many people feel (energy, mood, cravings), written in non-clinical wording with no guarantees.

### D. Health Insights and Gentle Alerts
Show a soft banner suggesting "consider talking to a doctor" if any of these occur: cycles repeatedly shorter than 21 or longer than 35 days, periods lasting more than 7 days, very heavy bleeding (soaking a pad every 1-2 hours), no period for 3+ months (when not pregnant), or severe pain that disrupts daily life. Never diagnose any condition (PCOS/PCOD, endometriosis, etc.).

### E. Diet Logging and Diet Score (out of 10)
**Food logging:**
- Users log meals (breakfast, lunch, snacks, dinner) by picking from a searchable database of common Indian foods (roti, rice, dal, sabzi, idli, dosa, poha, paratha, curd, paneer, eggs, chicken, fish, rajma, chole, sambar, upma, millets, fruits, nuts, chai, biscuits, samosa, fried snacks, sweets, packaged foods, etc.) with serving sizes (katori, piece, glass, tablespoon).
- Support vegetarian, eggetarian, non-vegetarian, and vegan preferences, plus regional cuisine options (North, South, East, West).
- Allow adding custom foods.
- Seed the database with at least 150 Indian foods, with approximate calories, protein, carbs, fat, fibre, iron, calcium, and a food-group tag. Mark values as approximate and cite sources (IFCT 2017 / ICMR-NIN) in a data file.

**Scoring (daily and a 7-day rolling score), transparent and rule-based:**
Total = 10 points, split roughly as below (make weights configurable in one config file):
- Variety across food groups (cereals/millets, pulses/legumes, vegetables incl. leafy greens, fruits, dairy/curd, nuts/seeds, eggs/meat/fish if applicable): 2.5
- Protein adequacy (about 0.8-1 g per kg body weight; ask for weight optionally, otherwise use a default range): 2
- Vegetables and fruits (at least 5 portions a day, including some leafy greens): 2
- Fibre and whole grains (preferring millets, whole wheat, brown rice, over refined): 1.5
- Iron and calcium-rich foods (greens, ragi, pulses, jaggery in moderation, dairy, sesame): 1
- Limiting ultra-processed, deep-fried, sugary foods and excess salt: 0.5 bonus/penalty
- Hydration (about 2-3 litres/day, adjustable): reflected via the daily log, can adjust the score by up to 0.5

Rules for the score:
- Always show a breakdown ("why you got 7.2/10") with 2-3 specific, kind, actionable tips, e.g. "Add a katori of dal or curd at dinner to raise protein".
- Never shame the user. Use encouraging language. No calorie-restriction messaging, no weight-loss targets, and no "bad food" labels.
- Add a label: "This score is a general wellness estimate based on the ICMR-NIN Dietary Guidelines for Indians. It is not medical or nutritional advice."
- Cap the behaviour: if a user logs extremely low intake repeatedly (e.g. under about 1000 kcal for several days), show a gentle message encouraging eating enough and talking to a doctor or dietitian, and do NOT praise low intake with a high score.

**Phase-aware tips (gentle, not prescriptive):**
- Menstrual: emphasise iron-rich foods with vitamin C (greens, rajma, chana, dates, lemon) and warm, hydrating foods.
- Follicular: protein, fresh vegetables, fermented foods.
- Ovulation: fibre, fruits, hydration.
- Luteal: complex carbs, magnesium-rich foods (nuts, seeds, bananas), reduce excess salt and caffeine if bloating.
Word these as "may help" suggestions, with no medical claims.

### F. Dashboard
- Today's phase and cycle day, days until next period, today's diet score, a water tracker, a quick "log symptoms" button, and a "log meal" button.
- Charts: cycle length history, 30-day diet score trend, symptom patterns by phase.
- Monthly report that can be exported to PDF to share with a doctor.

## 3. PRIVACY AND SECURITY (mandatory)
- Compliant in spirit with India's DPDP Act 2023: explicit consent, a privacy policy page, a data minimisation approach, and no selling or sharing of data.
- Features: "Download my data" (JSON/CSV), "Delete my account and all data", and optional app-lock with PIN.
- Encrypt sensitive fields at rest if feasible, use HTTPS only, rate-limit APIs, and add input validation and CSRF protection.
- No third-party ad or tracking scripts. Use only privacy-friendly analytics, and make it opt-in.
- Discreet mode option: neutral app name and icon, with notification text that doesn't mention periods.

## 4. UI/UX
- Mobile-first, warm and calming design: soft pastel palette (e.g. lavender, peach, sage), rounded cards, large readable text, light and dark mode.
- Inclusive, non-stereotypical language. Do not assume every user is married or sexually active. Avoid gendered clichés and keep the tone supportive and friendly.
- Languages: English first, with the i18n structure ready for Hindi and Bengali.
- Accessibility: WCAG AA contrast, keyboard navigation, screen-reader labels.
- Pages: Landing, Onboarding, Dashboard, Calendar, Log Day, Food Log, Diet Score Details, Insights, Settings/Privacy, About and Disclaimer.

## 5. DATA MODEL (Prisma)
User, CycleEntry (start, end, flow), DailyLog (date, symptoms, mood, water, sleep), FoodItem, MealLog (userId, date, mealType, foodItemId, quantity), DietScore (userId, date, total, breakdown JSON), Settings (diet preference, region, consent timestamp, language).

## 6. QUALITY
- Write unit tests for: cycle averaging, next-period and ovulation estimation (including irregular cycles), and the diet score calculation (include edge cases: empty day, only junk food, vegan day, very low intake).
- Handle edge cases: first-time user with no history, missed logs, cycles of 21 and 35 days, a long gap in logging.
- Clean folder structure, reusable components, no hard-coded magic numbers (use config files), and comments explaining the scoring logic.

## 7. DELIVERY STEPS
1. Plan the architecture and list the files first.
2. Build the data model and cycle prediction logic with tests.
3. Build the food database and scoring engine with tests.
4. Build the UI pages and connect them.
5. Add privacy features, PWA setup, and the README.
Ask me before making any assumption that changes the scoring rules or the privacy behaviour.