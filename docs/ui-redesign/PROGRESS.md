# UI redesign progress

## Current state

| Item | Status |
| --- | --- |
| Docs-only setup | Approved by the owner on 2026-12-01. Verified and ready for manual PR handoff. |
| Current phase | [UI-02 · Shared design system and shell](phases/phase-02.md). In progress. The owner approved implementation on 2026-12-01. |
| Next phase | [UI-03 · Public map layout and discovery](phases/phase-03.md). Awaiting separate owner approval. |
| Original roadmap | Phase 13 accepted by the owner. Phase 14 paused until explicit authorization. |

## Setup log

| Date | Task | Outcome |
| --- | --- | --- |
| 2026-12-01 | Repository and UX audit | Inspected the app routes, shared shell, Admin editor and editorial panels, public map and journey surfaces, styles, service boundaries, guides, tests, and browser harnesses. Recorded source and browser findings in [Research](RESEARCH.md). |
| 2026-12-01 | Setup plan approved | Owner confirmed historical time and journey navigation, existing editorial stages, and development phases tracked in docs. Owner approved the setup and reserved UI-01 for a separate approval. |
| 2026-12-01 | Skills, docs, and repository instructions | Added [five project skills](../../.agents/skills/), [eight phase briefs](PHASES.md), the [master plan](MASTER_PLAN.md), [design system](DESIGN_SYSTEM.md), this tracker, and [shared repository instructions](../../AGENTS.md). Added the redesign entry point to the local `AGENT.md`. |
| 2026-12-01 | Baseline checks from planning | The pinned `npm test` run passed all 68 tests. The compiled data validator passed schema v1 and 21 collections. The read-only walk covered the two routes at desktop and compact widths. See [audit conditions and limits](RESEARCH.md#findings-from-historical-map-studio). |
| 2026-12-01 | Setup verification | All five skills passed the bundled Agent Skills validator. Verified the discovery paths, internal links and anchors, external sources, and 29 unique task IDs. Re-ran `npm test` and `npm run validate:data` successfully. SHA-256 digests matched for 254 protected files covering source, scripts, tests, historical data, the live workspace, the schema, dependency manifests, and `.gitignore`. |

## Ongoing tracking

Use `Awaiting approval`, `In progress`, `Blocked`, `Ready for manual PR`, or `Accepted` for the current phase. Use a task's own ID such as `UI-01-T01` when recording evidence. Add a row to the active phase log immediately after each completed or blocked task. Update the current phase pointer and approval date only when the owner approves or accepts that phase.

| Date | Task ID | Outcome | Checks and evidence | Remaining risk or next task |
| --- | --- | --- | --- | --- |
| 2026-12-01 | UI-01 entry | Plan approved. The owner selected context-aware desktop Admin panes and a mobile Map / Records / Review switch with state preserved. | Initial SHA-256 manifest covers 336 source, data, workspace, public, test, script, schema, ignore and dependency files. | Capture the four-width baseline in production and disposable editor contexts. |
| 2026-12-01 | UI-01-T01 | Captured 43 baseline screenshots in Chromium 157 using packaged production data and a disposable Valley workspace. | Opening, tools, playback, Admin Records, record editing, comparison, and evidence screens at four widths. Capture measurements in `.tools/ui-01-evidence/baseline.json`. | Public opening canvas is below the first viewport at 390 and 320 px. The local development planning screenshots use a different atlas and remain separate. |
| 2026-12-01 | UI-01-T02 | Verified 15 workflow and viewport checks. | Arabic alias and unlocated search, year-zero recovery, playback in both motion modes, stable-ID Admin search, coordinate validation, draft save, publication separation and blocker, source checklist, and focus return. | Use the observed gaps in the mockups. Input coverage uses keyboard and touch emulation. |
| 2026-12-01 | UI-01-T03 | Measured the fresh production build with the Phase 13 harness. | Six profiles with three fresh Chromium contexts each. Public mobile terrain median was 1,200 ms, or 7,175 ms under the matching throttled profile. Raw measurements in `.tools/ui-01-evidence/performance.jsonl`. | Carry the existing 175 ms miss against the 7-second target into downstream comparisons. |
| 2026-12-01 | UI-01-T04 | Prepared ten desktop and phone mockups and five annotated comparisons for review. | [UI-01 review package](UI-01-REVIEW.md), local board at `.tools/ui-01-evidence/review.html`, and static frame checks at four widths. | Await owner visual approval. Verify interaction, accessibility, and map performance in later authorized application phases. |
| 2026-12-01 | UI-01 handoff | Production build, 68 tests, and data validation passed. | Protected source, data, live workspace, public assets, and other files match the 336-file starting digest. The original shell check stopped on desktop attribution visibility. The baseline includes independent workflow and screenshot evidence. | Keep original Phase 14 paused and wait for separate UI-02 authorization. |
| 2026-12-01 | Visual direction | Owner selected the attached board as the primary reference and approved its overall visual direction. | [Reference image](references/approved-visual-direction.png) retained in the repository docs. [Design system](DESIGN_SYSTEM.md) records the palette, Arabic-first type, layout priorities, and contrast starting values. | Use the attachment for visual direction and the UI-01 baseline for workflow and measurement. Board sample content establishes no new historical or product facts. |
| 2026-12-01 | UI-02 plan | Prepared three implementation tasks and the verification and handoff criteria for the shared foundations. | [UI-02 implementation plan](phases/phase-02.md). | Await implementation approval. Subsequent UI phases remain separately gated. |
| 2026-12-01 | UI-02 entry | Owner approved the shared shell, reusable controls, and UI styling independent of the historical map. | Approved board and design-system brief; starting SHA-256 measurements recorded. | Finish T01 through T03 and stop at the manual PR handoff. |
| 2026-12-01 | UI-02-T01 | Added dedicated application roles for color, type, spacing, shape, elevation and feedback in global CSS. | Existing legacy theme roles still resolve independently. Protected-data and renderer hashes recorded for the final comparison. | Measure actual contrast when applying the recipes. |
| 2026-12-01 | UI-02-T02 | Applied one compact forest masthead to both routes with the existing compass mark, gold current-page indicator, and responsive navigation. | The skip link, Arabic names and document navigation anchors retain their behavior. | Verify browser sizing and focus at all widths, plus dirty exit in the disposable editor. |
| 2026-12-01 | UI-02-T03 | Applied shared recipes to action hierarchy, native inputs and disclosures, layer controls, Admin panes and sheets, and loading, error and disabled feedback. | Route CSS retains placement and map symbol styling. Existing events and native controls remain in place. | Run the pinned gates and paired browser verification. |
| 2026-12-01 | UI-02 handoff | Shared foundations verified at the manual PR checkpoint. | Pinned build, lint, typecheck, validation and 68 tests pass. The 19 focused Chromium checks and 15 workflow checks passed, with 43 before-and-after pairs and 220 matching protected hashes. [UI-02 report and staging list](UI-02-REVIEW.md). | Existing desktop attribution assertion and 7 s throttled terrain target remain open. UI-03 awaits separate approval. Original Phase 14 is paused. |

At handoff, link the phase file, local test and screenshot evidence, and any blocked or unverified environments. Record the owner's PR link and acceptance date when supplied. The owner performs all Git and GitHub actions. The new shared `AGENTS.md` needs explicit force-staging and the updated `AGENT.md` remains local unless the owner chooses to share it. [Manual staging details](MASTER_PLAN.md#manual-staging-for-the-setup)
