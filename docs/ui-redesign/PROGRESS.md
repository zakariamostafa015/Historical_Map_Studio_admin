# UI redesign progress

## Current state

| Item | Status |
| --- | --- |
| Docs-only setup | Approved by the owner on 2026-12-01. Verified and ready for manual PR handoff. |
| Current implementation phase | None authorized. |
| Recommended next phase | [UI-01 · Baseline and visual direction](phases/phase-01.md). Awaiting explicit owner approval. |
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

At handoff, link the phase file, local test and screenshot evidence, and any blocked or unverified environments. Record the owner's PR link and acceptance date when supplied. The owner performs all Git and GitHub actions. The new shared `AGENTS.md` needs explicit force-staging and the updated `AGENT.md` remains local unless the owner chooses to share it. [Manual staging details](MASTER_PLAN.md#manual-staging-for-the-setup)
