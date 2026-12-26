# UX-14 · Frontend handoff

Produce a reproducible frontend handoff and prove replaceable persistence without changing the API.

**Entry.** Owner acceptance of [UX-13](phase-13.md) and separate explicit UX-14 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 5–15, 34–37. Trace [published-reader.ts](../../../src/services/studio/published-reader.ts) and [editor-port.ts](../../../src/services/studio/editor-port.ts) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `map-ux`, `motion-design`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `editorial-integrity`, `integration-architecture`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Identify any changed visitor or editor recovery states. Record handoff-only scope if no UI changes. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Reconcile approved versions, old-client support and unresolved contract proposals. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC03, AC04, AC05, AC06, AC07, AC08, AC09, AC10, AC11. Reconcile both adapters and all sandbox evidence.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-14-T01 | **Research and baseline.** Capture the current task first. Freeze a private catalog inventory for all six periods with hashes, limitations and source notes. Separate research holds, fictional tests and actual release permissions. |
| UX-14-T02 | **Visitor.** Use T01 evidence. Repeat Home → profile → family → comparison → event → map → journey → source and return. Repeat with the second test adapter and verify the same records and interactions. |
| UX-14-T03 | **Studio.** Starting with T01, design and verify alongside T02. Exercise linked editing, rights, validation, saved revision review, private preview and controlled recovery. Compare typed outcomes with both adapters. |
| UX-14-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-14-V01 · Behavior.** Run the full permitted regression matrix and dependency boundary checks. Compare IDs, source locators, rights, time, geometry, errors and revision semantics with both readers. Start with [studio-workspace tests](../../../tests/studio-workspace.test.ts) and inspect [verify-integration-boundaries scenarios](../../../scripts/verify-integration-boundaries.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-14-V02 · Functional demonstration.** Show the same visitor and editor tasks twice with only adapter wiring changed. Demonstrate a malformed response and stale edit. Inspect every authorization and any missing release evidence. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-14-V03 · Screenshots.** Matched original baseline and final visitor and Studio tasks, same-state adapter pairs, controlled failure and recovery. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-14/`.
- **UX-14-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-14-A01** No screen changes when the adapter changes. Report every unresolved requirement, including untested release or recovery. Owner acceptance is the last step. No backend work follows automatically.
- [ ] **UX-14-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-14-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-14-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-14 · Frontend handoff” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. No later work is authorized.
