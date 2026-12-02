# UI-03 · Public map layout and discovery

The owner accepted UI-02 and approved UI-03 on 2026-12-02. Build one public atlas layout around a persistent MapLibre canvas. Put search, historical context, and map settings in one toolbar. Keep playback at the foot of the map. Use one right-side drawer at 960 px and above and one bounded, nonmodal bottom sheet at smaller widths. Keep zoom, attribution, and playback accessible when a panel opens. Keep Admin map behavior intact.

| Viewport | Maximum canvas top | Minimum unobscured opening height | Minimum unobscured playback height |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 160 px | 650 px | 600 px |
| 768 × 1024 | 160 px | 790 px | 720 px |
| 390 × 844 | 160 px | 600 px | 540 px |
| 320 × 640 | 160 px | 400 px | 350 px |

Measure at scroll position zero and default text size. Measure continuous interactive terrain across at least 70% of the map width. An open compact sheet leaves at least 25% of the viewport height available for map interaction. [UI-02 baseline](../UI-02-REVIEW.md)

| Task | Work and dependency | Risk | Acceptance and verification |
| --- | --- | --- | --- |
| UI-03-T01 | Fit the public shell, active historical context, and discovery entry point around the map. Apply the UI-01 reference and UI-02 patterns. | Moving toolbar or panel content can resize or remount the canvas, causing a camera reset or layout jump. | The map meets the approved first-viewport target at all four widths. Attribution, zoom controls, and focus stay visible when the canvas resizes. Compare the camera across panel open, close, and breakpoint changes. |
| UI-03-T02 | Reorganize basemap, layer, category, and label-language controls with clear names and current state. Depends on T01. | Layer visibility may be mistaken for timeline filtering. Shared controls may affect Admin drawing. | Individual switches retain their behavior. Toggling them preserves camera and playhead as before. Turning off a layer preserves fallback lists and picking/drawing handles keep working in Admin. Check terrain, reference mode, label and boundary contrast, and attribution. |
| UI-03-T03 | Make the existing location and history browsing routes discoverable. Preserve links between events, people, places, regions, and routes. Depends on T01. | Panning on list selection can lose context or imply a location for unlocated records. Clusters may prevent reaching later results. | Search Arabic and English names and aliases. Open an unlocated record and an overlapping region without implying geometry. Traverse related details and return to the originating control. Verify keyboard and touch paths through the paginated 5,000-point fixture and ensure off-filter details stay labeled. |
| UI-03-T04 | Make terrain, data loading, offline readiness, and retry states fit the new layout. Depends on T01–T03. | A shell layout change can hide recovery or reduce map space after a state transition. | Recover after documented snapshot, tile, and WebGL failures. Public offline reopening and fallback work after an eligible online visit. Recheck a first offline visit, cached and uncached terrain, and attribution in reference mode. Compare startup measures with UI-01. |

## Verification and handoff

- Use the [shell verifier](../../../scripts/verify-shells.mjs) and [Phase 13 production verifier](../../../scripts/verify-phase-13.mjs) with `STUDIO_PHASE_13_CHECKS=ui,recovery,scale,offline,upgrade`. Run the [measurement script](../../../scripts/measure-phase-13.mjs) on the UI-01 profile. Smoke-test Admin preview and the active map editing controls separately. [Production browser setup](../../phase-13-verification.md#environment-and-reproducibility)
- Capture the initial viewport, expanded tools, record details, and failure/recovery pair at representative widths. Record first-viewport measurements and behavior evidence against the [common gate](../MASTER_PLAN.md#verification-gate).

[UI-03 verification report and manual handoff](../UI-03-REVIEW.md)
