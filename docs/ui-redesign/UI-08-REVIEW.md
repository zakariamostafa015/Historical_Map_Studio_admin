# UI-08 · Cross-workflow verification

The owner provisionally accepted UI-07 and approved UI-08 implementation on 2026-12-04. Original Phase 14 is paused. The application and editorial gates passed. Final UX acceptance is blocked on live screen-reader and physical-device coverage and disposition of the terrain target. [Phase brief](phases/phase-08.md) · [UI-07 handoff](UI-07-REVIEW.md)

## Environment and evidence

Windows loopback used Node 26.13.1, npm 11.20.0, and Chromium 157.0.8103.80 with SwiftShader. The production browser checks used the bundled atlas. Editorial writes used fresh disposable loopback copies. The gallery pairs the public and Admin openings with UI-01 and pairs current playback with UI-07. [Local evidence gallery](../../.tools/ui-08-evidence/index.html)

| Viewport | Public map top | Usable opening map | Usable paused map | Usable map with Story open |
| --- | ---: | ---: | ---: | ---: |
| 1440 × 900 | 114 px | 716 px | 709 px | 533 px |
| 768 × 1024 | 114 px | 840 px | 833 px | 368 px |
| 390 × 844 | 114 px | 602 px | 599 px | 215 px |
| 320 × 640 | 134 px | 407 px | 379 px | 163 px |

Opening and paused playback met the UI-03 map-space targets. Attribution was visible at each width. [Layout measurements](../../.tools/ui-08-evidence/after/layout.json) · [UI-03 thresholds](phases/phase-03.md)

## Public atlas, motion, and accessibility

- **Pass · Production browser matrix.** The shell, timeline, journeys, and Phase 13 production verifiers passed. The four-width checks exercised year-zero recovery, Arabic-Indic input, source calendar projection, both timeline modes, layer switches, attribution and keyboard WebGL retry. The stops-only case held the camera until the explicit known-location fit and rendered no unsupported trace. [Timeline log](../../.tools/ui-08-evidence/timeline.log) · [Journeys log](../../.tools/ui-08-evidence/journeys.log) · [Shell log](../../.tools/ui-08-evidence/shells.log)
- **Pass · Recorded motion inspection.** Visually inspected rendered frames from the 1440 × 900 and 390 × 844 recordings. The traces extended as the playhead advanced. The camera held before follow, moved after follow was enabled, and showed the resume control after manual zoom. A separate desktop pointer-pan check suspended follow and confirmed that explicit resume moved the camera again. Playback advanced to 2 AH and displayed the Badr story while retaining the earlier traces in cumulative mode. Automated checks confirmed independent trace and marker geometry, a single shared event, source access, the traveler fit, and reduced-motion steps. [Desktop frames](../../.tools/ui-08-evidence/journey-frames-1440.png) · [Compact frames](../../.tools/ui-08-evidence/journey-frames-390.png) · [Recordings and gallery](../../.tools/ui-08-evidence/index.html) · [Pointer-pan log](../../.tools/ui-08-evidence/pan-follow.log)
- **Pass · Responsive browser checks.** Covered the four widths, keyboard focus return, 959/960 px transition, touch emulation, 200% public text at 320 px and both motion preferences. The 320 px capture shows the period field and attribution in the enlarged layout. Sampled text contrast ranged from 5.08:1 to 13.97:1, including 7.93:1 for year validation. The primary Atlas and Admin controls sampled at 320 px were at least 44 × 44 CSS px. [Contrast measurements](../../.tools/ui-08-evidence/contrast-retry.log) · [Enlarged-text capture](../../.tools/ui-08-evidence/after/text-200-320.png)
- **Blocked · Live Windows Narrator and physical mobile testing.** Desktop control stopped when it could not verify the active Chrome URL. The recordings and automated browser checks provide playback and interaction evidence. A live Windows Narrator session, Arabic speech output, Android Chrome with TalkBack, and iPhone Safari with VoiceOver still need verification.

## Terrain and production recovery

The two loopback origins served the same app build, seed, and terrain. The Phase 13 harness alternated origins across three fresh contexts per profile. The 390 × 844 throttled case used 80 ms latency, 10 Mbps down, 2 Mbps up, and 4× CPU slowdown.

| 390 × 844 terrain measurement | Primary origin | Control origin |
| --- | ---: | ---: |
| Throttled, full matrix | 7.774 s | 7.399 s |
| Throttled, first profile in the separate repeat | 7.260 s | 7.070 s |
| Unthrottled, full matrix | 1.476 s | 1.366 s |

The isolated profile missed the 7 s target by 260 ms and 70 ms. All throttled runs requested eight tiles and transferred 464,870 tile bytes and 671,789 bytes of startup JavaScript. The separate trace placed the first tile requests at 5.749–6.151 s, with the final responses 0.528–0.561 s later. The raster became ready 0.181–0.286 s after the final responses. Main-thread long tasks accounted for roughly 4.2–4.4 s before the first request. This points to startup and map initialization as the larger share of the delay. No measured result supports a terrain-payload change.

At the compact widths, pan, playback and follow p95 were 16.8–16.9 ms. Desktop playback p95 was 32.8 ms on one origin and 17.1 ms on the identical-build control. Retained heap ranged from 11.7 to 12.9 MiB across public profiles. The repeat also shows timing variation between identical builds. Keep the terrain target open for owner disposition. [Full runs](../../.tools/ui-08-evidence/performance-paired.log) · [Repeat](../../.tools/ui-08-evidence/performance-phone-repeat.jsonl) · [Timing trace](../../.tools/ui-08-evidence/terrain-trace-clean.log)

