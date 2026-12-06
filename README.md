# Multi-Site IoT Temperature & Humidity Monitoring: Web + Mobile

React (Vite + TypeScript) web app and React Native (Android) app.
Both consume the **Backend API** through one shared service layer and fall back to a **mock API** until the backend is ready. No backend logic or database code lives here.

## Project structure

```
iot-monitoring/
├── shared/                 # SINGLE SOURCE OF TRUTH (types, roles, endpoints, API client, mock, validation)
│   ├── types.ts            #   data models (User, Site, Measurement, Alert, SiteStats, PushData…)
│   ├── constants.ts        #   roles, permission matrix, periods, ENDPOINTS map
│   ├── api.ts              #   ApiClient interface + createHttpApi (fetch + JWT bearer)
│   ├── mock.ts             #   createMockApi (same interface, generated data)
│   ├── jwt.ts, format.ts, validation.ts, shared.test.ts
├── web/                    # React + Vite + TS
│   └── src/{auth,components,pages,hooks,shared}
├── mobile/                 # React Native overlay (App.tsx, index.js, src/)
│   └── src/{auth,screens,navigation,notifications,components,hooks,shared}
└── scripts/
    ├── sync-shared.sh      # copies shared/ -> web/src/shared and mobile/src/shared
    ├── sync-shared.ps1     # Windows PowerShell equivalent of sync-shared.sh
    ├── bootstrap-mobile.sh # creates the Android project and overlays mobile/ on it
    └── bootstrap-mobile.ps1 # Windows PowerShell equivalent of bootstrap-mobile.sh
```

`web/src/shared` and `mobile/src/shared` are generated copies. Edit `shared/` only, then run `bash scripts/sync-shared.sh` (or `powershell -ExecutionPolicy Bypass -File scripts/sync-shared.ps1` on Windows). This guarantees identical endpoints, models, auth flow and role definitions in both apps.

## Roles

| Permission | Admin | User |
|---|:---:|:---:|
| View locations/stats | ✔ | ✔ |
| View alerts & mark read | ✔ | ✔ |
| Create/edit/delete locations | ✔ | – |
| Manage users | ✔ | – |

The UI hides what a role cannot do, and **the ASP.NET Core backend enforces roles** (`403`).

## API contract (aligned with `Système de Monitoring IoT`)

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/login` | `{email,password}` → `{token, expiresAt, user}` |
| GET | `/auth/me` | → `UserDto` |
| GET / POST | `/locations` | list / create (Admin) |
| GET / PUT / DELETE | `/locations/:id` | get / update (Admin) / delete (Admin) |
| GET | `/readings/location/:id/stats?period=24h\|7d\|30d` | → `LocationStatsDto` |
| GET | `/readings/location/:id?period=24h\|7d\|30d` | → `SensorReadingDto[]`, newest first |
| GET | `/alerts?locationId&unreadOnly` | → `AlertDto[]`, newest first |
| PATCH | `/alerts/:id/read` | → `AlertDto` |
| PATCH | `/alerts/read-all` | → `{updatedCount}` |
| GET / POST | `/users` | Admin only |
| PUT / DELETE | `/users/:id` | Admin only |
| POST | `/devices/register-token` | `{fcmToken}`: registers the FCM token |
| DELETE | `/devices/register-token` | unregister on logout |

Auth: `Authorization: Bearer <JWT>` on every request except login. A 401 on any other call logs the user out in both apps. Exact DTO normalization lives in `shared/api.ts`.

**Push payload sent by the backend `FcmService`** (`notification` block + `data`, all string values):

```json
{ "notification": {"title": "IoT Alert: Paris Cold Storage A", "body": "Temperature (27.1°C) exceeded maximum threshold (8.0°C)..."},
  "data": {"alertId": "1", "locationId": "1", "locationName": "Paris Cold Storage A", "metric": "Temperature", "severity": "Critical", "measuredValue": "27.10", "thresholdValue": "8.00"} }
```

## Web app

```bash
# Linux/macOS/Git Bash:
bash scripts/sync-shared.sh
# Windows PowerShell:
powershell -ExecutionPolicy Bypass -File scripts/sync-shared.ps1

cd web
cp .env.example .env        # VITE_USE_MOCK=true by default (Copy-Item .env.example .env on PowerShell)
npm install
npm run dev                 # http://localhost:5173
npm run typecheck && npm test && npm run build
```

To use the real backend: set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL=https://your-api/api` in `.env`. The backend must allow CORS from the web origin.

