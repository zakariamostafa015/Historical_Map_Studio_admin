# Phase 13 verification

Phase 13 polishes the map, journey story, Admin forms and editorial feedback. The production public map can reopen offline after preparing the published snapshot and viewed Natural Earth terrain.

## Environment and reproducibility

Use Node 26.13.1, npm 11.20.0, Playwright 1.63.0, and Chromium 157.0.8103.80. The Browser plugin was unavailable, so the checks used Playwright directly with the installed Chrome executable. The local production server used port 3413. A disposable loopback editor on port 3313 handled the editorial checks. The local PMTiles proof used ports 3397 and 3398.

Stage the verified terrain before the production build. Run the checks from the Studio repository.

~~~powershell
npm run stage:terrain
npm run build
npm start -- --hostname 127.0.0.1 --port 3413
~~~

Use a separate shell with the same pinned Node version to run the browser checks and measurements. The optional second verification URL must address a disposable editor because it saves, reviews, publishes, and rolls back a record.

~~~powershell
node scripts/verify-phase-13.mjs http://127.0.0.1:3413 http://127.0.0.1:3313
node scripts/verify-journeys.mjs http://127.0.0.1:3413 --seed
node scripts/verify-timeline.mjs http://127.0.0.1:3413 --seed
node scripts/measure-phase-13.mjs http://127.0.0.1:3413
~~~

Set `STUDIO_CHROMIUM` to the browser executable when Playwright's browser is unavailable. The verification script saves screenshots in the OS temporary directory under `studio-phase-13-evidence`, or in `STUDIO_PHASE_13_EVIDENCE` when set.

## Terrain and data integrity

- All 78 staged Natural Earth tiles matched the original manifest. The tile payload occupies 3,723,320 bytes. A production request carrying the version received the immutable cache policy.
- The two loopback PMTiles ranges returned HTTP 206 with exact byte counts and ranges and the same ETag. Chromium also read bytes 0–16,383 cross-origin from the temporary proof with the allowed loopback origin and exposed `Content-Range` and `ETag` headers. Production HTTPS and CORS remain subject to verification on the chosen host.
- The 22 bundled data files and 59 live workspace files matched their starting SHA-256 hashes. The live atlas still opens at draft revision 55 and published revision 58. The sample retains both Medina associations and their source locators. The existing atlas research gaps remain visible in the completeness report, including the unlocated Bark al-Ghimad record.

## Feature checks

| Area | Coverage |
| --- | --- |
| Public map and story | Desktop, 768 px tablet, 390 px, and 320 px. Verified independent layer switches, intact camera and playhead, pause and resume, and the story disclosure with both motion preferences. |
| Journeys and timeline | Bundled journeys and timeline regression passed at 1440, 390, and 320 px. Verified the two independently positioned traces, shared event, follow suspension, sourced story details, and text steps. |
| Scale and recovery | An in-memory 5,000-point cluster reached subsequent pages and its final search result. Snapshot, tile, and WebGL failures recovered through the existing map or new retry controls. |
| Offline | Reopened the public map, saved terrain, and character search in a fresh offline tab. Verified neutral terrain for uncached areas, a failed first offline visit, and previous-release recovery after an interrupted update. |
| Admin | Four widths. Verified section state, persistent actions, Arabic coordinate and date feedback, and the date issue link at 320 px. A disposable editor completed save, rejection, resubmission, approval, publication and rollback. |

Text contrast against the paper background measured 11.62:1 for primary text, 5.79:1 for muted text, 4.92:1 for the focus outline, and 7.46:1 for the validation text.

The pinned clean install preserved the lockfile. All 68 automated tests passed, and data validation verified schema version 1 and 21 canonical collections. Lint, type checking and the production build passed. The production draft endpoint returned HTTP 403.

## Performance

The harness took medians from three fresh Chromium contexts per scenario and restarted the browser between scenarios. Both builds served the same terrain and bundled historical records. The throttled profile used 80 ms latency, 10 Mbps download, 2 Mbps upload, and 4× CPU slowdown. The camera timing marks the first reported map view. Terrain readiness marks completion of the visible historical raster. Startup JavaScript is browser-reported transfer size, including the shared map engine.

| Public viewport | Camera ready before → after | Terrain ready before → after | Initial terrain requests and bytes, both builds |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 632 → 661 ms | 1,269 → 1,193 ms | 16 / 779,470 |
| 390 × 844 | 738 → 622 ms | 1,316 → 1,192 ms | 4 / 209,074 |
| 320 × 640 | 660 → 612 ms | 1,300 → 1,170 ms | 2 / 55,844 |
| 390 × 844, throttled | 5,343 → 5,440 ms | 7,221 → 6,693 ms | 4 / 209,074 |

Public startup JavaScript went from 661,853 to 667,343 bytes, an increase of 0.8%. The throttled terrain target of 7 seconds was met.

| Admin viewport | Camera ready before → after | Terrain ready before → after | Initial terrain requests and bytes, both builds |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 635 → 765 ms | 1,287 → 1,317 ms | 16 / 779,470 |
| 390 × 844 | 615 → 811 ms | 1,255 → 1,358 ms | 4 / 209,074 |

Admin startup JavaScript went from 729,239 to 705,349 bytes, a 3.3% reduction against a 10% target. Admin camera readiness regressed at both widths. Full terrain readiness stayed within the 10% tolerance. A trial that started the Admin map engine earlier increased desktop terrain time to 1,443 ms. The final build retains deferred initialization in Admin.

| Public viewport | Pan and zoom p95 | Playback p95 | Follow p95 | Retained JS heap |
| --- | ---: | ---: | ---: | ---: |
| 1440 × 900 | 16.8 → 16.9 ms | 16.8 → 16.9 ms | 16.8 → 16.9 ms | 11.9 → 11.9 MiB |
| 390 × 844 | 16.9 → 16.8 ms | 16.8 → 16.8 ms | 16.9 → 16.9 ms | 12.0 → 11.6 MiB |
| 320 × 640 | 16.8 → 16.8 ms | 16.9 → 16.9 ms | 16.9 → 16.9 ms | 11.0 → 11.3 MiB |

Retained heap was measured after garbage collection in the page renderer. Pre-collection mobile heap was 18.5 → 27.0 MiB at 390 px and 21.6 → 16.4 MiB at 320 px. Both mobile profiles used Chromium emulation.