**Pass · Recovery and isolation.** The Phase 13 verifier exercised snapshot and tile retry, the 5,000-point chooser, cached and partial terrain, first offline visit, and interrupted cache-upgrade fallback. The shell verifier separately exercised keyboard WebGL retry. Production Admin produced matching proposal downloads at both entry points at all four widths. The verifier read back the downloaded files, the draft endpoint returned 403, and the browser issued zero Studio writes. [Recovery log](../../.tools/ui-08-evidence/production-matrix.log) · [Proposal log](../../.tools/ui-08-evidence/proposals.log)

## Route and editorial workflows

- **Pass · Route editor.** A fresh pinned install reproduced the timeout at the retired heading. The verifier now checks the shared leg inside the working comparison and still asserts the affected routes and people. The editor-only rerun passed drag, undo, confirmation, draft isolation, publication, rollback, fork, import and export. The full-mode public steps needed current Settings, Atlas and Period selectors. The full verifier passed the public steps at 1440, 390, and 320 px and then completed the editor workflow. This confirms the original editor timeout came from the outdated heading expectation. [Original timeout](../../.tools/ui-08-evidence/route-original-editor.log) · [Corrected editor run](../../.tools/ui-08-evidence/route-editor-retry.log) · [Full verifier](../../.tools/ui-08-evidence/route-full-final.log) · [Route screenshots](../../.tools/ui-08-evidence/route-full/)
- **Pass · Editorial comparison and decisions.** The disposable editorial fixture passed all four comparison widths, 200% text, exact saved and published dates, cited evidence, and keyboard entry. The workflow check passed rejection and approval invalidation, publication blockers, publication, both restores, import preview, merge, bulk visibility, and blocked stale recovery. [Four-width comparisons](../../.tools/ui-08-evidence/editorial-capture-retry.log) · [Workflow](../../.tools/ui-08-evidence/editorial-workflow-retry.log) · [320 px review accessibility tree](../../.tools/ui-08-evidence/editorial/review-tree-320.yaml) · [Compact publication and rollback](../../.tools/ui-08-evidence/phase13-editorial-clean.log)
- **Pass · Record editing and map handoffs.** All four widths passed evidence search, return to the initiating control, date recovery, and location, region and shared-route capture cancellation. The route editor run covered applying and undoing the edited vertex. [Record-editor log](../../.tools/ui-08-evidence/record-editors.log)
- **Pass · Admin journey previews.** The disposable fixture exercised playback in Working, Saved Draft, and Published, and the temporary override reset on reload. [Preview log](../../.tools/ui-08-evidence/editor-journeys-clean.log)
- **Pass · Public Valley evidence.** The four-width fixture probe reached the scribe by Arabic alias, navigated from the Foundation event to its source locator and related records, inspected an unlocated place, and checked cited era aliases at 6 and 61 AH. The full Valley verifier passed authoring and draft privacy, then opened a separate public browser context to check the corrected citation after publication and the original locator after rollback. The correction remained in the saved draft. [Valley workflow log](../../.tools/ui-08-evidence/valley-verified.log) · [Valley screenshots](../../.tools/ui-08-evidence/valley/)

## Verification commands and integrity

- `npm test` passed all 68 tests. `npm run validate:data` verified schema v1 and 21 collections. `npm run lint`, `npm run typecheck`, and `npm run build` passed. [Pinned gate logs](../../.tools/ui-08-evidence/)
- Production used `npm start -- --hostname 127.0.0.1 --port 60113`. The production matrix used `node scripts/verify-shells.mjs <production> <evidence>`, `node scripts/verify-timeline.mjs <production> --seed`, `node scripts/verify-journeys.mjs <production> --seed`, and `STUDIO_PHASE_13_CHECKS=ui,recovery,scale,offline,upgrade` with `node scripts/verify-phase-13.mjs <production>`. The proposal command used `node scripts/verify-admin.mjs <production> <production> <evidence> --production-only`.
- Disposable workflows used `node scripts/verify-routes.mjs <route-copy> [--editor-only]`, `node scripts/verify-history-workbench.mjs <valley-copy>`, `node scripts/verify-editorial-review.mjs <editor> <evidence> [workflow]`, and `node scripts/verify-journeys.mjs <preview-editor> --admin-only`. The compact save and restore case used `STUDIO_PHASE_13_CHECKS=editorial` with `node scripts/verify-phase-13.mjs <production> <editor>`. The disposable journey preview seed disabled animation on the two Hijrah routes so the temporary override could be verified.
- The full performance matrix used `node scripts/measure-phase-13.mjs <primary> <control>` with both loopback origins on the same build. [Phase 13 reproduction instructions](../phase-13-verification.md#environment-and-reproducibility) · [Valley workspace setup](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows)
- SHA-256 digests matched for 167 protected files, including all packaged historical records, the live `.studio-data`, schema and package pins, and staged terrain tiles. The production build regenerated the ignored public offline worker, the sole changed digest. [Before](../../.tools/ui-08-evidence/protected-before.json) · [After](../../.tools/ui-08-evidence/protected-after.json) · [Comparison](../../.tools/ui-08-evidence/protected-comparison.json)

## Local handoff

Suggested PR title **UI-08 · Verify the public atlas and editorial workflows**.

- Stage `scripts/verify-routes.mjs`, `scripts/verify-history-workbench.mjs`, and `QA_HISTORICAL_SCENARIO.md`.
- Stage `docs/ui-redesign/phases/phase-08.md`, `docs/ui-redesign/PROGRESS.md`, and this review report. Attach selected screenshots, playback recordings, and logs from the ignored local evidence gallery.
- Keep the 7 s terrain target, live Windows Narrator, Android Chrome with TalkBack, and iPhone Safari with VoiceOver open for owner disposition before final UX acceptance. The owner handles the PR and phase acceptance.
