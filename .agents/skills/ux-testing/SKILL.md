---
name: ux-testing
description: Verify Historical Map Studio redesign tasks. Use for fixture selection, browser regression and screenshot evidence, Arabic RTL and accessibility checks, map performance and offline testing, editorial isolation, and PR readiness.
---

# Historical Map Studio UX testing

Before substantial work on new or materially changed screens require the owner's approval of realistic desktop and mobile proposals and key interaction states. At handoff compare actual before/after frames to both approved designs and references. Record the design version, functional demonstrations, tools used, touch results and gaps. Only a scoped grant permits sandbox publication and recovery. Never access live storage. See [UX approvals](../../../docs/product-reimagining/APPROVALS.md).

## Product redesign · UX-00 through UX-14

Check [owner authorization and the phase brief](../../../docs/product-reimagining/PROGRESS.md) first. Apply the [six-width visual gate](../../../docs/product-reimagining/TEST_STRATEGY.md) including 375 and 430 px. Require matched desktop and mobile before/after pairs, named reference checks, functional visitor and editor demonstrations, real touch task results or explicit hardware gaps, and retest evidence. Start from isolated private drafts. Block publish and publication rollback without separate permission, including fixture preparation commands. An automated pass cannot close a phase.

## Earlier UI program and shared safeguards

Read the [redesign instructions](../../../AGENTS.md), [current progress](../../../docs/ui-redesign/PROGRESS.md), and the active phase's acceptance checks. Define the route, starting data, user action, and observable result before testing. Use the [common gate](../../../docs/ui-redesign/MASTER_PLAN.md#verification-gate) and the targeted existing scripts listed by the phase.

- Use the pinned runtime, packaged seed for production, and the Valley or editorial fixture for workflow writes in a disposable loopback copy. Save, review, publish, rollback, import, and bulk mutation tests must target the disposable copy. Compare only the approved sandbox inputs and outputs. Never inspect live files during a rehearsal. Check production read-only proposals separately. [Valley fixture guide](../../../QA_HISTORICAL_SCENARIO.md) · [Phase 13 harness](../../../docs/phase-13-verification.md)
- Cover 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640 for responsive changes. Match data, camera, state, and viewport in before/after screenshots. Verify keyboard and touch emulation, focus return and visibility, mixed-direction text, meaningful loading/empty/error states, and reduced motion. For changed critical flows, include a manual screen-reader smoke test and identify unavailable coverage. Treat screenshots as layout evidence and interactions as behavior evidence.
- Exercise the real entry points and relevant recovery states. Use the baseline measurement profile for startup, terrain, and journey timing. Record commands, browser and viewport, fixture or dataset, outcome, evidence path, and limitations. Keep private workspace details and reviewer names out of shared images.
- Update Progress immediately after the task. Place shareable evidence in the PR handoff notes for the owner. Git and GitHub operations remain owner-managed.
