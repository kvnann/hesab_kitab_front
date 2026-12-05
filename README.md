# hesab_kitab — Mobile App

React Native (Expo) client for the hesab_kitab backend: calendar of daily
operations, wagon (business) tracking and debt relations with contacts.
Azerbaijani UI, built exactly to the "Maliyyə App — UI (v1)" design (phone) and
its tablet variant; the phone design wins wherever they differ.

## Stack

- **Expo SDK 58** (React Native 0.88, React 19.3), TypeScript strict
- **expo-router** file-based navigation with protected routes (auth gate)
- **TanStack Query** for server state, **zustand** for the session
- **Refresh-token auth**: access token in memory, refresh token in the device
  Keychain/Keystore (expo-secure-store); automatic single-flight refresh +
  rotation on 401, sign-out when the session dies
- **Inter** font, design tokens in `src/theme/tokens.ts`
- **Vitest** unit tests for the pure TS layer (formatting, dates, http client)

## Screens

| Route | Screen |
|---|---|
| `/login`, `/register` | Auth (not in the design; follows its patterns) |
| `/` | Təqvim — greeting, month Mədaxil/Məxaric, Son günlər, expanded today card |
| `/day/[date]` | Day detail — Xalis card, Mədaxil/Məxaric filter (tap again to clear) |
| `/new-operation` | Verdik/Aldıq, amount, date, contact autocomplete, note, through-Kassa toggle |
| `/wagons` | Open wagons with Alış/Satış cards and difference badge; swipe left to archive, muted **Arxiv** link below the list toggles to archived (closed) wagons, where swiping restores |
| `/new-wagon` | Live-computed totals and Fərq while typing |
| `/people` | Balances, Alacağımız/Borcumuz, swipe left → zero the balance ("user force" transaction, with confirmation) |
| `/contact/[id]` | Contact detail — Xalis balans, Verdik/Aldıq, operations |
| `/settings` | Account and logout, language, light/dark theme, backups: export to JSON and restore from a JSON file (empty account only) |

**Responsive**: below 768pt width the phone layout (floating tab bar) renders;
from 768pt the tablet layout kicks in — sidebar navigation plus master-detail
panels for the calendar and people pages. Rotate an iPad or resize to see both.

Business notes:
- "Borc" operations affect the contact's balance; "Digər" ones are counted in
  daily/monthly totals only (`affectsBalance: false` on the API).
- Typing an unknown contact name auto-creates the contact server-side.
- Swipe-delete on Şəxslər never deletes the contact — it books a compensating
  transaction described as `user force`, so history stays intact.
- Archiving a wagon only flips its status to `closed`. The backend treats
  status/name/description edits as metadata-only, so contact balances are never
  recomputed (a re-apply would use today's exchange rate and silently shift a
  historical balance). Archiving is fully reversible.

## Run locally

```bash
# 1. Backend up (from ../backend): docker compose up -d
# 2. Start the app
pnpm install
pnpm ios            # iOS simulator  (verified working)
pnpm android        # Android emulator / device
```

### Running it

The project is on **SDK 58**, so it opens in the current Expo Go (SDK 58) from the
App Store or Play Store: `pnpm start` and scan the QR code. Expo Go only opens
projects on its own SDK version.

| Target | How | Notes |
|---|---|---|
| **Phone with Expo Go** | `pnpm start`, scan the QR | Phone and computer on the same network. |
| **iOS simulator** | `pnpm ios` | Builds the development build. `pnpm start` then `i` opens it in Expo Go instead (the CLI installs the matching Expo Go). |
| **Android emulator** | `pnpm android` | Requires Android Studio + a JDK. |
| **Physical iPhone, own build** | `npx expo run:ios --device` | A *development build*: your own app, not Expo Go. Needed to test native modules Expo Go doesn't include. |

### API URL

Defaults to `http://localhost:3000/api/v1` (`app.json → extra.apiUrl`).
- iOS simulator: works as-is (shares the host network).
- Android emulator: `localhost` is rewritten to `10.0.2.2` automatically.
- Physical phone (dev build or Android Expo Go): point it at your computer's LAN IP:
  `EXPO_PUBLIC_API_URL=http://192.168.x.x:3000/api/v1 pnpm start`

## Tests & checks

```bash
pnpm test        # vitest unit tests
pnpm typecheck   # tsc --noEmit
pnpm lint        # eslint (expo config)
```

## Production

Native apps are not Docker artifacts — the backend is containerized, the app
ships through the app stores (or as an APK) via EAS:

```bash
npx eas-cli login
npx eas-cli build:configure
# Point the app at your server:
#   set EXPO_PUBLIC_API_URL=https://api.yourdomain.com/api/v1 in eas.json env
npx eas-cli build --platform android --profile production   # .aab / .apk
npx eas-cli build --platform ios --profile production       # needs Apple account
```

For quick sharing without stores, `eas build --profile preview --platform android`
produces an installable APK. The backend must be reachable over HTTPS in
production (iOS blocks plain HTTP by default).
