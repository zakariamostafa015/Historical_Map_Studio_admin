# Acceptance and evidence protocol

Binding for UX-00 through UX-14. Each [phase](PROGRESS.md) supplies its own subjects, failures, demonstrations, tests and visual reference. No phase can pass on automated checks alone. Run these steps only under the applicable authorization.

## 1 · Establish the baseline safely

Record owner approval, permitted writes, input fingerprint, environment, revision supplied by owner if available, scope and starting state. Review the [Studio blueprint](../../HISTORICAL_MAP_STUDIO_BLUEPRINT.md), original Explorer blueprint, [redesign instructions](../../AGENTS.md), current trackers, phase brief, [skills](SKILLS.md) and applicable contracts. Use the pinned Node 26.13.1 and npm 11.20.0 and existing harness. Verify no build output, fixture preparation or worker staging can target protected files. Record hashes for approved sandbox inputs and outputs only. Prove isolation from configuration and access restrictions. Never inspect or hash live storage during sandbox testing.

Use the [private draft procedure](DEMO_DATA_CATALOG.md) for demo tests. For production checks use packaged read-only data. Check script entry points before running anything. Some fixture preparation scripts actually publish, including `scripts/verify-atlas-discovery.mjs`. Never run a publishing setup against demo data without explicit approval. The phase script references identify scenarios to inspect, not unconditional instructions to execute them.

## 2 · Visual approval and final demonstrations

**Before substantial implementation:** apply the [screen approval checkpoint](APPROVALS.md) to all new and materially changed screens. Log the realistic desktop and mobile proposals, key states, decisions and owner-approved version. Record nonvisual scope when appropriate. The remaining checks compare delivered behavior to that decision.

| Capture | Evidence |
| --- | --- |
| Phones | 320×640, 375×812, 390×844, 430×932. Touch, keyboard open, long Arabic, sticky actions, safe areas and reach |
| Tablet | 768×1024. Rotate, resize with an open task, verify selection and reading order |
| Desktop | 1440×900. Pointer and keyboard, focus, disclosure, tool overlap and density |
| Additional probes | Relevant breakpoint ±1 px, 200% text, both motion settings, offline or failed resource, empty and meaningful recovery states |

1. Run the actual approved build and inspect with Playwright. Record paired **before and after** desktop and mobile captures for both affected surfaces at matching state, browser, camera, data and font readiness. Capture tablet and other required widths too. Save an overview plus selected, error and recovery frames relevant to the phase. Use the closest existing user task if a surface is new and explain the difference.
2. For UX-00 compare first arrival with the completed baseline task and record the same starting frame before and after the audit to prove no application change. For design-only milestones pair the existing task with the proposed design and demonstrate interactions on a labelled prototype or the existing app. Label prototypes and unchanged controls honestly. Never invent an implemented “after”.
3. Compare the [reference](DESIGN_REFERENCE_INDEX.md) and approved proposal version with each pair. Note hierarchy, typography, Arabic wrapping, density, color, imagery, credit visibility, tap targets and differences in behavior. Record the design decision, observable defect, severity and retest. Fix visual issues in authorized implementation scope and recapture. Baseline defects stay in the register for owner disposition.
4. Demonstrate the visitor and matching editor tasks from the phase brief. Save a reproducible script with expected and actual outcomes, a trace or recording where safe, and a step-by-step owner walkthrough. Include an intentional failure and recovery. A screenshot alone cannot prove touch usability, motion continuity or persistence.
5. Store approved, sanitized evidence under `docs/evidence/product-reimagining/UX-NN/`. Use `<check>-<surface>-<state>-<width>x<height>-<before|after>.png`. Index each file by route, browser, dataset, motion and reference page. Keep personal details and private drafts out of shareable captures. Record restricted traces privately.
6. Run the owner walkthrough against the [designated historical development dataset](DEMO_DATA_CATALOG.md#data-delivery-in-every-phase). Record stable IDs, the exact launch command and matching Studio records. Verify the phase’s additions or links through the real app and identify any research holds.

## 3 · Functional and quality checks

- Run `npm test`, `npm run validate:data`, `npm run lint`, `npm run typecheck` and `npm run build` for authorized application changes. Run the phase-specific cases plus read-only public and Admin smoke checks. Review prerequisites and working paths for each command. Record exact invocations, output and non-runs separately. These commands are outside documentation preparation.
- For every phase exercise application and domain contracts, private preview selection, typed adapter behavior and version compatibility. Include [snapshot preview tests](../../tests/snapshot-previews.test.ts), [editorial tests](../../tests/editorial.test.ts) and relevant boundary checks. Use the phase's [AC01–AC11 assignments](FRONTEND_ARCHITECTURE.md) and record fixture, expected state, observed outcomes for both adapters and differences. Include the migration matrix for each version change. Do not weaken existing assertions to make a new layout pass.
- Complete [phone usability tasks](MOBILE_FIRST_UX.md), Arabic and mixed-direction input, keyboard, 200% text and reduced motion. Target WCAG 2.2 AA. Check normal text at 4.5:1, large text and essential non-text marks at 3:1 and visible focus over every surface. Test spoken Arabic with Narrator, TalkBack and VoiceOver where available. Distinguish device, browser and emulation. Record unverified environments.
- Use the [performance profile](../phase-13-verification.md) with matching conditions and multiple runs. Record median and raw timings, startup transfer, image bytes, layout shifts, terrain ready, memory and playback frame times. The [INT-09 tracker](../platform-integration/PROGRESS.md) records throttled terrain 8.76 s against 7 s. Do not reset the clock at map initialization. Report navigation-to-search, Home-to-full-map and cold direct map separately. Compare with no regression on common paths and document any unresolved budget miss.
- Reopen a previously visited public area offline, check first visit without cache, partial terrain, interrupted refresh and explicit retry. Keep attribution visible. No Admin or private data caching. Verify Home never claims offline readiness before the worker confirms it.

## 4 · Editorial and publication checks

For every feature, record management, validation, evidence, review, preview and publication independently. Edit a valid record, trigger a missing locator and a stale edit, reject with reason, correct and resubmit. Confirm a changed revision invalidates old decisions. Compare working, saved and published visibility and verify dependencies. Use the exact editor for derived screens.

By default, test eligibility and negative blockers without calling publish. Import preview, download and eligibility are different outcomes. For a successful release test follow the [disposable rehearsal procedure](APPROVALS.md). One explicit grant can cover sandbox publish, readback and independent restores. Verify that the sandbox reader changes only at authorized steps. Keep the live workspace inaccessible throughout. Without a grant, record required release proof as **blocked**. Live publication always requires its own separate explicit owner approval.

## 5 · Decision

Critical failures include leaked drafts, destructive writes, unsupported evidence presented as fact and lost edits. Major failures include inaccessible critical tasks, incorrect state, broken map alignment or blocked recovery. Stop unsafe work. Record all visual defects with reproduction and retest. Mark each acceptance item pass, fail, blocked or unverified. Resolve required failures, attach evidence, update [Progress](PROGRESS.md) and submit the [manual handoff](PR_HANDOFF_TEMPLATE.md). The owner alone controls PR operations, acceptance and later phase authorization.
