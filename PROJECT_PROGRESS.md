# Historical Map Studio progress

Current phase: 00 — Repository initialization and dependency audit. Status: Ready for manual PR.
PR: Pending. User acceptance: Pending. Phase 01 authorization: Pending. Phases 01–14: Not started.
Tests: Passed (3/3). Data validation, lint and typecheck: Passed. Production build: Passed. The user owns publication, PRs, merges and acceptance.

## Task history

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

## Acceptance and handoff

- P00-A01 technical criteria met. Clean checkout reproduced the pinned baseline. Browser QA passed. No architectural pin deviations. User acceptance pending.
- P00-H01 Ready for manual PR. Local base main at f82c90b. Local compare codex/phase-00 at d9b69a0. PR link pending from user. Phase 01 authorization pending.
- Commands: npm ci --strict-peer-deps --no-fund --no-audit, npm test, npm run validate:data, npm run lint, npm run typecheck, npm run build, git diff --check, git diff --check main...HEAD. Browser commands, screenshots, error recovery and limits are in [the tracked report](docs/phase-00-verification.md).
- Dataset and database schema changes: none. Source decision MAP-001 remains open. GDAL and PMTiles evaluation is deferred. The pinned ESLint maintenance notice is recorded as DEP-001.
- STOP at Phase 00. Phases 01 through 14 remain Not started.
- Final workspace rerun at d9b69a0: npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit, tests, data validation, lint, typecheck, production build and diff check all exited 0. Working tree clean. The disposable QA checkout was restored to clean tracked contents. Automatic command review blocked its recursive cleanup under Windows Temp.
