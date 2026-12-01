# UI-01 baseline and visual direction

**Status** · Review package ready. The owner selected the [attached design board](references/approved-visual-direction.png) as the primary visual reference. This report retains the UI-01 baseline and workflow proposals. Original Phase 14 remains paused. [Approved direction](DESIGN_SYSTEM.md#approved-visual-direction)

## Review artifacts

Open `.tools/ui-01-evidence/review.html` from the local repository to compare ten Arabic-first desktop and mobile mockups. Each screen pairs with its baseline and annotated design rationale. The board covers public arrival, journey playback, Admin record discovery, spatial editing, and editorial comparison. The standalone PNGs and annotated plates are in `proposals/` next to the board. `baseline-index.html` links to the 43 viewport screenshots, including four responsive widths, both motion preferences on desktop and phone, and additional views of validation and sources.

The mockups use the existing atlas and a fictional Valley workspace. The map imagery was captured through the running app and framed for each proposal. These are composition references. Live map projection, density, controls, and resizing need verification when implemented. The proposed images use existing boundaries, dates, routes, and evidence.

## Current experience

| Production public opening | Canvas top | Canvas visible before scrolling |
| --- | ---: | ---: |
| Desktop 1440 × 900 | 629 px | 271 px |
| Tablet 768 × 1024 | 666 px | 358 px |
| Phone 390 × 844 | 859 px | 0 px |
| Narrow phone 320 × 640 | 958 px | 0 px |

- **Map and discovery.** The opening spends vertical space on tools and status before the primary surface. Layers are initially expanded. On a phone, the user scrolls past the tools to see terrain. The existing location chooser returned the fictional unlocated site without a map-focus action, and character search resolved the Arabic alias to its record. Bring discovery toward the top while preserving these alternate paths and clear uncertainty labels.
- **Time and journey.** The existing year input rejected zero and accepted Arabic-Indic `١`. At 390 × 844, a paused 1 AH journey in reduced motion put the canvas at 979 px, below the first viewport. The text steps were operable. Standard-motion playback retained its playhead when the story was collapsed and reopened. Bring the controls, map, and story entry into one context and keep both motion paths.
- **Admin navigation and geometry.** At narrow widths the Records sheet occupies the interaction surface and puts twelve section choices before search. Escape correctly returns focus to Records. A stable-ID search reached the fictional archive. Latitude validation surfaced the error and accepted the correction, then a saved draft retained the new name and coordinate while the published fixture retained its old values. Carry this feedback into the desktop split workspace and mobile view switch.
- **Review.** A populated geometry comparison has labeled snapshots, but fields and raw records are nested disclosures. Across all four widths, the captured source checklist and blocked Publish control confirmed that evidence and the revision gate are already available. Lead with the field, values, revision and next eligible action while preserving exact data. Keep an explicit path back to the map for geographic checks.
- **Attribution.** The existing shell verifier failed the viewport visibility assertion for the Natural Earth credit at 1440 × 900. The fresh screenshot and workflow harness continued separately and recorded the usable canvas area. Treat viewport attribution as a redesign acceptance check. The original verifier stopped at this assertion, so its remaining cases did not run.

The new baseline uses the bundled production atlas. The earlier development walkthrough used an editor with a different published dataset and additional controls. Its pixel results are separate. Browse the evidence by viewport and state rather than comparing unrelated runs.

## UI-01 workflow proposals

| Area | Design decision | Where to look |
| --- | --- | --- |
| Public arrival | Use one compact discovery row for search, active period, and layer access. Keep map controls and attribution on the map, with advanced settings available on demand. Route search, lists, and related records through the existing browsers and keep explicit text for places without geometry. | **Public atlas** on the board |
| Playback | Keep play or pause, progress, and the story entry beside the canvas. On compact screens, avoid putting the transport above long tool groups. Keep current traveler, year, stop, and evidence in the same context. Expose equivalent previous and next steps under reduced motion. Keep existing speed, replay, end, traveler selection, and eligible follow controls in Journey options. | **Journey playback** |
| Admin desktop | Default to a map beside Records or the editor, with resizable and collapsible panels. Spatial edits expand the map and keep geometry feedback and save state visible. A focus layout gives forms and reviews the space they need, with an explicit map return. Keyboard and pointer shortcuts accompany resize and collapse. | **Admin record discovery** and **Admin spatial edit** |
| Admin compact | Use **الخريطة / السجلات / المراجعة** as a persistent switch. Records opens with search and current scope in view. Preserve map center, zoom, bearing, selected record, filters, focus context, and unsaved edits across the three views. Treat switching views as distinct from leaving a dirty editing session. | Phone **Records**, **Spatial edit**, and **Editorial comparison** |
| Editorial decision | Present the exact published and saved revisions, then a brief field-by-field summary, source locator, and existing next action. Pair values on desktop. Stack them with an explicit snapshot label at narrow widths. Keep raw values and publication blockers accessible. | **Editorial comparison** |

Pattern references remain grounded in the project and the [research record](RESEARCH.md). Historic England shows map browsing alongside search, features, and a legend. GOV.UK’s check-answers example keeps the decision and what changes close together. The WAI splitter guidance informs keyboard and pointer sizing, with explicit resize controls as an alternative. [Historic England](https://historicengland.org.uk/research/results/aerial-archaeology-mapping-explorer/) · [GOV.UK check answers](https://design-system.service.gov.uk/patterns/check-answers/) · [WAI window splitter](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/)

## Acceptance targets for the redesign

- **First viewport.** At all four widths, place the public default map top within 40% of the viewport and expose at least 50% of the viewport height as genuinely usable, unobscured map. Reach discovery, active period, zoom and attribution without scrolling. In static proposals the atlas opens at about 152 px and provides 630 px at 390 × 844, and 424 px at 320 × 640. Re-run with the live map when implemented.
- **Navigation and continuity.** Opening Records shows the search field and current scope before scrolling. Move from Records to Map to Review and back with a changed unsaved field. Compare camera coordinates, zoom, bearing, record ID, filters and draft values. Restore focus to the initiating field or control after panels close.
- **Review.** At 320 px, show both snapshots and the first changed field with both values before scrolling horizontally or opening raw data. Reach its source locator and exact details. Verify the existing rejection, approval, save-conflict, and publication blockers on the exact revision in a disposable editor before final rollout.
- **Playback and access.** Keep map and primary controls in the same first viewport during playback. Verify pause, current stage, next/previous or seek, source access and focus restoration by keyboard and touch with both motion preferences. Match controls on the opposite preference without forced camera travel. Target WCAG 2.2 AA, including visible focus, reflow, contrast and alternatives to dragging. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Integrity.** Preserve historical records, IDs, citations and locators, geometry, source date precision, unknown and illustrative states, workflow rules and existing API contracts. SHA-256 digests matched for 336 protected repository and live workspace files during UI-01.

## Performance and verification

Fresh production build, pinned Node 26.13.1 and npm 11.20.0, Chromium 157.0.8103.80 with SwiftShader. Used the existing Phase 13 harness with three fresh contexts per row. The throttled run used 80 ms latency, 10 Mbps down, 2 Mbps up and 4× CPU slowdown. Metrics are medians. Playback columns report the median per-run p95. [Phase 13 profile](../phase-13-verification.md#performance)

| Route and width | Camera ready | Terrain ready | Startup JavaScript | Playback p95 |
| --- | ---: | ---: | ---: | ---: |
| Public 1440 | 621 ms | 1,167 ms | 667,343 B | 17.0 ms |
| Public 390 | 643 ms | 1,200 ms | 667,343 B | 16.9 ms |
| Public 320 | 620 ms | 1,193 ms | 667,343 B | 16.9 ms |
| Public 390, throttled | 5,881 ms | 7,175 ms | 667,343 B | — |
| Admin 1440 | 770 ms | 1,243 ms | 705,349 B | — |
| Admin 390 | 656 ms | 1,227 ms | 705,349 B | — |

The throttled median missed the existing 7-second target by 175 ms. Keep the 7-second target and flag later paired regressions over 10% for review. The individual runs show higher playback p95 outliers at 1440 and 390 px, so keep distributions beside medians when reviewing motion changes. Raw rows and transfer and heap measurements are in `.tools/ui-01-evidence/performance.jsonl`.

- Production build passed. `npm test` passed all 68 tests and `npm run validate:data` passed schema v1 with 21 collections.
- The dedicated baseline harness recorded 15 workflow and viewport checks and captured 43 screenshots. It checked both motion preferences on desktop and phone. Production draft access returned HTTP 403. Fixture import, approval, publication and draft writes used the disposable loopback workspace.
- Static mockups were laid out at four widths and reviewed visually at desktop and phone size. Their measurements and file links were checked separately from the running app. This evidence covers Chromium, keyboard, and touch emulation. Physical device and screen-reader validation of the redesigned experience belong to later application phases.
- The temporary production and disposable editor servers were stopped. Automatic command review blocked recursive removal of the disposable copy, which remains in the Windows temporary directory. The review artifacts are independent of that copy.

## Manual handoff

Suggested PR title **Document UI-01 baseline and Arabic-first visual direction**. Include this review, the updated redesign docs and attached reference, the test and data integrity results, and representative screenshots linked separately. Local evidence under the existing ignored `.tools/` directory stays outside ordinary staging. All Git and PR actions remain with the owner. The visual direction decision is recorded in [Progress](PROGRESS.md). UI-02 requires separate approval.
