# UX-13 · Mobile quality and offline access

Prove that the complete product remains usable on phones, with assistive technology and under slow or interrupted loading.

**Entry.** Owner acceptance of [UX-12](phase-12.md) and separate explicit UX-13 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 6–11, 19, 32–35. Trace [studio-offline-worker.js](../../../scripts/studio-offline-worker.js) and [admin-workspace.css](../../../src/admin/admin-workspace.css) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `map-ux`, `motion-design`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `editorial-integrity`, `integration-architecture`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Affected screens before material layout fixes, including enlarged text, slow loading, recovery and keyboard obstruction. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Assess offline compatibility and data cost before proposing payload changes. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC03, AC04, AC05, AC08, AC10. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-13-T01 | **Research and baseline.** Capture the current task first. Compare sparse and crowded records from all periods, long mixed-direction citations, missing images and incomplete terrain. Recheck rights and labels after optimizations. |
| UX-13-T02 | **Visitor.** Use T01 evidence. Measure Home, direct atlas, stories and family discovery. Fix observed clipping, focus, media loading and offline regressions. Preserve immediate text alternatives. |
| UX-13-T03 | **Studio.** Starting with T01, design and verify alongside T02. Exercise long form editing, validation, private review, conflict resolution and read-only previews with a software keyboard and enlarged text. |
| UX-13-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-13-V01 · Behavior.** Repeat throttled medians, bytes, heap and frame timings. Test empty cache, partial terrain, stale upgrade fallback, hidden draft caches, 200% text and Arabic speech. Start with [map tests](../../../tests/map.test.ts) and inspect [verify-phase-13 scenarios](../../../scripts/verify-phase-13.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-13-V02 · Functional demonstration.** Complete the visitor route with touch and reduced motion, interrupt connectivity, recover and repeat a saved draft correction by keyboard. Record real device checks separately. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-13-V03 · Screenshots.** All six widths, keyboard obstruction before/after, offline retry, high-density profile, static journey and review error. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-13/`.
- **UX-13-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-13-A01** Observed defects have fixes and recaptures. Record terrain budget outcome against the same profile. Device and assistive technology gaps remain explicitly unverified.
- [ ] **UX-13-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-13-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-13-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-13 · Mobile quality and offline access” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
