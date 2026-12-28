# UX-01 · Identity and navigation

Approve how the brand behaves on a phone before committing to shared components.

**Entry.** Owner acceptance of [UX-00](phase-00.md) and separate explicit UX-01 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 5–6, 10–15, 17–21, 28, 32. Trace [globals.css](../../../src/app/globals.css) and [admin-workspace.css](../../../src/admin/admin-workspace.css) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `map-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. The [Checkpoint A evidence](../../evidence/product-reimagining/UX-01/INDEX.md#tool-and-skill-record) records the proposal run.

**Visual approval.** Home with Arabic search and resume states, map summary and editor correction with missing evidence. Approve the proposed identity on these screens. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Distinguish presentation tokens from authored metadata. Specify the expected outcomes of [adapter cases](../FRONTEND_ARCHITECTURE.md) AC02, AC06 without changing the app. Repeat affected cases on both adapters when implemented.

**Checkpoint A · Recovery.** The owner rejected the seven-journey v1 proposal and required a functional-parity audit against the actual legacy Explorer. Review the [audit and feasibility checkpoint](../ux-01/recovery/AUDIT_REVIEW.md) before starting the two interactive design directions. Visual approval and phase acceptance remain separate owner decisions.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-01-T01 | **Research and baseline.** Capture the current task first. Use reviewed labels or visibly fictional samples to compare tall names, diacritics, long locators, a missing portrait and alternative artwork. Expand the source register for all periods. |
| UX-01-T02 | **Visitor.** Use T01 evidence. Lay out Arabic Home with an illustrated horizon, search, one map action and one featured story. Compare expanded atlas with the smallest usable header and an adjacent desktop detail. |
| UX-01-T03 | **Studio.** Starting with T01, design and verify alongside T02. Prototype a record search and a guided edit showing missing evidence, preview, exact review and a blocked release. Show the active snapshot at all widths. |
| UX-01-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-01-V01 · Behavior.** Measure contrast, focus order, 200% text, safe areas and target sizes. Compare the existing route and labelled prototype, including the same actions without animation. Start with [appearance tests](../../../tests/appearance.test.ts) and inspect [verify-shells scenarios](../../../scripts/verify-shells.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. This is baseline or prototype evidence only. Do not change app behavior.
- **UX-01-V02 · Functional demonstration.** Demonstrate finding Genealogy, expanding the map and returning. Locate a missing source in the Studio prototype without knowing the collection name. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-01-V03 · Screenshots.** Current arrival versus proposed Home, expanded map, identity variants and guided form with keyboard open. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-01/`.
- **UX-01-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Record baseline or prototype observations only. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-01-A01** Owner can select the mark, type, image treatment and navigation from annotated comparisons. No prototype is represented as running product behavior.
- [ ] **UX-01-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-01-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-01-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-01 · Identity and navigation” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