Pages: `/login`, `/dashboard` (site select, 24h/7d/30d filter, min/max/avg cards, temperature + humidity charts with threshold lines, recent measurements), `/sites` (CRUD with GPS, tolerance radius, thresholds), `/alerts` (history, measured value, exceeded threshold, timestamp, mark as read / all), `/admin/users` (ADMIN only; other roles see a 403 page and no menu entry).

## Mobile app (Android)

```bash
# Linux/macOS/Git Bash:
bash scripts/bootstrap-mobile.sh      # creates mobile-app/ with the RN CLI, copies src, installs deps
# Windows PowerShell:
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-mobile.ps1
```

Then configure Firebase (below) and run:

```bash
cd mobile-app
npx react-native run-android
```

Screens: Login → bottom tabs **Sites** (status + latest values), **Alerts** (alert center, unread badge, mark read), **Account** (role, push status, sign out) → **Site details** (live values, GPS, thresholds, 24h/7d/30d stats + charts) → **Measurement history** (paginated).

Edit `mobile/src/config.ts`: `USE_MOCK = false` and `API_BASE_URL` (emulator: `http://10.0.2.2:PORT/api`; physical device: your LAN IP or the HTTPS URL). Re-run the bootstrap script (or copy `mobile/src` into `mobile-app/src`) after changes.

### Mobile: Firebase setup

1. Firebase console → create project → add an **Android app**. Its package name must equal `applicationId` in `mobile-app/android/app/build.gradle` (the RN CLI default is `com.iotmonitor`).
2. Download `google-services.json` into `mobile-app/android/app/`.
3. `mobile-app/android/build.gradle`, inside `buildscript { dependencies { … } }` add:
   `classpath("com.google.gms:google-services:4.4.2")`
4. `mobile-app/android/app/build.gradle`, add at the bottom: `apply plugin: "com.google.gms.google-services"`
5. `mobile-app/android/app/src/main/AndroidManifest.xml`: add
   `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />` next to the INTERNET permission. For a plain-HTTP dev backend also add `android:usesCleartextTraffic="true"` to `<application>` (never in production).
6. Use a device/emulator image **with Google Play services**.

How push is handled (`mobile/src/notifications`): after login the app asks for notification permission (Android 13+), gets the FCM token, and `POST /devices` registers it; token refreshes re-register automatically; sign-out calls `DELETE /devices/:token` first. Foreground messages show an in-app banner and refresh the unread badge; taps from background/quit state open the Alerts tab; the background handler is registered in `index.js`.

## Testing steps

**Automated (shared layer, via web):** `cd web && npm test` covers login/JWT, role enforcement (403), stats ordering for all periods, mark-as-read, and form validation.

**Web manual checklist (mock mode or live backend):**
1. `admin@iotmonitor.local / Admin123!` → dashboard shows sites, cards and charts; switch site and 24h/7d/30d.
2. Sites → create a site with `tempMin ≥ tempMax` (validation error), then a valid one; edit and delete it.
3. Alerts → filter by site / unread, mark one read (sidebar badge drops), mark all read.
4. Users → create, edit role/name, and delete a user (own delete is disabled).
5. Sign out; log in as `user@iotmonitor.local / User123!`: no “Users” menu, no site edit buttons, `/admin/users` shows 403.
6. Open `/dashboard` while logged out → redirected to `/login`, then back after login. Reload while logged in → session restored.

**Mobile manual checklist:** log in with each demo account; open a site, switch periods, open history and scroll to load more; open Alerts, tap an alert (marks read, opens site); Account shows push status and token. Push test: copy the token from Account → Firebase console → Messaging → *Send test message* → target the token. Test foreground (banner), background (system notification, tap opens Alerts) and killed state. With a real backend, trigger a threshold breach and confirm the same notification arrives.

**Switching to the backend:** set the mock flags to false (web `.env`, mobile `config.ts`), log in, and compare responses to the table above. Only `shared/` should ever need changes.

## Known limitations

- Source was written and syntax-checked, and the shared layer (types, API client, mock) was type-checked and smoke-tested, in an environment with no package installs. The web and mobile apps have **not** been built or run yet: run `npm run typecheck` / `npm run build` on first install and fix any version-specific type nits.
- The mobile app keeps the JWT in AsyncStorage; switch to `react-native-keychain` before production.
- Mock data is deterministic and regenerated on load; mock alerts are derived from threshold crossings in the last 30 days.
