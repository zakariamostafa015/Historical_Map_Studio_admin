# UX-00 · Baseline and isolation

Establish what a visitor and editor can do today and which failures the new design must resolve. No product changes in this phase.

**Entry.** Owner acceptance of the [master blueprint](../MASTER_BLUEPRINT.md) and separate explicit UX-00 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 5–15, 16, 32–36. Trace [public-map-workspace.tsx](../../../src/public/public-map-workspace.tsx) and [admin-shell.tsx](../../../src/admin/admin-shell.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `admin-ux`, `map-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `editorial-integrity`, `integration-architecture`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. See the [execution record and open findings](../UX-00-REVIEW.md).

**Visual approval.** Inventory the existing Home entry, map and editor only. Record baseline-only scope and do not design or implement changes here. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Identify whether missing information reflects content gaps or contract limits. Inventory [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC10, AC11 without changing the app. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-00-T01 | **Research and baseline.** Capture the current task first. Start a research register for all six periods with linked source candidates, rights and genuine gaps. Inventory image and symbol fallbacks. No demo population before isolation proof. |
| UX-00-T02 | **Visitor.** Use T01 evidence. Separate features implemented in code, reachable in the UI, visible in the packaged seed, visible with permitted local published data, planned and unverified. Record direct link behavior and readiness from cold start. |
| UX-00-T03 | **Studio.** Starting with T01, design and verify alongside T02. Trace an existing edit from picker through evidence, saved draft, review, preview and publication gate. Prove a private workspace cannot target the real one before any authorized test writes. |
| UX-00-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-00-V01 · Behavior.** Record visible terrain height, first actionable control, steps, lost focus, image weight and raw terrain timings on matched hardware. Verify no public revision or protected file changed. Start with [snapshot-previews tests](../../../tests/snapshot-previews.test.ts) and inspect [verify-phase-13 scenarios](../../../scripts/verify-phase-13.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. This is baseline or prototype evidence only. Do not change app behavior.
- **UX-00-V02 · Functional demonstration.** Search an alias, open the source and return. In the editor identify a draft and compare it with publication. Repeat offline and record the actual failure state. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-00-V03 · Screenshots.** Arrival, open evidence, compact Records and saved comparison. Pair first and final audit frames plus the task transition, with unchanged behavior identified. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-00/`.
- **UX-00-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Record baseline or prototype observations only. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-00-A01** Every route and fixture has a scope label and comparable baseline. Missing physical devices and unreproduced results are explicit. No visual fix or phase advancement is implied.
- [ ] **UX-00-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-00-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-00-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-00 · Baseline and isolation” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
