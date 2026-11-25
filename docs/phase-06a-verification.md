# Phase 06A verification

Verified on 24 November 2026. All publication and rollback writes used a disposable loopback workspace. The canonical seed matched the phase-start hashes across all 21 data files. The production preview served the read-only seed.

## Automated gate

The clean install used Node 26.13.1 and npm 11.20.0 and reproduced lockfile SHA-256 `6db72e0e5e1d552057167daa059b1eed4113630d9672ef437807458ee5e3f75c`. The pinned ESLint release emitted its existing maintenance notice.

```powershell
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm test
npm run validate:data
npm run stage:terrain
npm run lint
npm run typecheck
npm run build
```

All 28 tests, lint, typecheck, and the production build passed. The tests cover style inheritance, validation of effective zoom ranges, historical coordinates and uncertainty at scale, interior anchors for polygons with holes, mixed-publication rejection, stale revisions, and rollback that preserves the saved draft. Data validation confirmed schema version 1 and all 20 collections. Terrain staging confirmed all 78 tile hashes.

## Chromium

The Browser plugin was unavailable. Verification used the existing Playwright 1.63.0 and Chromium 157.0.8103.80 setup. Tests substituted local tile responses for OpenStreetMap and intentionally returned a tile error in the outage check.

```powershell
# Set STUDIO_PLAYWRIGHT and STUDIO_CHROMIUM to the installed package and executable paths.
node scripts/verify-location-publication.mjs http://127.0.0.1:3410 http://127.0.0.1:3411 .tools/phase-06a-browser
node scripts/verify-locations.mjs http://127.0.0.1:3412 http://127.0.0.1:3411 .tools/phase-06a-browser/locations
node scripts/verify-appearance.mjs http://127.0.0.1:3412 http://127.0.0.1:3411 .tools/phase-06a-browser/appearance
node scripts/verify-admin.mjs http://127.0.0.1:3412 http://127.0.0.1:3411 .tools/phase-06a-browser/admin
node scripts/verify-shells.mjs http://127.0.0.1:3411 .tools/phase-06a-browser/shells
```

Start the loopback editor with `npm run dev:edit -- --port 3410` or `--port 3412`, and serve the production build with `npm start -- --hostname 127.0.0.1 --port 3411`. Use a fresh disposable JSON workspace before each write-enabled test.

| Workflow | Observed behavior |
| --- | --- |
| Admin preview and save | Created `مكة المكرمة` at the disposable test coordinates `[39.826, 21.423]`, added source evidence and uncertainty, inherited the city marker shape, and set individual marker and label sizes. The working, saved and published views preserved the camera. |
| Publication and rollback | A public refresh showed the saved Arabic name, styled marker, and citation only after Publish. Restoring the preceding publication removed the QA location from the refreshed public map and retained its saved draft. |
| Public interactions | Mouse and keyboard selection, pan, resize, basemap switches, label zoom thresholds, bilingual labels and visibility passed. On 390 px and 320 px touch viewports, controls stayed within the page and focus located the historical marker. |
| Dense and uncertain records | A 5,004-record synthetic response verified the cluster chooser, searchable deep results, polygon selection, unknown record details without a marker, category filters, and list access when reference tiles failed. The higher-priority label won when clustered points separated at zoom 14. The test bounded the label layer at 150 DOM nodes and completed the fixture interaction sequence in 8.2 seconds on the QA workstation. |
| Read-only proposals | The same style edit produced two byte-identical JSON downloads. Save was disabled in production, the browser made zero write requests, and a production draft read returned 403. |
| Existing flows | Phase 06 location editing, Phase 05 appearance, admin drafts and proposals, basemap switching, and keyboard WebGL recovery passed at the existing desktop and mobile viewports. |

Screenshots in the ignored `.tools/phase-06a-browser` folder show the admin preview and the public map at 1440 × 900, 390 × 844 and 320 × 640. All location names, coordinates and citations added during verification are disposable fixtures.

## Publication scope follow-up

The original check treated an updated revision and timestamp on `natural-earth-ii` as an out-of-scope change. Draft review, publication and publication rollback now use the same content comparison. It ignores the top-level `revision`, `createdAt` and `updatedAt` fields. Workspace writes still check exact revisions and retain full records and generation history.

All 32 tests, data validation, lint, typecheck and the production build passed. The four regression tests cover metadata-only differences, saving and reverting an edit, rejection of a real out-of-scope edit, and location publication and rollback with a metadata-only basemap difference.

In a disposable copy of the reported workspace, the original implementation rejected publication with `mixed_publication`. After the fix, Chromium confirmed that Publish was enabled, the location publish request returned 200, and both saved locations appeared in the public list. Rollback returned 200 and retained the saved draft. All six original workspace file hashes matched the baseline.

### Development reload

The development API had cached a workspace instance created before the content comparison changed. An isolated server returned 422 after reloading the corrected workspace module because its API still reused that instance. The route now checks the cached instance against the current workspace class before reusing it. In the same server process, publication then returned 200 for both copied locations, and rollback retained the draft.

Chromium loaded the existing editor on port 3000 and confirmed that Publish was enabled and the basemap blocker was absent. This check sent zero write requests. The server remained running with the original workspace files, which still matched all six baseline hashes.

### Combined style and location publication

Verified on 25 November 2026. The location scope now accepts map and label style records and the settings that select appearance defaults. A regression test covers combined publication and rollback, including changes to an existing settings record and rejection of an unrelated calendar change. All 33 tests, data validation, lint, typecheck and the production build passed.

Chromium confirmed that Publish was enabled in the running editor. In an isolated copy, it published the two saved styles and two pending location edits together, then restored the previous publication while retaining the saved draft. All 12 original workspace file hashes matched the baseline.
