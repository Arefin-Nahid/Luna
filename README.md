# Luna: a personal menstrual & wellness companion

A private, caring, scientifically cautious cycle-tracking web app. React + TypeScript + Vite + Tailwind, with Firebase Authentication and Cloud Firestore.

> Luna provides educational information and cycle estimates for personal wellness tracking. It is not a medical diagnostic tool and should not be used as a substitute for professional medical advice or reliable contraception.

## Features
- Email/password and Google sign-in, password reset, protected routes, 4-step skippable onboarding
- Dashboard with a four-phase cycle ring, estimated next period / ovulation / fertile window (always ranges, with confidence)
- Calendar with per-day logging, period history (add/edit/delete), symptom and mood trackers with custom items
- Conservative pattern insights (only when logs clearly support them), analytics charts, print-to-PDF report
- Ovulation page, 11 sourced education articles incl. "Reproductive Health & Protection"; no "safe day" labelling anywhere
- Reminders with discreet wording (English / Bengali), optional partner support (off by default, per-item, instantly revocable)
- Data export (JSON), full account and data deletion

## How the estimates work
`src/engine/` is pure TypeScript, separate from the UI. Cycle length = first day to first day; predictions use the median of the last ≤ 6 plausible cycles (falling back to onboarding values until ≥ 2 are recorded); ovulation = predicted next period − 14 days, shown as a range widened by observed variability; fertile window = ovulation −5 … +1 days. Everything is labelled an estimate.

## Install as an app (Windows & Android)
The same code ships as a website, a Windows desktop app (Electron) and an Android app (Capacitor). Features, Firebase data and accounts are shared across all three.

**Get the installers from GitHub (recommended):**
1. Push a version tag: `git tag v1.0.0 && git push origin v1.0.0`
2. Open the repo's **Actions** tab → *Build Windows installer & Android APK* and wait for the green check (about 10 to 15 minutes).
3. Downloads appear under **Releases** → `Luna-Setup.exe` (Windows installer, with Start-menu and **desktop shortcut**) and `Luna.apk` (Android). The website's install links always point at the newest release.
   You can also run the workflow manually (Actions → Run workflow) and download the files from the run's *Artifacts*.
4. Android: copy `Luna.apk` to the phone, open it, and allow "install unknown apps" for your browser/file manager when asked (it is a debug-signed APK for sideloading; Play Store publishing needs your own signing key).

**Install straight from the website (phones):** open the site in Chrome on Android and tap **Install Luna on this device** (or Chrome menu → *Install app*). It is added to the home screen like a normal app, with the Luna icon, and updates itself whenever you redeploy. On iPhone use Safari → Share → *Add to Home Screen*. This needs no release or APK.

**Or build on your own computer:**
```bash
npm install
npm run electron:win      # Windows only -> release/Luna-Setup.exe
npm run electron:start    # try the desktop app without packaging
npm run android:sync && npm run android:open    # opens Android Studio (JDK 21 + Android SDK needed) -> Build > Build APK
```
Build the Windows installer on Windows (or in CI); it cannot be produced on Linux without Wine.

**Native-app notes**
- Sign in with **email and password** in the installed apps. "Continue with Google" is shown on the website only, because Google's popup login needs a normal web address.
- Firebase App Check (reCAPTCHA) runs on the website only. If you later *enforce* App Check in Firebase, the installed apps will be refused until you add a native App Check provider, so enforce it only if you accept that.
- The installers are unsigned, so Windows SmartScreen shows "Windows protected your PC": click **More info → Run anyway**. Removing the warning needs a paid code-signing certificate.
- Icon: edit `build/icon.svg`, then `npm run icons` regenerates the Windows `.ico`, favicon, PWA and all Android icons and splash screens.

## Run locally
```bash
npm install
cp .env.example .env.local     # then fill in your Firebase web config
npm run dev
```
| Script | Purpose |
|---|---|
| `npm run dev` / `build` / `preview` | Vite |
| `npm run icons` | Regenerate every icon from `build/icon.svg` |
| `npm run electron:win` / `electron:start` | Windows installer / run desktop app |
| `npm run android:sync` | Rebuild web app and copy it into the Android project |

## Firebase setup (once)
1. **Authentication → Sign-in method:** enable Email/Password and Google.
2. **Authentication → Settings → Authorized domains:** add `<your-github-username>.github.io` (and `localhost` is there by default).
3. **Firestore Database:** create in production mode.
4. Deploy rules and indexes (required, otherwise nothing will save):
   ```bash
   npx firebase login
   npx firebase deploy --only firestore --project <your-project-id>
   ```
5. **App Check (recommended):** register the web app with reCAPTCHA v3, put the site key in `VITE_APPCHECK_SITE_KEY`, verify it works, then enforce it for Firestore and Authentication.
6. **Google Cloud Console → APIs & Services → Credentials:** restrict the browser API key to HTTP referrers `https://<your-github-username>.github.io/*` and `http://localhost:*`.

### About the Firebase "keys"
Firebase web config values are public identifiers, not secrets: they ship inside any built web app. They are kept out of this repository anyway (via `.env.local` and GitHub repository variables) so that the repo stays clean and the project is easy to repoint. **Real protection comes from `firestore.rules` and App Check.** Never commit a service-account JSON.

## Push to GitHub
Create an **empty** repository on github.com (no README/licence), then:
```bash
cd luna
git init -b main
git add .
git status            # confirm .env.local is NOT listed
git commit -m "Initial commit: Luna"
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

## Deploy to GitHub Pages
1. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Repo → **Settings → Secrets and variables → Actions → Variables tab → New repository variable.** Add each of these (values from your Firebase console → Project settings → Your apps):
   `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, and optionally `VITE_APPCHECK_SITE_KEY`.
3. Push to `main` (or run **Actions → Deploy to GitHub Pages → Run workflow**). The site appears at `https://<your-username>.github.io/<repo-name>/`.

The app uses hash routing (`/#/app`) and relative asset paths, so it works from the repo sub-path and survives page refreshes on GitHub Pages.

## Alternative: Firebase Hosting
```bash
npm run build && npx firebase deploy --only hosting --project <your-project-id>
```

## Project structure
```
src/engine/      cycle maths, projections, insights; no React/Firebase
src/data/        Firestore repository functions
src/context/     Auth and live-data providers
src/pages/       the 18 screens      src/components/  shared UI, layout, cycle ring, log editor
electron/        desktop shell (main + preload)   android/  Capacitor Android project   build/  icon source + installer icons
src/content/     education articles with sources, labels, disclaimer
firestore.rules  default-deny, owner-only, validated, partner snapshots only
```

## Data model
`users/{uid}/` → `profile/general`, `cycles/{id}`, `dailyLogs/{YYYY-MM-DD}`, `settings/preferences`, `reminders/{id}`, `sharing/{partnerUid}` (a snapshot containing only fields the owner opted to share; partners can never read cycles, logs or symptoms).

## Known limits
- Reminders fire only while the app is open (background push needs Firebase Cloud Messaging and a server).
- Education content cites WHO, ACOG, NHS and CDC. Please re-verify the source links and have a clinician review before wider release.
- Minimum age is 18 (`MIN_AGE` in `src/content/labels.ts`).
