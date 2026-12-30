# UX-06 · Genealogy

Explore the full available family tree and explain the status of every connection.

**Entry.** Owner acceptance of [UX-05](phase-05.md) and separate explicit UX-06 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 8, 25, 29–30. Trace [family-explorer.tsx](../../../src/shared/family-explorer.tsx) and [family-claim-fields.tsx](../../../src/admin/family-claim-fields.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `genealogy-modeling`, `editorial-integrity`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Focused tree, equivalent list, disputed branch and cycle rejection in the relationship editor. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Distinguish derived branches from persisted family evidence. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC06, AC07, AC09, AC10. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-06-T01 | **Research and baseline.** Capture the current task first. Research linked generations through Umar’s period. Keep conflicting accounts distinct. Test invalid cycles only in isolated fictional examples. Include a person with no supported parent. |
| UX-06-T02 | **Visitor.** Use T01 evidence. Open the full available tree by default, highlight selected people and explain their exact recorded relationship. Search all available generations for common ancestors and let the visitor choose the display depth of separate ancestry lists. Keep directed claim evidence, branch controls, search, center and fit and an equivalent keyboard list in the visual scope. [Behavior-first owner direction](../ux-06/OVERVIEW_REVIEW.md) |
| UX-06-T03 | **Studio.** Starting with T01, design and verify alongside T02. Edit both endpoints, role, dates, evidence and competing assertions. Preview both affected people and inherited medallions. Show removal impact and block cycles before review. |
| UX-06-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-06-V01 · Behavior.** Test duplicate claims, conflicting roles, repeated ancestors, unavailable endpoints, crowded labels and identical list/tree evidence. Verify no guessed relationship. Start with [genealogy tests](../../../tests/genealogy.test.ts) and inspect [verify-family-explorer scenarios](../../../scripts/verify-family-explorer.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-06-V02 · Functional demonstration.** Expand a parent branch using touch, inspect a disputed claim in the list and return. Attempt a cycle in Studio, correct it and preview the changed branch. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-06-V03 · Screenshots.** Focused node, expanded branch, phone list, conflict details, cycle error and before/after family preview. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-06/`.
- **UX-06-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-06-A01** Tree and list agree on identity and direction. The graph remains navigable without drag or pinch. Review displays both impact and specific claim evidence.
- [ ] **UX-06-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-06-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-06-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-06 · Genealogy” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
