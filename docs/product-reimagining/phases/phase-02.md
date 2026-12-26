# UX-02 · Components and service boundaries

Prove a single accessible component system can serve both products through replaceable data adapters.

**Entry.** Owner acceptance of [UX-01](phase-01.md) and separate explicit UX-02 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 5, 10–12, 14, 19, 32–33, 36. Trace [published-reader.ts](../../../src/services/studio/published-reader.ts) and [editor-port.ts](../../../src/services/studio/editor-port.ts) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `motion-design`, `ux-testing`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `editorial-integrity`, `integration-architecture`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Shared shell, populated and empty media cards, pending search and conflicting editor save. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Check asset usage, typed service responses and localized accessibility fields. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC03, AC04, AC05, AC06, AC07, AC08, AC09, AC10, AC11. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-02-T01 | **Research and baseline.** Capture the current task first. Create the private claim and rights register. Under authorized scope add initial linked draft examples with a missing media case after isolation checks. Verify empty and sparse states across periods. |
| UX-02-T02 | **Visitor.** Use T01 evidence. Compose header, search, result, media slot, evidence and sheet states. Define typed view data for delayed, missing, restricted and offline responses. Keep public access published-only. |
| UX-02-T03 | **Studio.** Starting with T01, design and verify alongside T02. Compose the matching field, picker, validation, media attribution, preview scope and review state. Wire the guarded private test adapter and verify rejected publish requests. |
| UX-02-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-02-V01 · Behavior.** Run a second adapter without UI edits. Reject malformed snapshots, incorrect kind, expired responses and a stale revision. Verify the public module cannot import editor commands. Start with [studio-workspace tests](../../../tests/studio-workspace.test.ts) and inspect [verify-integration-boundaries scenarios](../../../scripts/verify-integration-boundaries.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-02-V02 · Functional demonstration.** Open the same summary through current and fake adapters. Trigger a failed editor save and retry without losing input. Show unchanged published content during draft edits. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-02-V03 · Screenshots.** Shared component states, dark and light focus backgrounds, phone drawer, failed field and three labelled previews. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-02/`.
- **UX-02-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-02-A01** Adapters yield equivalent visible outcomes and confined capabilities. No new package or service contract is silently introduced. Both surfaces use the same accessible primitives.
- [ ] **UX-02-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-02-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-02-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-02 · Components and service boundaries” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
