# Historical Map Studio progress

Current phase: 01 — Geospatial asset forensics and basemap proof. Status: Ready for manual PR.
Phase 00: Accepted by user. Phase 01 implementation authorized. Phases 02–14: Not started.
The user owns all Git and GitHub operations. Phase 01 PR acceptance is pending.

## Phase 01 task history

- P01-T01 complete. Natural Earth II with Shaded Relief, Water, and Drainages. The publisher page labels the large archive 3.2.0 and the bundled sidecar reports 2.0.0. Both publisher endpoints reported the same size and ETag. The archive, source TIFF, and sidecars were inventoried and checksummed.
- P01-T02 complete. User approved WGS 84 bounds `[24, 11, 62, 39]` in west, south, east, north order.
- P01-T03 complete. Source pixels are 1 arc minute. The useful regional tile limit is z6 at 256 pixels per tile. Mecca and Thawr need a higher-resolution source for local terrain details.
- P01-T04 complete. The GDAL pipeline validates source registration, crops the geographic bounding box, and warps to the z6 Web Mercator grid with an alpha mask.
- P01-T05 complete. Generated 78 tiles across z3–6. Lossless WebP preserved visible RGB and alpha while reducing total tile bytes from 5,234,833 to 3,723,320. Coast and mountain samples include PNG, lossless WebP, quality-90 WebP, and quality-90 JPEG.
- P01-T06 complete. Built raster PMTiles and XYZ from the same tile bytes. Confirmed HTTP `206`, matching `Content-Range`, and a stable `ETag` locally. Chose XYZ for the Phase 02 local basemap.
- P01-T07 complete. Two fresh builds produced identical manifests, including all 78 tile hashes and the PMTiles archive hash. The source, pipeline outputs, and proof site are under the ignored processing directory.
- P01-V01 passed. Seven coordinate checks and 71 interior borders passed. Visually reviewed the source and tile comparisons. Both map formats passed Chromium at 1440 × 900, 390 × 844, and 320 × 640, with keyboard and touch zoom. The production shell navigation and RTL smoke checks passed at the same sizes.
- P01-V01 project checks passed. Pinned Node 26.13.1 and npm 11.20.0, strict clean npm install with identical lockfile, tests 3/3, data validation, lint, typecheck, and production build. The GIS environment lock resolved in a dry run. The [geospatial pipeline report](docs/geospatial-pipeline.md) contains the commands, browser statistics, and evidence.
- P01-A01 met. Both sources render without requesting the master TIFF. Alignment and zoom limits are recorded. No canonical data or database schema changes. Detailed local terrain remains a future source decision.
- P01-H01 ready for manual PR. Stop before Phase 02 until the user confirms acceptance.

## Phase 00 task history

- P00-T01 complete. Read the Studio 1.0 and Explorer 1.1 blueprints completely. Studio is independent. Explorer provides read-only conventions and exact pins. Studio will have its own runtime, lockfile, sources and build. Preserve the supplied blueprint and ignore policy as the common Git base. The user selected a local-only progress log and a tracked verification summary.
- Open issue: the supplied Natural Earth I land-cover bundle differs from the approved Natural Earth II basemap. Await a source decision before Phase 01.
- P00-T02 complete. Exact pins resolved in the strict dry run. Verified the official Node Windows archive checksum, extracted the runtime into Studio .tools, and confirmed Node 26.13.1 Lithium and npm 11.20.0. See docs/dependency-audit.md.
- P00-T03 in progress. Created the app configuration, layout, local IBM Plex Sans Arabic fonts and OFL, semantic theme, test runner and data baseline checks. First installation is resolving with strict peers. npm reports the pinned ESLint release is deprecated.
- P00-T04 complete. Configured the source alias and created all ten blueprint directories. Git placeholders preserve empty directories across checkouts.
- P00-T05 complete. Inventory records all five original files, actual product and license. Verified exclusions for the local tracker, master TIFF, generated tiles, processing workspace and credentials. Original raster was not processed.
- P00-T06 complete. Added setup and phase workflow, architecture decisions, changelog and initial issues. Recorded the existing-map mismatch, future GIS tool availability, initial manual PR base and pinned ESLint maintenance notice.
- P00-T03 complete. First strict installation succeeded (388 packages) and produced the standalone npm lockfile. The only reported maintenance warning was pinned ESLint 9.39.5.
- P00-T07 complete. Added map and admin routes, accessible navigation, skip links, static empty states and Arabic route/global error boundaries. Added baseline and shell test coverage. P00-V01 in progress.
- P00-V01 verification. Fresh clone installed with npm ci --strict-peer-deps and preserved its lockfile checksum. Baseline tests 3/3, data validation, lint, typecheck and production build passed. Verified both routes in the in-app development browser and with instrumented Chromium on development and production at 1440×900, 390×844 and 320×640. Both route and root error injection probes recovered via keyboard retry in an isolated production build. See tracked report for exact commands and evidence.

## Phase 00 acceptance and handoff history

- P00-A01 technical criteria met. Clean checkout reproduced the pinned baseline. Browser QA passed. No architectural pin deviations. User acceptance pending.
- P00-H01 Ready for manual PR. Local base main at f82c90b. Local compare codex/phase-00 at d9b69a0. PR link pending from user. Phase 01 authorization pending.
- Commands: npm ci --strict-peer-deps --no-fund --no-audit, npm test, npm run validate:data, npm run lint, npm run typecheck, npm run build, git diff --check, git diff --check main...HEAD. Browser commands, screenshots, error recovery and limits are in [the tracked report](docs/phase-00-verification.md).
- Dataset and database schema changes: none. Source decision MAP-001 remains open. GDAL and PMTiles evaluation is deferred. The pinned ESLint maintenance notice is recorded as DEP-001.
- STOP at Phase 00. Phases 01 through 14 remain Not started.
- Final workspace rerun at d9b69a0: npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit, tests, data validation, lint, typecheck, production build and diff check all exited 0. Working tree clean. The disposable QA checkout was restored to clean tracked contents. Automatic command review blocked its recursive cleanup under Windows Temp.
