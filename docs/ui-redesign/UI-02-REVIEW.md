# UI-02 implementation and verification

**Status** · Accepted by the owner on 2026-12-02. The [approved board](references/approved-visual-direction.png) and [phase scope](phases/phase-02.md) govern this handoff.

## UI changes

- **UI-02-T01** adds semantic application roles for color, type, spacing, shape, elevation and interaction. The map renderer and historical appearance contracts keep their original roles.
- **UI-02-T02** gives both routes the same forest masthead, compass mark, gold current-page indicator and Arabic navigation, with a skip link and document navigation that honors the dirty-editor warning.
- **UI-02-T03** introduces shared action, field, panel, native disclosure, status and focus recipes. The public atlas uses them on basemap, layers, time fields, playback actions and map feedback. Admin uses them on commands, search and editable fields, desktop panes, compact dialogs and sticky actions. A focused panel control scrolls clear of an overlapping action bar.

The rendered review compared the shared masthead and mark, Arabic type hierarchy, button priority and selection, ivory panel surfaces and header separators, and native field and disclosure treatments against the approved board. The shell retains its existing labels and destinations. The visual review corrected a desktop toolbar wrap and a focus obstruction in the compact editor. The board’s map-first composition and new Admin workflows belong to their separately approved phases. [Reusable CSS patterns](DESIGN_SYSTEM.md#reusing-the-ui-02-patterns)

## Screenshot pairs

Use the [local screenshot gallery](../../.tools/ui-02-evidence/index.html) to open captures at full size. The public screens use production builds and the bundled published atlas. The Admin screens use the same fictional Valley fixture in both disposable loopback editors. Browser captures match viewport, dataset, motion preference and interaction state.

| Viewport | Public opening | Admin Records | Admin location editor |
| --- | --- | --- | --- |
| 1440 × 900 | [Before](../../.tools/ui-02-evidence/before/baseline/public-opening-1440.png) · [After](../../.tools/ui-02-evidence/after/baseline/public-opening-1440.png) | [Before](../../.tools/ui-02-evidence/before/baseline/admin-records-1440.png) · [After](../../.tools/ui-02-evidence/after/baseline/admin-records-1440.png) | [Before](../../.tools/ui-02-evidence/before/baseline/admin-record-editor-1440.png) · [After](../../.tools/ui-02-evidence/after/baseline/admin-record-editor-1440.png) |
| 768 × 1024 | [Before](../../.tools/ui-02-evidence/before/baseline/public-opening-768.png) · [After](../../.tools/ui-02-evidence/after/baseline/public-opening-768.png) | [Before](../../.tools/ui-02-evidence/before/baseline/admin-records-768.png) · [After](../../.tools/ui-02-evidence/after/baseline/admin-records-768.png) | [Before](../../.tools/ui-02-evidence/before/baseline/admin-record-editor-768.png) · [After](../../.tools/ui-02-evidence/after/baseline/admin-record-editor-768.png) |
| 390 × 844 | [Before](../../.tools/ui-02-evidence/before/baseline/public-opening-390.png) · [After](../../.tools/ui-02-evidence/after/baseline/public-opening-390.png) | [Before](../../.tools/ui-02-evidence/before/baseline/admin-records-390.png) · [After](../../.tools/ui-02-evidence/after/baseline/admin-records-390.png) | [Before](../../.tools/ui-02-evidence/before/baseline/admin-record-editor-390.png) · [After](../../.tools/ui-02-evidence/after/baseline/admin-record-editor-390.png) |
| 320 × 640 | [Before](../../.tools/ui-02-evidence/before/baseline/public-opening-320.png) · [After](../../.tools/ui-02-evidence/after/baseline/public-opening-320.png) | [Before](../../.tools/ui-02-evidence/before/baseline/admin-records-320.png) · [After](../../.tools/ui-02-evidence/after/baseline/admin-records-320.png) | [Before](../../.tools/ui-02-evidence/before/baseline/admin-record-editor-320.png) · [After](../../.tools/ui-02-evidence/after/baseline/admin-record-editor-320.png) |

The gallery also includes the public timeline, Admin opening and Admin comparison at all four widths. The full capture folders include both motion preferences, historical terrain, sources and validation. [Before](../../.tools/ui-02-evidence/before/baseline/) · [After](../../.tools/ui-02-evidence/after/baseline/) · [Targeted states](../../.tools/ui-02-evidence/after/targeted/)

## Verification

Windows loopback, pinned Node 26.13.1 and npm 11.20.0, and Chromium 157.0.8103.80 with SwiftShader. Used the repository’s Playwright harness because the Browser plugin was unavailable. Used a locally served tile fixture for the reference-mode checks. All editor writes used isolated test copies. The production builds returned HTTP 403 for draft access.

| Check | Result |
| --- | --- |
| Pinned project commands | Pass. `npm test` (68 tests), `npm run validate:data` (schema v1, 21 collections), `npm run lint`, `npm run typecheck`, and `npm run build`. |
| Direct production routes and shell | Pass. Arabic RTL, document titles, navigation roles and current-page state, 44 px link targets, keyboard focus order and skip link at four widths. Desktop commands stay on one row. The loopback editor cancelled a dirty exit and preserved the unsaved field. |
| Responsive Admin | Pass. Compact modal at 959 px, desktop aside at 960 px, short 390 × 440 viewport, Escape in the modal and focus return after close. Both routes reflow at 200% text enlargement. At 320 px, the signed-coordinate field and validation text remain visible above the sticky footer, and the corrected value clears the error. |
| Interaction and recovery | Pass. Hover, keyboard focus, pressed, expanded, disabled, pending and invalid states exercised. The public year control rejects zero and accepts Arabic-Indic ١. Raster zoom, keyboard pan and camera continuity worked through a touch-enabled basemap switch. The WebGL fallback recovered by keyboard. |
| Workflow captures | Pass. The matched UI-01 capture harness produced 43 screenshots per build and 15 workflow checks, including public discovery, both journey motion preferences, isolated draft save, published-data separation, source evidence and blocked publication. |
| Historical integrity | Pass. SHA-256 matched for 220 protected files, including all 22 bundled data files, 59 live workspace files, 82 map assets, 15 MapLibre-related TypeScript files, repository and domain code, the schema and dependency manifests. All 22 inspected CSS rules for map symbols, labels, swatches and legends matched. |
| Existing shell verifier | Baseline failure reproduced before and after. `scripts/verify-shells.mjs` stops at line 109 because the OpenStreetMap credit falls below the 900 px desktop viewport immediately after switching modes. The dedicated smoke confirms that both source links are reachable by scrolling and retain their labels and destinations. On initial load the Natural Earth credit is also below the fold. UI-03 owns the attribution layout target. |
| Assistive technology and devices | Isolated reruns passed after concurrent jobs ran out of memory or timed out. Chromium accessibility snapshots confirmed shell navigation and compact dialog names and roles, and keyboard focus return passed. A manual screen-reader session, physical devices, and other browser engines were unavailable. |

### Masthead height

CSS pixels at default text size.

| Viewport | Before public | Before Admin | After both |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 60 | 60 | 54 |
| 768 × 1024 | 60 | 60 | 54 |
| 390 × 844 | 101.6 | 53.6 | 54 |
| 320 × 640 | 101.6 | 53.6 | 78.3 |

The 320 px masthead wraps the existing wordmark and navigation while retaining the full navigation hit areas. The 64 px desktop and 60 px phone targets pass at their specified widths.

### Contrast

Ratios use the rendered semantic colors. Text ratios meet the 4.5:1 target. Control boundaries and focus indicators use the 3:1 target.

| Foreground and surface | Ratio |
| --- | ---: |
| Ink on canvas / raised surface | 13.13 / 13.97 |
| Ivory navigation on forest / current page | 11.70 / 8.62 |
| Ivory primary on teal / hover teal | 5.08 / 7.09 |
| Selected text / teal boundary on selected tint | 6.59 / 4.72 |
| Field boundary on raised surface / inset | 3.99 / 3.53 |
| Muted text on canvas | 5.79 |
| Gold focus on canvas / raised surface | 4.92 / 5.24 |
| Gold mark and focus on forest | 4.99 |
| Error on error surface | 7.02 |
| Disabled text on subdued surface | 5.05 |

The focus ring over map controls combines a light keyline and a darker outline. The decorative rule and the gold accent are reserved for decoration on light surfaces.

[Targeted browser results](../../.tools/ui-02-evidence/after/targeted.json) · [Capture results](../../.tools/ui-02-evidence/after/baseline.json) · [Protected files](../../.tools/ui-02-evidence/integrity.json)

### Map performance

Ran the original Phase 13 measurement logic at 390 × 844 with three fresh Chromium contexts per profile. Throttling used 80 ms latency, 10 Mbps down, 2 Mbps up, and 4× CPU slowdown. Medians are rounded to milliseconds. Playback is the median per-run p95.

| Profile | Camera before → after | Terrain before → after | Startup JavaScript before → after | Playback p95 before → after |
| --- | ---: | ---: | ---: | ---: |
| Public, unthrottled | 662 → 650 ms | 1,234 → 1,231 ms | 667,343 → 667,413 B | 16.8 → 16.9 ms |
| Admin, unthrottled | 867 → 715 ms | 1,392 → 1,270 ms | 705,349 → 705,606 B | — |
| Public, throttled, first grouped run | 7,451 → 9,124 ms | 8,902 → 12,355 ms | 667,343 → 667,413 B | — |
| Public, throttled, interleaved repeat | 8,202 → 7,560 ms | 9,685 → 10,093 ms | 667,343 → 667,413 B | — |

The first grouped run exceeded the 10% review threshold on the throttled terrain measurement. The interleaved repeat brought the paired change to **+4.2%**. Both interleaved medians exceeded the existing 7 s target. The UI-01 throttled baseline was **7.175 s**. Both builds requested four identical terrain tiles (209,074 B) in every measured profile. The final Records grid adjustment added 27 gzip bytes to the benchmarked Admin stylesheet. Public stylesheet sizes matched the benchmarked build. Desktop canvas interiors matched pixel for pixel in the paired default and journey views. At phone widths the paired canvas crops have slight framing offsets. [Raw before runs](../../.tools/ui-02-evidence/performance-before.jsonl) · [Raw after runs](../../.tools/ui-02-evidence/performance-after.jsonl) · [Interleaved repeat](../../.tools/ui-02-evidence/performance-throttled-interleaved.jsonl) · [Canvas comparison](../../.tools/ui-02-evidence/pixels.jsonl)

## Manual PR checkpoint

Suggested title **UI-02 · Establish the shared Arabic design system and shell**.

Stage these implementation and documentation files from the repository root.

- `src/app/globals.css` and `src/app/studio-shell.tsx`
- `src/admin/admin-workspace.css` and `src/admin/workspace-layout.tsx`
- `src/map/map-workspace.css`, `src/map/map-workspace.tsx`, `src/map/public-map-workspace.tsx` and `src/map/journey-controls.tsx`
- `PROJECT_PROGRESS.md`, `docs/phase-guide.md` and `docs/ui-redesign/DESIGN_SYSTEM.md`
- `docs/ui-redesign/PROGRESS.md`, `docs/ui-redesign/phases/phase-02.md` and `docs/ui-redesign/UI-02-REVIEW.md`

The screenshot pairs and raw logs are local under `.tools/ui-02-evidence/` for the owner to attach separately. PR creation and phase acceptance belong to the owner. The owner authorized the [UI-03 implementation](phases/phase-03.md) on 2026-12-02. Original Phase 14 remains paused.
