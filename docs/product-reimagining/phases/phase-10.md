# UX-10 · Unified Studio workspace

Unify established editors into a single task-oriented Studio and reconcile cross-feature media usage.

**Entry.** Owner acceptance of [UX-09](phase-09.md) and separate explicit UX-10 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 5, 10–11, 28–30. Trace [discovery-search.tsx](../../../src/shared/discovery-search.tsx) and [workspace-layout.tsx](../../../src/admin/workspace-layout.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `map-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `editorial-integrity`, `integration-architecture`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Dashboard, filtered records, parked edits and restricted media replacement. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Evaluate shared media usages, rights and workspace display settings. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC03, AC04, AC05, AC06, AC07, AC08, AC10. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-10-T01 | **Research and baseline.** Capture the current task first. Audit aliases and shared artwork across all eras. Add long Arabic records, multiple dependent uses, missing credit and denied display cases to the private suite. |
| UX-10-T02 | **Visitor.** Use T01 evidence. Repeat visitor search, profile, map and journey entry to verify consistent results and fallbacks after editor navigation. Check earlier feature editors are already complete. |
| UX-10-T03 | **Studio.** Starting with T01, design and verify alongside T02. Unify task dashboard, counts, guided sections, relationship pickers, map handoff, media library, usage impact and list return. Expose exact technical values on request. |
| UX-10-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-10-V01 · Behavior.** Test compact keyboard, Escape and focus return, rejected rights, missing license, invalid crop, stale linked edit, replacement impact and preserved unsaved values. Start with [snapshot-previews tests](../../../tests/snapshot-previews.test.ts) and inspect [verify-admin-navigation scenarios](../../../scripts/verify-admin-navigation.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-10-V02 · Functional demonstration.** Filter records, open a linked editor, assign an illustrated fallback, cancel a geometry change and return to the same row. Check the matching private visitor layout. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-10-V03 · Screenshots.** Dashboard, filtered rows, single phone task, linked editor, media usage list, missing attribution and public fallback. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-10/`.
- **UX-10-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-10-A01** No previously required feature is deferred here. Counts identify revision and scope. A nontechnical editor can reach the correct next action without exposing private state.
- [ ] **UX-10-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-10-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-10-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-10 · Unified Studio workspace” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
