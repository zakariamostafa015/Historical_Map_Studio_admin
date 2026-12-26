# UX-08 · Events and historical time

Let visitors move through historical time while retaining the precision of each account.

**Entry.** Owner acceptance of [UX-07](phase-07.md) and separate explicit UX-08 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 9, 22, 27, 29–30. Trace [event-place-history.tsx](../../../src/shared/event-place-history.tsx) and [event-relation-fields.tsx](../../../src/admin/event-relation-fields.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `map-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `editorial-integrity`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Era filters, undated group, missing location and editor date conflict. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Check historical precision, source calendar and event-link representation. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC03, AC04, AC05, AC06, AC09, AC10. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-08-T01 | **Research and baseline.** Capture the current task first. Complete first-pass chronology through Ali’s death in 40 AH. Include varying precision, disagreements, empty years and absent geometry. Verify cross-period links. |
| UX-08-T02 | **Visitor.** Use T01 evidence. Combine period cards, year entry, category filters, event list, participant summary and optional map focus. Offer historical progress, year snapshot and a discoverable undated group. |
| UX-08-T03 | **Studio.** Starting with T01, design and verify alongside T02. Edit source date, calendar, range, participants, location roles, directed event links, illustration and locator. Preview links from both ends and explain time-filter impact. |
| UX-08-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-08-V01 · Behavior.** Check western and Arabic numerals, invalid year zero, source versus converted dates, unknown group, distinct roles and restored selection. Verify an event without geometry has no false pin. Start with [event-relations tests](../../../tests/event-relations.test.ts) and inspect [verify-event-place-history scenarios](../../../scripts/verify-event-place-history.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-08-V02 · Functional demonstration.** Select a year with Arabic numerals, view an event outside it and choose whether to change time. In Studio reject a broken event link, then preview the correction. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-08-V03 · Screenshots.** Era selector, filtered list, undated group, event-to-map transition and editor date/association error. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-08/`.
- **UX-08-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-08-A01** Time changes are explicit and reversible. Original precision, role and location status survive every view and the reviewer can inspect each directed relation.
- [ ] **UX-08-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-08-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-08-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-08 · Events and historical time” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
