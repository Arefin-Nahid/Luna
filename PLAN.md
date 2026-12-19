# Luna: Technical Implementation Plan

## Architecture
- **SPA**: React 19 + TS + Vite, React Router, Tailwind v4 (tokens in `src/index.css` `@theme`), Framer Motion, Recharts.
- **Layering** (strict): `engine/` (pure TS, no React/Firebase, unit-tested) -> `data/` (Firestore repositories, typed converters) -> `hooks/` -> `pages/components/`.
- **Firebase**: Auth (email/password + optional Google), Firestore, App Check (reCAPTCHA v3), Hosting. Analytics deliberately not enabled.
- **Config**: public web config via `VITE_*` env vars (`.env.local`, git-ignored). Web API keys are identifiers, not secrets; security = Rules + App Check.

## Data model (per spec)
`users/{uid}`; subcollections: `profile/general`, `cycles/{id}` (startDate, endDate?, flow, spotting), `dailyLogs/{YYYY-MM-DD}` (symptoms[], moods[], sleep, energy, activity, notes), `symptoms`, `moods` (custom definitions), `settings/preferences`, `reminders`, `reports`, `sharing/{partnerUid}` (snapshot of ONLY owner-selected fields).
Dates stored as `YYYY-MM-DD` strings (no timezone drift).

## Scientific decisions
1. Cycle length = start-to-start; implausible gaps (<15 or >90 d) treated as missed logs.
2. Prediction = median of last <=6 plausible cycles (robust to outliers); onboarding values used until >=2 recorded cycles; UI says so.
3. Ovulation = predicted next period - 14 d (luteal), shown as a range widened by observed variability. Never "day 14".
4. Fertile window = ovulation -5..+1 (sperm survival ~5 d, egg ~24 h), labelled an *estimate*.
5. Confidence: low (<3 cycles) / moderate / good (>=6 cycles, SD<=3).
6. Irregularity flags (cycle <21 / >38 d, spread >7 d, period >7 d) are educational and prompt "consider speaking to a clinician"; never a diagnosis.
7. No green/red "safe day" calendar. Fertility shown as a neutral "estimated fertile window" with a persistent caveat.
8. Education content: every article cites a real source (WHO, ACOG, NHS, CDC) with URL, to be verified link-by-link before release. No invented citations.

## Risks & mitigations
| Risk | Mitigation |
|---|---|
| Users treat estimates as contraception | Persistent disclaimers, "Reproductive Health & Protection" module, no safe-day UI |
| Cross-user data leaks | Default-deny rules, owner checks, partner sees only a snapshot doc; rules tested in emulator |
| Partner coercion / over-sharing | Off by default, per-field toggles, instant revoke, no history ever shared |
| Notifications leaking health info | Discreet copy ("Time for your Luna check-in"); web push needs FCM + service worker (phase 5) |
| Account deletion completeness | Client-side recursive delete of subcollections + `deleteUser` (recent-login reauth); optionally Cloud Function |
| Spec "no fake functionality" vs demo mode | Demo mode clearly badged, in-memory only, separate from Firebase |
| Google sign-in, App Check, FCM need console setup | Listed in `SETUP.md`; code degrades gracefully when unset |

## Phases / status
1-4. Plan, scaffold, engine (15 unit tests), rules: **done**
5. Auth, onboarding, protected routes: **done**
6. Dashboard + cycle ring, calendar, period history: **done**
7. Ovulation insights, symptoms/mood trackers (+pattern insights), analytics (+print-to-PDF), education, reminders, partner mode, export/delete: **done**
8. QA: build, lint and unit tests pass; layouts checked visually with mock data at desktop and mobile widths. **Not yet run:** Firestore emulator rules tests (`npm run test:rules`), live sign-in flows against Firebase, link check, accessibility audit with a screen reader.

## Needed from you (Firebase console)
- Enable Email/Password (and Google) under Authentication; add your deploy domain to authorized domains.
- Create Firestore database (production mode), then `firebase deploy --only firestore:rules`.
- Enable App Check with reCAPTCHA v3 and paste the site key into `VITE_APPCHECK_SITE_KEY`.
