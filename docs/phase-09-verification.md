# Phase 09 verification

Verified on 29 November 2026 with Node 26.13.1, npm 11.20.0, Playwright 1.63.0, and Chromium 157.0.8103.80.

## Automated checks

| Check | Result |
| --- | --- |
| `npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit` | Passed in a disposable copy. The lockfile SHA-256 stayed `6db72e0e5e1d552057167daa059b1eed4113630d9672ef437807458ee5e3f75c`. |
| `npm run schema:generate` and `npm run validate:data` | Passed for 21 canonical collections, with a default empty shared-leg collection for earlier version 1 data. |
| `npm test` | 54 passed. Coverage includes separate participation evidence, legacy snapshots, endpoint matching, closed loops, gaps, sea legs, GeoJSON precision, scope confirmation, forks, review revisions, and rollback. |
| `npm run lint` and `npm run typecheck` | Passed. |
| Terrain staging | All 78 Natural Earth II tiles matched the existing manifest in a disposable copy. |
| `npm run build` | Passed using the standard Turbopack production build. |
| Production smoke | Chromium rendered the terrain and the empty public route directory. The production snapshot used the packaged seed even in a workspace that held QA drafts. The draft API returned HTTP 403. |

## Browser results

The Browser plugin was unavailable. Playwright ran Chromium at 1440 × 900 and at touch-emulated 390 × 844 and 320 × 640.

- The desktop editor dragged a shared waypoint, undid the move, and saved a coordinate change after explicitly confirming the two affected journeys and characters. Cancelling the first confirmation left the saved draft intact.
- Working, saved, and published previews were separate. Publication made the updated shared trace visible, and forking a journey left the other journey on the shared original. Restoring the previous publication left the revised draft available.
- The public map started with the overlay off. The run checked the confidence legend, era and Hijri/Gregorian filtering, undated browsing, source locators, and keyboard focus when opening, following links from, and closing route details.
- Touch interaction fit the map to a selected route and exported its geometry at both narrow widths. The desktop editor created a draft from a GeoJSON file and preserved its exact coordinate order. The citation check kept Publish disabled for that uncited draft.
- The run verified terrain readiness, RTL layout without horizontal overflow, reduced motion, and the absence of relevant console or framework errors. Its console filter allows the known development stylesheet preload warning. Screenshots are available in the run’s `qa-output` directory.

## Data isolation

The packaged seed has empty route, shared-leg, segment, and waypoint collections. The Valley fixture extends the fictional Phase 08 scenario and provides geometry for editing and display checks. The Hijrah fixture records independently cited participation and named stops, with undrawn geometry. The source locators for those claims are Sahih al-Bukhari 3905 and 3906. [Narration 3905](https://sunnah.com/bukhari/63/130) · [Narration 3906](https://sunnah.com/bukhari/63/131)

SHA-256 manifests for all 48 files in the original local workspace matched before and after QA. The modern ocean reference is a coarse regional advisory. Short crossings and historical shorelines still require source review. [Ocean reference and reproduction](geospatial-pipeline.md#phase-09-ocean-crossing-advisory)

## Browser reproduction

Run `npm test` to compile the QA fixtures. Prepare a disposable copy in the operating system’s temporary directory named `studio-phase09-<id>`, with the pinned dependencies, the staged MapLibre worker, and the verified terrain tiles. Run `node scripts/verify-routes.mjs $scenarioCopy` from the Studio project directory. The harness requires a fresh copy without a `.studio-data` directory, starts a loopback editor, and writes screenshots under `qa-output` in that copy. Set `STUDIO_PLAYWRIGHT` or `STUDIO_CHROMIUM` to select an installed Playwright module or Chromium executable as needed.
