# UX-04 · Atlas and places

Make sites, landmarks and regions understandable at real map scale without hiding evidence or controls.

**Entry.** Owner acceptance of [UX-03](phase-03.md) and separate explicit UX-04 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 7, 11, 22, 30, 32. Trace [map-workspace.tsx](../../../src/map/map-workspace.tsx) and [location-editor.tsx](../../../src/admin/location-editor.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `map-ux`, `motion-design`, `ux-testing`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `editorial-integrity`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Preview expansion, overlapping landmarks, unavailable tiles and coordinate correction with attribution. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Check marker, display and place provenance needs without replacing map sources. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC03, AC06, AC09, AC10. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-04-T01 | **Research and baseline.** Capture the current task first. Extend multiple periods with crowded points, missing geometry, changing names, a landmark without art and an illustrative region. Document unknown boundaries. |
| UX-04-T02 | **Visitor.** Use T01 evidence. Expand from the preview, select a marker, resolve overlaps and inspect year-specific names. Preserve camera and layers through sheet changes. Show attribution, uncertainty and the text route for missing geometry. |
| UX-04-T03 | **Studio.** Starting with T01, design and verify alongside T02. Manage site type, name periods, region versions, markers, image rights and historical coordinates. Test typed edits, provenance and independent Apply or Cancel in the map handoff. |
| UX-04-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-04-V01 · Behavior.** Check numeric alignment and matched overlays on both basemaps. Verify regional bounds, detail warning, missing tile retry, keyboard chooser and blank preview tap without coordinate copy. Start with [locations tests](../../../tests/locations.test.ts) and inspect [verify-locations scenarios](../../../scripts/verify-locations.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-04-V02 · Functional demonstration.** Pick a coincident point and inspect its evidence. Edit a label and cancel a coordinate change. Verify both projections and the saved form values. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-04-V03 · Screenshots.** Compact preview versus atlas, overlapping selector, unknown place list, layer drawer and landmark editor with attribution. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-04/`.
- **UX-04-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-04-A01** The same supported position survives expansion and provider changes within the documented tolerance. Text access, scale, credits, evidence and fallback stay available.
- [ ] **UX-04-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-04-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-04-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-04 · Atlas and places” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
