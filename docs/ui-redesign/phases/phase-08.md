# UI-08 · Cross-workflow verification

The owner provisionally accepted UI-07 and approved UI-08 implementation on 2026-12-04. Verify the redesigned standalone Studio and resolve confirmed regressions within the approved scope. Original Phase 14 stays paused.

| Task | Work and dependency | Risk | Acceptance and verification |
| --- | --- | --- | --- |
| UI-08-T01 | Compare the full editor and visitor journeys to UI-01 at all standard widths. Use the bundled atlas and disposable Valley and editorial fixtures. | Surface checks can pass while a transition between tasks breaks. | A visitor can navigate from search and time selection through a record and its evidence. An editor can find, edit, preview, save, review, publish, inspect the outcome publicly, and restore it in the disposable workspace. Verify real app entry points, outcome states, and focus return. |
| UI-08-T02 | Complete the cross-route accessibility and responsive pass using the T01 journeys. | Automated checks can miss Arabic reading order, sticky overlap, dialog traps, or gesture-only controls. | Verify normal and reduced motion, 320 px reflow and enlarged text, field errors, focus visibility, non-drag alternatives, status and snapshot labels, and a screen-reader smoke test with an available Windows reader. Record the exact device and assistive technology coverage and any unavailable checks. |
| UI-08-T03 | Verify production offline, recovery, and performance continuity. Depends on T01 and the approved UI-01 baselines. | New caching behavior or asset weight may regress returning visits or offline fallbacks. | Verify warm and first offline visits, partial terrain, interrupted release upgrade fallback, no cached draft or Admin routes, and the approved map/journey performance budget. Production remains read-only. |
| UI-08-T04 | Review the evidence, resolve confirmed regressions, refresh changed user workflows, and prepare the manual handoff. Depends on T01–T03. | A green build can conceal behavioral failures or accidentally imply original Phase 14 was approved. | Update appropriate existing user guide sections, confirm unchanged real data/workspace digests, and record final screenshots, commands, gaps and acceptance status. All critical redesign flows pass before the verified handoff. |

## UI-07 checks to carry forward

- Observe progressive drawing and independent traveler markers through the bundled Hijrah journeys. Verify shared-event evidence, year and traveler transitions, pause and seek, manual navigation during follow, explicit resume, and reduced-motion steps. Use the stops-only fixture to check undrawn stages.
- Reproduce the retired heading in the legacy route verifier, then assert the named shared leg and affected travelers in the working comparison. Preserve save confirmation and geometry assertions. Run the corrected editor-only and full suites before identifying the timeout as a verifier issue.
- Benchmark the throttled phone against the 7 s target in the unchanged Phase 13 profile. Trace startup through map initialization, raster fetch, decode, and render readiness. Keep the UI-03 viewport targets, terrain assets, attribution, and historical data. Record any remaining gap for owner disposition.
- Include Windows Narrator and physical Android Chrome with TalkBack and iPhone Safari with VoiceOver where available. Record unavailable environments as blocked and retain those checks for the final UX verification.

## Verification and handoff

- Run the full [application gate](../MASTER_PLAN.md#verification-gate), the [Phase 13 production and disposable-editor browser matrix](../../phase-13-verification.md#environment-and-reproducibility), and the [Valley acceptance scenario](../../../QA_HISTORICAL_SCENARIO.md#verify-the-scenario). Record screenshot comparisons, screen-reader coverage, both motion preferences, known geographic limits and research gaps, and any specific blocked checks.
- Give the owner the manual PR handoff and the final phase evidence. Preserve the existing authored history, seed, live workspace, and formats. Record acceptance when the owner confirms it in [Progress](../PROGRESS.md).

[UI-08 verification results and local handoff](../UI-08-REVIEW.md)
