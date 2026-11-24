# Phase 05 verification

Verified on 23 November 2026 in an isolated Studio copy. The appearance workflow starts in **Styles**, previews changes on the existing map, and publishes selected defaults through the local workspace. The deployed workflow exports a JSON proposal.

## Build and data checks

The strict clean install used Node 26.13.1 and npm 11.20.0 and preserved the lockfile SHA-256 `6db72e0e5e1d552057167daa059b1eed4113630d9672ef437807458ee5e3f75c`.

```powershell
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm test
npm run validate:data
npm run stage:terrain
npm run lint
npm run typecheck
npm run build
```

All 21 tests passed. Data validation verified schema version 1 and 20 canonical collections. Terrain staging verified all 78 hashes. Lint, typecheck, and the production build passed. The clean install repeated the existing maintenance warning for pinned ESLint 9.39.5.

## Chromium workflow

The Browser plugin was unavailable. The checks used Playwright 1.63.0 and Chromium 157.0.8103.80. The browser uses the verified Natural Earth II tiles and intercepts OpenStreetMap requests with a local tile. The live availability of OpenStreetMap was outside these checks.

```powershell
# Start each server in a separate shell after building.
npm run dev:edit -- --port 3395
npm start -- --hostname 127.0.0.1 --port 3396

# Set STUDIO_PLAYWRIGHT and STUDIO_CHROMIUM to the installed package and browser paths.
node scripts/verify-appearance.mjs http://127.0.0.1:3395 http://127.0.0.1:3396 evidence
node scripts/verify-admin.mjs http://127.0.0.1:3395 http://127.0.0.1:3396 evidence-admin
node scripts/verify-shells.mjs http://127.0.0.1:3396 evidence-shells
```

Run the appearance check with a fresh local workspace in a disposable copy. It saves and publishes test styles. The shell check also uses the Phase 01 proof tiles under `processing/phase-01-proof/site/tiles`.

| Check | Result |
| --- | --- |
| Live raster rendering | Chromium detected canvas pixel changes from presets in both modes and from the historical tint. Comparing versions preserved camera and marker and issued no additional tile requests. |
| Label previews | At 1440 × 900, changing priority switched the visible sample in an overlapping pair. Arabic and English rendered on the map. Labels followed the zoom limits and avoided the marker and controls. |
| Save and publication | A simulated failed write retained the editor state and stored revision. Saving survived reload. The public map rendered the independent published defaults for both modes. Other collections matched the original snapshot. |
| Mobile RTL | 390 × 844 and 320 × 640 kept one map, restored keyboard focus on the way to preview, fit attribution within the viewport, and downloaded identical JSON on repeated export. Production issued zero write requests. |
| Regression checks | The admin and shell checks passed at all three widths, including Phase 04 conflict reapplication, browser Back, map navigation, reference outage, and keyboard recovery from a simulated WebGL failure. The default desktop map occupied 79% of the usable viewport. |

Screenshot review caught a clipped font name and 320 px attribution. The revised layout passed the repeat checks. The appearance harness captures `desktop-raster.png`, `desktop-labels.png`, and mobile editor and map views in its output directory.

## Remaining scope

The approved whole-map tint alters land and water together. A sea-only overlay remains a separate source and coastline alignment task. The sample labels use approximate reference points and appear only in the editor.
