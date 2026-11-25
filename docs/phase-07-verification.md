# Phase 07 verification

Verified on 25 November 2026 with Node 26.13.1 and npm 11.20.0. The strict clean install preserved lockfile SHA-256 `6db72e0e5e1d552057167daa059b1eed4113630d9672ef437807458ee5e3f75c`.

## Automated gate

```powershell
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm run schema:generate
npm test
npm run validate:data
npm run stage:terrain
npm run lint
npm run typecheck
npm run build
```

All 39 tests passed. The new tests covered inclusive date ranges, era and year conflicts, overlapping eras, alternate calendars, unknown dates, original precision, stored estimates, unavailable boundaries, imported polygon holes and parts, self-intersections, seed import, stale revisions, local-only draft history, and revision-zero recovery. The version 1 schema and all 20 seed collections validated. Terrain staging verified the 78 tile hashes. Lint, type checking, and the production build passed.

## Browser setup

The Browser plugin was unavailable. Playwright 1.63.0 drove Chromium 157.0.8103.80 on the desktop and at narrow touch viewports. Publication and recovery used a disposable snapshot workspace. The sequential browser rerun used the Webpack development server after Windows resource limits interrupted the Turbopack QA servers. The separate production build used the project's standard Turbopack build.

```powershell
# Use the pinned runtime and run the editor command from a disposable copy.
$env:STUDIO_LOCAL_EDITOR_PORT = '3475'
node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port 3475

# Run from the project root in a separate terminal.
npm start -- --hostname 127.0.0.1 --port 3473
```

The desktop check edited an anchor and polygon with map and keyboard controls, rejected a crossing ring, attached evidence, and styled and published the region. A later edit was restored from its earlier saved draft without replacing other records. The public production map rendered the cited **الحجاز** label without a polygon and exposed the citations in its details.

The public checks passed at 1440 × 900, 390 × 844, and 320 × 640. They exercised combined era and year selection, an empty result for conflicting filters, year-zero rejection, the Hijri-to-Gregorian year choices, evidence access, keyboard selection, reduced motion, and unchanged camera position. The attribution remained within the viewport after closing the filters. The two touch viewports also exercised taking the map center as a label anchor and returning to the region form.

Publication rollback restored the preceding published snapshot and kept the saved draft. The production endpoint denied historical draft access. The final browser check reported no framework overlay or application console warnings or errors. Screenshots cover the Hijaz seed, all three public viewports, and both mobile editors.

The existing shell regression passed at all three viewports, including basemap switching, map selection, regional reset, navigation between the map and editor, and keyboard recovery after a WebGL startup failure.

The combined location browser suite reached the saved location draft before a raster timeout on return to the editor. Focused runs then passed location publication, styled labels, evidence, camera focus, rollback, and deterministic read-only proposals. The 5,004-record browser case passed clustering, polygon selection, category filters, access to unlocated records, and search during a tile outage. The location replay used the production frontend and the compiled local JSON adapter with a separate disposable workspace.

## Historical coverage

The packaged region dataset includes one undated Hijaz label with an approximate placement, two citations, and no boundary. Dated and disputed outlines used for verification came from synthetic fixtures in disposable workspaces. [Saudi Arabia Toponymic Factfile, p. 9](https://assets.publishing.service.gov.uk/media/6634ea881c82a7597d4f313e/Saudi_Arabia_Toponymic_Factfile.pdf) · [Handbook of Arabia, chapter IV, p. 96](https://www.qdl.qa/en/archive/81055/vdc_100037114035.0x00006a)

## Time-aware historical names follow-up

The previous renderer always read the primary name for map labels. The replacement uses the shared historical-year matcher for display names, with an optional editorial preference for overlaps. The original approximate 5–7 AH entry was checked read-only against the saved and published records.

The production frontend and local JSON adapter ran against a disposable workspace in Chromium. Working, saved, published, and public maps all showed **اسم ثاني** in 5, 6, and 7 AH and **وادي السيرة** in 4 AH, 8 AH, and the undated overview. Chromium also checked the combined era and year filter, approximate Gregorian overlap, the cited name in details, and the region's stable identity and polygon. A second browser run verified that an unresolved overlap keeps the primary label, then saved and published an explicit editorial preference and confirmed the corresponding public label.

All 42 automated tests, schema and data validation, lint, type checking, and the production build passed. All 33 original workspace files matched their pre-test SHA-256 hashes.
