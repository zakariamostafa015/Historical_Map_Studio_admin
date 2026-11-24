# Phase 06 verification

Verified on 24 November 2026. Browser edits ran in a disposable Studio copy. The checked-in data files matched the phase-start copy across all 21 files. The production session used the bundled read-only seed.

## Automated checks

The clean install used Node 26.13.1 and npm 11.20.0 and reproduced lockfile SHA-256 `6db72e0e5e1d552057167daa059b1eed4113630d9672ef437807458ee5e3f75c`. It repeated the existing ESLint maintenance warning for the pinned version.

```powershell
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm test
npm run validate:data
npm run stage:terrain
npm run lint
npm run typecheck
npm run build
```

All 25 tests, lint, typecheck and the production build passed. The location tests cover Arabic and English alias matching, cancellation, category filtering, a deterministic 5,000-entry search, coordinate ordering and polygon validation, separate reference and historical geometry, atomic draft writes and stale revisions, deterministic JSON, and duplicate previews. The data check verified schema version 1 and 20 collections. Terrain staging verified 78 tile hashes.

## Chromium

The Browser plugin was unavailable. The checks used Playwright 1.63.0 with Chromium 157.0.8103.80. The local editor ran at `127.0.0.1:3405` with an isolated workspace. The location check used the built preview at `127.0.0.1:3408`, and the regression scripts used `127.0.0.1:3406`. The tests intercepted OpenStreetMap tile requests using a local tile or an intentional error. The catalog issued zero external search requests.

```powershell
# Set STUDIO_PLAYWRIGHT and STUDIO_CHROMIUM to the installed package and executable paths.
node scripts/verify-locations.mjs http://127.0.0.1:3405 http://127.0.0.1:3408 .tools/phase-06-browser
node scripts/verify-admin.mjs http://127.0.0.1:3405 http://127.0.0.1:3406 .tools/phase-06-browser/admin
node scripts/verify-appearance.mjs http://127.0.0.1:3405 http://127.0.0.1:3406 .tools/phase-06-browser/appearance
node scripts/verify-shells.mjs http://127.0.0.1:3406 .tools/phase-06-browser/shells
```

Use a fresh disposable workspace for each script that saves locally. The location script captures `desktop-location.png`, `location-390.png`, and `location-320.png` in its output folder.

| Flow | Observed result |
| --- | --- |
| Desktop authoring | Confirmed four separate modern reference points for Mecca, Medina, Cave of Thawr, and Quba Mosque. Historical geometry remained unknown until explicitly entered. An unknown-location record stayed searchable after reload. |
| Map and geometry | Basemap switches preserved center, zoom and bearing. Manual input rejected a detectable latitude/longitude reversal. Keyboard center selection and pointer drag updated the historical pin. Drawing completed a closed uncertainty polygon. The display identified modern, historical and uncertainty overlays. |
| Local save and duplicates | A simulated failed save preserved the pending edit and saved revision. Retry committed the location and its records together. The duplicate preview listed references without writing. Clicking a cluster opened the chooser and Enter selected the overlapping location. |
| Touch and deployed preview | At 390 × 844 and 320 × 640, the editor retained location and pending citation inputs when switching between the map and sheet. Catalog search worked during a reference tile outage. The manually attached citation appeared in identical repeated exports, and the preview issued zero writes. |
| Admin and map regressions | Browser Back, stale-edit recovery, appearance-independent basemap editing, read-only proposals, keyboard WebGL recovery, and map navigation passed across the existing shell and admin workflows. |
| Appearance regressions | Live raster and tint updates, typography and zoom, draft persistence, local publication, map reuse and keyboard focus passed in the existing appearance workflow. |

## Catalog coverage

The catalog contains modern reference coordinates for five reviewed entries. The authoring samples were disposable verification records. See the source and uncertainty notes in the [admin guide](admin-user-guide.md#offline-catalog).
