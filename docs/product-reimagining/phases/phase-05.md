# UX-05 · Directory and biographies

Make every published person discoverable with concise context and a traceable biography.

**Entry.** Owner acceptance of [UX-04](phase-04.md) and separate explicit UX-05 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 8, 18, 24, 29. Trace [character-profile.tsx](../../../src/shared/character-profile.tsx) and [biography-editor.tsx](../../../src/admin/biography-editor.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `editorial-integrity`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Directory results, long biography, missing image and linked citation editor. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Check biography and localized media use against supported versions. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC03, AC04, AC05, AC06, AC09, AC10. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-05-T01 | **Research and baseline.** Capture the current task first. Extend early biographies into Abu Bakr’s period with multiple linked roles, cross-era identity, partial dates, alternate names, long evidence and unavailable artwork. |
| UX-05-T02 | **Visitor.** Use T01 evidence. Create a searchable directory and readable profile. Show life dates, role, short summary, attributed medallion, milestones and family, event, journey and source links. |
| UX-05-T03 | **Studio.** Starting with T01, design and verify alongside T02. Edit Arabic and English names, aliases, sourced biography blocks, linked roles, identity and permitted portrait alternatives. Preview an exact passage in the affected profile. |
| UX-05-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-05-V01 · Behavior.** Check alias collisions, safe links, mixed direction names, source anchors, legacy biography fallback and restricted images. Test return from a related event. Start with [history-workbench tests](../../../tests/history-workbench.test.ts) and inspect [verify-character-profiles scenarios](../../../scripts/verify-character-profiles.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-05-V02 · Functional demonstration.** Find an unmapped person, open an inline source and return to the passage. Remove the locator privately, verify the blocker, correct and compare. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-05-V03 · Screenshots.** Directory results, profile summary, evidence at a long passage and editor passage preview with fallback medallion. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-05/`.
- **UX-05-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-05-A01** Every eligible person remains findable. Quoted claims lead to their own locator. No identity, chronology or image is presented with unsupported certainty.
- [ ] **UX-05-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-05-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-05-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-05 · Directory and biographies” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
