# UI-07 · Historical periods, journey stages, and motion

The owner accepted UI-06 and approved UI-07 on 2026-12-04. Build on the public layout in UI-03 and the shared interaction patterns in UI-02. Keep historical time, geographic camera movement, and playback progression distinct.

| Task | Work and dependency | Risk | Acceptance and verification |
| --- | --- | --- | --- |
| UI-07-T01 | Present era, calendar, source date context, selected year, mode, results, and reset as a coherent navigation flow. Use UI-03's public layout. | A display change can imply exact converted dates or alter cumulative and snapshot results. | Apply an Arabic-Indic year, reject year zero, navigate before/after including bounds and empty years, and reset to undated overview. Verify Hijri and Gregorian views preserve the anchor and show approximation where needed. Existing source dates and result sets remain intact. |
| UI-07-T02 | Clarify journey navigation, active character, playhead, and stops or gaps. Depends on T01. | Shared legs can appear as one historical claim, or an undrawn segment can look like a known trace. | In the bundled Hijrah sample, the two travelers retain distinct traces and citations. The shared event remains singular. After pause, seek, or character change, the story reflects the current stop and preserves its evidence. Verify restart, disclosure, and source links in both motion modes. |
| UI-07-T03 | Apply shared story transitions and one-shot traveler framing in the public atlas and existing Working, Saved Draft, and Published journey previews. Coordinate framing with the existing camera and follow. Depends on T02. | Moving the camera or panel can obscure focus, compete with gestures, or restart playback. | Verify manual pan suspends follow, explicit resume works, and panel or layer changes preserve expected view state. An explicit traveler change fits the visible trace once. An undrawn route leaves the view in place and offers a manual fit to linked locations when they can be mapped. Reduced motion uses instant fits, static traces, and the same stage controls and evidence. |
| UI-07-T04 | Re-measure interaction, playback, and loading. Check performance budgets approved in UI-01. Depends on T01–T03. | Frequent transitions and camera updates can increase frame time, memory, or startup bytes. | Compare like-for-like measurements and confirm the approved budgets. Confirm that animations do not shift focus, hide attribution, or imply historical travel speed. Document any differences and remove regressions before handoff. |

## Approved interaction details

- The atlas Period panel groups era, calendar, year, and undated reset above the display mode, filters, and results. The undated reset clears era and year. The calendar, mode, and other filters keep their current values.
- Both journey presentations use the existing clock, stage positions, route visibility, shared traces, and citations. Story evidence pauses playback. Date and story text may fade briefly while the map and controls stay mounted.
- Traveler framing lasts up to 320 ms in standard motion. It leaves the playhead and bearing in place and hands control to manual pan or zoom. Playback updates preserve the camera unless the visitor has opted into follow. Existing preview and editing surfaces retain their navigation and state.

## Verification and handoff

- Use the [timeline verifier](../../../scripts/verify-timeline.mjs) and [journey verifier](../../../scripts/verify-journeys.mjs) against production with `--seed`. Verify Admin preview with a disposable copy. Use the [Phase 13 measurement harness](../../../scripts/measure-phase-13.mjs) in the UI-01 profile. Cover independent travelers, shared event, known-stop gaps, empty years, layer toggles, camera follow and reduced-motion steps. [Historical phase guide](../../phase-guide.md#phase-10--explore-the-timeline)
- Save comparable screenshots of timeline, active story, and reduced-motion steps. Record keyboard and touch outcomes, parity between motion modes, console health, and performance in [Progress](../PROGRESS.md).

[UI-07 verification report and local handoff](../UI-07-REVIEW.md)
