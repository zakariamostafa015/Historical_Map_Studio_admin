# UX-12 · Catalog audit

Demonstrate substantial interconnected coverage without counting demonstration work as migration.

**Entry.** Owner acceptance of [UX-11](phase-11.md) and separate explicit UX-12 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 5–11, 16–17, 34–36. Trace [studio-data.ts](../../../src/domain/studio-data.ts) and [catalog-coverage.tsx](../../../src/admin/catalog-coverage.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `admin-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `genealogy-modeling`, `editorial-integrity`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Coverage and claim detail if changed, including missing and disputed records. Otherwise record an audit-only scope. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Keep the research register private and distinguish missing data from unsupported fields. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC04, AC05, AC06, AC09, AC10, AC11. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-12-T01 | **Research and baseline.** Capture the current task first. Reconcile six periods by record type, source and review status. Count distinct IDs and linked paths. Add missing researched examples progressively and leave genuine gaps visible. |
| UX-12-T02 | **Visitor.** Use T01 evidence. Walk the catalog by era, starting from both a person and an event. Reach relatives, a location or explicit gap, a journey and a precise source. |
| UX-12-T03 | **Studio.** Starting with T01, design and verify alongside T02. Trace each visible field to a responsible editor. Correct one claim per period under approved scope. Check dependent media and linked previews, approvals and remaining gaps. |
| UX-12-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-12-V01 · Behavior.** Check duplicates, missing endpoints, invented precision, license restrictions, trace continuity, comparison coverage, private labels, fingerprint stability and zero impact on INT-09. Start with [data tests](../../../tests/data.test.ts) and inspect [verify-catalog-coverage scenarios](../../../scripts/verify-catalog-coverage.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-12-V02 · Functional demonstration.** Repeat both entry paths across all periods. Inspect disputed and incomplete material, then show how a correction changes only the intended draft view. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-12-V03 · Screenshots.** Six period summaries, dense results, disputed account, unlocated record, example private editor and associated evidence for each period. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-12/`.
- **UX-12-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-12-A01** All six periods have documented walkthroughs and linked examples. Unsupported claims and synthetic stress tests remain separate. Raw totals cannot substitute for coverage.
- [ ] **UX-12-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-12-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-12-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-12 · Catalog audit” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
