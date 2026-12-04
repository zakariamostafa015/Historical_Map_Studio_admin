# UI-07 · Historical periods, journey stages, and motion

The owner accepted UI-06 and approved UI-07 on 2026-12-04. The atlas now groups era, calendar, year, reset, mode, and results in Period. The playback dock keeps year progress and direct stage navigation beside the map. The public atlas and Admin preview share the journey story, with current and next stops, linked events, shared-leg evidence, and undrawn stages.

A deliberate traveler change frames the visible route once. Standard motion uses a brief animated fit. Reduced motion uses an instant fit and static traces with the same stage steps. When a trace is unavailable, the camera holds its view until the visitor chooses to fit locatable stops. Manual navigation interrupts the fit, and continuous follow remains opt-in. The underlying date, timeline, and playback rules use the existing records and services. [Phase brief](phases/phase-07.md) · [Interaction guide](../phase-guide.md#phase-11--play-and-preview-journeys)

## Verification

Windows loopback used Node 26.13.1, npm 11.20.0, and Chromium 157.0.8103.80 with SwiftShader. Public checks used the packaged production atlas. The stops-only test supplied an isolated snapshot to one browser context. Admin checks used disposable local workspaces.

| Check | Result and evidence |
| --- | --- |
| Application gates | `npm test` passed all 68 tests. Data validation confirmed schema v1 and 21 collections. Lint, type checking, and the production build passed. [Logs](../../.tools/ui-07-evidence/) |
| Historical periods | `node scripts/verify-timeline.mjs <production> --seed` passed at all four widths. Covered year-zero rejection, Arabic-Indic entry, calendar round trip and approximate projection, cumulative and snapshot inclusion, empty-year behavior, undated records, and reset. A fictional atlas verified combining an era with year 6, Gregorian projection, and a reset that retained mode and calendar. [Timeline log](../../.tools/ui-07-evidence/timeline-final.log) · [Era smoke log](../../.tools/ui-07-evidence/drawing-smoke.log) |
| Journeys | `node scripts/verify-journeys.mjs <production> --seed` passed at all four widths with both motion preferences. Covered the paired Hijrah traces, one shared event, independent visibility, stop evidence, one-shot framing, manual zoom, live motion changes, and the explicit known-location fit. [Journey log](../../.tools/ui-07-evidence/journeys-retry.log) |
| Responsive layout | 18 matched screenshots across 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640. Verified 959/960 px, 200% text, keyboard and touch, then checked map-space targets and attribution. The 320 px viewport exposes 407 px of interactive terrain on arrival, 379 px during paused playback, and 163 px with Story open. [Gallery](../../.tools/ui-07-evidence/index.html) · [Layout measurements](../../.tools/ui-07-evidence/after/layout.json) |
| Both routes, recovery, and offline | `node scripts/verify-shells.mjs <production> <evidence>` passed at the four widths, including keyboard WebGL retry. `STUDIO_PHASE_13_CHECKS=ui,recovery,scale,offline,upgrade` with `node scripts/verify-phase-13.mjs <production>` passed responsive, layer, snapshot and terrain retry, location chooser, offline reopen, and interrupted cache update checks. [Shell log](../../.tools/ui-07-evidence/shells-final.log) · [Phase 13 log](../../.tools/ui-07-evidence/phase13-final.log) |
| Admin preview and editorial | `node scripts/verify-journeys.mjs <disposable-editor> --admin-only` passed Working, Saved Draft, and Published playback and the temporary override reset. The production journey verifier confirmed the temporary override is absent and the draft endpoint returns 403. The Phase 13 editorial verifier passed draft save, rejection, resubmission, approval, publication, and rollback on a separate disposable run. [Preview log](../../.tools/ui-07-evidence/admin-journeys.log) · [Editorial log](../../.tools/ui-07-evidence/editorial.log) |
| Drawing | Compact fit and GeoJSON export passed with the fictional Valley dataset. The desktop smoke test moved a shared-route handle, applied the capture, and undid the change. Published fixture data matched before and after. The full legacy route harness timed out later on a superseded editorial heading. The separate editorial verifier covered publication and rollback. [Drawing log](../../.tools/ui-07-evidence/drawing-smoke.log) · [Fictional route capture](../../.tools/ui-07-evidence/admin-drawing.png) · [Legacy route log](../../.tools/ui-07-evidence/drawing-retry.log) |
| Accessibility | Windows Narrator exposed the journey region, controls, and disclosure state. Chromium's accessibility tree exposed the Arabic traveler, the documented stop, both citation links, and their locator. Physical devices, other browser engines, and Arabic voice quality remain unverified. [Narrator notes](../../.tools/ui-07-evidence/narrator.md) · [Story accessibility tree](../../.tools/ui-07-evidence/story-accessibility.yml) |
| Data integrity | 167 protected file digests matched, including the packaged historical records, live workspace, schema, and dependency manifests. The build regenerated the ignored public offline worker. [Before](../../.tools/ui-07-evidence/protected-before.json) · [After](../../.tools/ui-07-evidence/protected-after.json) |

## Performance

Ran the existing Phase 13 harness against the two production builds with three fresh contexts per profile and alternating run order. The throttled phone profile used 80 ms latency, 10 Mbps down, 2 Mbps up, and 4× CPU slowdown. [Full paired runs](../../.tools/ui-07-evidence/performance-paired.jsonl)

| Metric | UI-06 baseline | UI-07 |
| --- | --- | --- |
| Public 390 px throttled terrain, full matrix | 7.979 s | 7.800 s |
| Public 390 px throttled terrain, isolated repeat | 7.427 s | 7.450 s |
| Public 390 px unthrottled terrain | 1.400 s | 1.434 s |
| Public 390 px journey and follow p95 | 16.8 ms each | 16.8 ms each |
| Public startup JavaScript | 670,387 B | 671,789 B |
| Public 390 px retained heap | 11.9 MiB | 12.1 MiB |

Both builds exceeded the 7-second throttled target in the full and repeat runs. Tile transfer matched across all profiles. Compact Admin initially crossed the 10% review threshold for terrain and camera readiness. That result did not reproduce in the isolated repeat. Terrain changed from 1.555 s to 1.488 s and camera readiness from 1.156 s to 1.052 s. Public playback p95 stayed between 16.8 ms and 17.0 ms across the paired public profiles. [Throttled repeat](../../.tools/ui-07-evidence/performance-phone-repeat.jsonl) · [Admin repeat](../../.tools/ui-07-evidence/performance-admin-repeat.jsonl)

## Local handoff

Suggested PR title **Improve period navigation and journey playback in the atlas and Admin preview**.

- Historical navigation under `src/map/` includes `public-map-workspace.tsx`, `timeline-controls.tsx`, and `region-browser.tsx`.
- Shared journeys under `src/map/` include `journey-controls.tsx`, `journey-story.tsx`, `journey-playback.ts`, `journey-map-focus.ts`, `map-workspace.tsx`, `studio-map.ts`, `map-workspace.css`, and `route-layers.ts`.
- Include `scripts/verify-journeys.mjs` and `scripts/verify-timeline.mjs`.
- Include the UI-07 phase brief, progress tracker, design system, interaction guide, and this report. The expanded editorial comparison workspace is tracked in [Progress](PROGRESS.md#editorial-review-backlog).
- The owner manages the PR and acceptance. Browser evidence stays in the ignored local evidence folder.
