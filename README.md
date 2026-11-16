# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Driver Overview

The first tab is **Overview**, followed by **Jobs**, **History**, and **More**.
Overview loads `GET /routes/active` with the signed-in driver's access token.
The current job is the first `EN_ROUTE` stop in sequence order, matching the
Jobs screen's "In Progress" status. Pending stops are never treated as current.
When jobs remain but none is `EN_ROUTE`, Overview shows "No job in progress"
and keeps the assigned route map visible.

The map shows the assigned route's `overview_polyline`, depot, and job locations.
Custom teardrop image pins mark jobs with a snowflake: red for active (`EN_ROUTE`),
purple for other pending jobs, and gray for finished (`CLEARED`) or skipped jobs.
The job displayed in the current-job card is red because its backend stop status
is `EN_ROUTE`. Pending jobs and their incoming route legs remain purple.
The green snowplow pin is the depot / route start, **not**
the driver's live GPS position. Route duration is the planned total for the
entire route, not an ETA to the current job. Missing geometry shows locations
only, with an explicit notice; no alternative routes or fuel estimates are fabricated.
Pull down to refresh. **Report An Issue** opens a placeholder and submits nothing
until a reporting endpoint is available.

### Job details and cleanup proof

Tap an assigned job in **Jobs**, or the current-job card in **Overview**, to open
`/jobs/[stopId]`. Details and proof screens stay inside the Jobs tab, keeping the
bottom navigation visible. The details screen uses the same map component and
geometry and status colors as Overview. The selected job's incoming assigned leg
and marker are fully opaque, with the leg drawn thicker and above other legs.
Other route legs and markers (including the depot) use 45% opacity.
The legend matches the route colors and opacity. Overview remains fully opaque.
The highlighted leg starts at the preceding assigned stop (or depot), not live GPS.
Leg boundaries remain approximate because the API supplies one overview polyline.

**Start Navigation** opens Apple Maps on iOS, Google Maps navigation on Android,
and Google Maps directions on web, with the selected job's coordinates as the
destination. The external map app determines the driver's starting location.
Site phone numbers are not in the active-route response, so no placeholder
phone number or copy action is shown.

The camera button opens `/jobs/[stopId]/proof`. Drivers can take a photo or choose
one from their library, preview it, retake/replace it, or cancel. Camera permission
is requested when needed; microphone permission is disabled. The native picker
configuration requires rebuilding development/standalone binaries.
On web, camera capture depends on browser/device support (mobile browsers may
offer camera capture; desktop browsers can fall back to a file picker).

**Server upload is not implemented in this iteration.** Upload explicitly reports
that nothing was sent or saved. Photo previews are held only in screen state and
discarded when leaving the proof screen. No stop status, progress, or History is
changed. When backend/storage support is added, successful proof submission should
mark the job completed; simply selecting a photo must never do so.
Jobs no longer on the active route show an unavailable state; finished jobs cannot
accept new proof.

### Maps

Each route leg matches its destination job marker: red for the current / active
job, purple for other pending jobs, and gray for finished or skipped jobs.
The return leg to the depot is green, matching the snowplow marker.
Matching stop-to-stop labels appear beneath the map.
The backend returns a single overview polyline rather than per-leg geometry, so
leg boundaries are approximated by projecting stops onto that path in sequence.
The original road geometry is preserved, including the final return to the depot.

Native marker PNGs include 1x through 4x densities (up to 160 x 208 pixels),
rendered with supersampling and high-quality bicubic downsampling.
iOS renders these as explicitly sized React Native `Image` children of each
Apple Maps marker, avoiding the marker `image` prop's legacy bridge image loader.
Apple Maps uses `centerOffset` to align the pin tip with the coordinate; Android
keeps the marker `image` prop and normalized `anchor`. Both use a 40 x 52 point
marker and preserve selection opacity and callouts.
Web markers use SVG images to stay sharp at every screen density and zoom level.
To regenerate the original artwork on Windows, run
`powershell -File scripts\generate-map-markers.ps1`.

- iOS uses Apple Maps and Android uses Google Maps through `react-native-maps`.
- Web uses Leaflet with attributed OpenStreetMap tiles and requires internet access.
- The backend already computes route geometry using its server-side Google Routes
  key. That key is never copied to or returned to the frontend.
- Expo Go requires no additional map configuration. For a standalone Android build,
  enable **Maps SDK for Android** and set `GOOGLE_MAPS_ANDROID_API_KEY` in the build
  environment. Use a separate key restricted to `com.snowflow.app` and the build's
  signing certificate. The dynamic Expo config applies it through the maps plugin;
  rebuild the Android binary after changing it.

Run `pnpm lint`, `pnpm type-check`, and `pnpm test:ci` to validate the frontend.

## Testing

Tests use [Jest with `jest-expo`](https://docs.expo.dev/develop/unit-testing/),
[React Native Testing Library](https://callstack.github.io/react-native-testing-library/), and
[`expo-router/testing-library`](https://docs.expo.dev/router/reference/testing/).

- `pnpm test` runs Jest in watch mode; `pnpm test:ci` runs once with coverage and enforces the
  coverage thresholds in `package.json`.
- Tests live in `__tests__/`, mirroring `src/` and named `*-test.ts(x)`. Never put tests in
  `src/app/`; every file there is a route.
- Shared helpers live in `test-utils/` (outside `__tests__/` so Jest does not run them as suites):
  `factories.ts` (test data), `apiMock.ts`, `supabaseMock.ts`, `expoRouterMock.ts`, and `setup-env.ts`
  (test-only `EXPO_PUBLIC_*` values, because Jest does not load `.env.local`).
- Route guard and deep-link tests in `__tests__/app/` render the real `src/app` tree with
  `renderRouter`, mocking only Supabase, the API client, and native map components.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- Unit testing is already set up; see [Testing](#testing)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
