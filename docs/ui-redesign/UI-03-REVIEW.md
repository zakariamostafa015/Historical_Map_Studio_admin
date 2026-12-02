# UI-03 · Public atlas verification and handoff

The owner accepted UI-02 and authorized UI-03 on 2026-12-02. This phase delivers the compact public atlas toolbar, the playback dock, the responsive discovery and settings panels, and public recovery states. The Admin route shares the renderer and keeps its existing workspace. [Phase brief](phases/phase-03.md) · [Progress](PROGRESS.md)

## Layout and screenshots

| Viewport | UI-02 canvas top / visible height | UI-03 canvas top | UI-03 usable opening height | UI-03 usable paused height | Usable height with settings open |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 | 631 / 269 px | 114 px | 716 px | 709 px | 540 px |
| 768 × 1024 | 671 / 353 px | 114 px | 840 px | 832 px | 342 px |
| 390 × 844 | 871 / 0 px | 114 px | 602 px | 627 px | 218 px |
| 320 × 640 | 945 / 0 px | 134 px | 407 px | 407 px | 163 px |

Measured before scrolling. A usable rectangle excludes controls, links, and panels and spans at least 70% of the canvas width. The panels are nonmodal. With a compact sheet open, all three compact sizes retain at least 25% usable map height. The desktop drawer preserves the opposite side for terrain and controls. [Screenshot gallery](../../.tools/ui-03-evidence/index.html) · [Measurements](../../.tools/ui-03-evidence/layout.json)

The bundled atlas has no authored opening camera. UI-03 keeps the same overview center and adjusts the default zoom to fill the new viewport with the existing Natural Earth II extent. Explicit published cameras take precedence. Pan, zoom, bearing, layer state, selection and paused playhead are retained through panel and basemap changes or responsive resizing. A journey still uses its existing fit-to-route behavior, so the frame shape can change its fitted zoom. The screenshot pairs use the same bundled records and action sequence. The separate saved-camera pair fixes center, zoom, and bearing on both builds. [Camera-matched phone before](../../.tools/ui-03-evidence/before/same-camera-390.png) · [After](../../.tools/ui-03-evidence/after/same-camera-390.png)

## Verification

Windows loopback with Node 26.13.1, npm 11.20.0, and Chromium 157.0.8103.80 with SwiftShader. The Browser plugin was unavailable. Used the installed Playwright harness and local reference tiles for deterministic reference-mode checks.

| Check | Result |
| --- | --- |
| Pinned application checks | Pinned production build, lint, typecheck, data validation (schema v1 and 21 collections), and 68 tests passed. |
| Shell and attribution | Passed at all four review sizes. The original desktop credit assertion now passes. Natural Earth and OpenStreetMap credits retained their links and remained in view, focusable, and unobstructed with settings open. Reference search, keyboard WebGL retry, basemap switching and camera reset passed. [Shell log](../../.tools/ui-03-evidence/shells.log) |
| Discovery and playback | Browser checks covered keyboard and touch, query and focus return, year-zero rejection, Arabic-Indic year entry, both motion preferences, pending and paused states, panel changes, and the 5,000-point chooser. The touch fixture also passed Arabic and English aliases, places without geometry, navigation from undated timeline entries, and returning from an overlapping region. [Touch fixture log](../../.tools/ui-03-evidence/public-edge.log) |
| Responsive accessibility | Passed the 959/960 px boundary, 200% text reflow at 320 px, visible focus return, and keyboard pan while the sheet was open. Chromium’s accessibility tree exposed the credit, named region, and close button. A manual screen-reader session, physical devices, and other browser engines were unavailable. [Accessibility tree](../../.tools/ui-03-evidence/accessibility-390.yml) |
| Recovery and isolation | Production Phase 13 UI, recovery, scale, offline and cache-upgrade checks passed. Packaged data, live studio files, pinned dependencies, and provider assets matched their starting hashes. The scoped camera code changed and the build regenerated the ignored offline worker. Production draft requests returned 403. [Phase 13 log](../../.tools/ui-03-evidence/phase13.log) · [File comparison](../../.tools/ui-03-evidence/protected-after.json) |
| Admin | Production preview smoke passed at four sizes. Compact route fit and GeoJSON export passed at 390 and 320 px. Desktop route-handle dragging and undo passed at 1440 px with the fictional Valley fixture in a disposable loopback editor. [Desktop drawing log](../../.tools/ui-03-evidence/admin-desktop.log) · [Admin screenshots](../../.tools/ui-03-evidence/admin/) |

### Verification backlog

- **Attribution visibility.** The UI-02 failure remains recorded. UI-03 verified the fix by repeating the shell assertion and checking both providers with settings open at all four viewports.
- **Throttled terrain and transfer.** The final interleaved phone repeat ran three fresh Chromium contexts per build at 80 ms latency, 10 Mbps down, 2 Mbps up, and 4× CPU slowdown. Median terrain readiness was 7.535 s before and 6.961 s after, 39 ms under the 7 s target. Camera readiness changed from 6.105 s to 5.562 s. At 390 px unthrottled, terrain was 1.176 s before and 1.183 s after, and journey p95 was 16.9 ms before and 16.8 ms after. Earlier misses remain in the backlog. The larger public overview increased tile transfer by 122% at 390 px and 201% at 1440 px. The public startup JavaScript increase stayed below 1%. Playback p95 was about 17 ms across the measured widths. [Interleaved raw runs](../../.tools/ui-03-evidence/performance.log) · [Final phone repeat](../../.tools/ui-03-evidence/performance-phone.log)


## Manual PR checkpoint

Suggested title **UI-03 · Make the public atlas map-first**.

- `src/map/public-map-workspace.tsx`, `src/map/map-workspace.tsx`, `src/map/map-workspace.css`, and `src/map/studio-map.ts`
- `src/map/journey-controls.tsx`, `src/map/journey-story.tsx`, `src/map/location-browser.tsx`, and `src/map/region-browser.tsx`
- `scripts/verify-shells.mjs`, `scripts/verify-phase-13.mjs`, and `scripts/measure-phase-13.mjs`
- `PROJECT_PROGRESS.md`, `docs/phase-guide.md`, `docs/ui-redesign/DESIGN_SYSTEM.md`, `docs/ui-redesign/PROGRESS.md`, `docs/ui-redesign/UI-02-REVIEW.md`, `docs/ui-redesign/UI-03-REVIEW.md`, and `docs/ui-redesign/phases/phase-03.md`
- Attach selected before-and-after screenshots and performance results from the ignored local evidence folder. The gallery contains opening, settings, record details, paused playback, and failure and recovery comparisons.

The owner performs staging, commits, PR creation, and acceptance. UI-04 requires separate approval. Original Phase 14 remains paused.
