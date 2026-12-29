# UX-03 · Adaptive Home and search

Let new visitors find a story or map quickly and let returning visitors choose whether to resume.

**Entry.** Owner acceptance of [UX-02](phase-02.md) and separate explicit UX-03 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 6, 14, 20–21, 32–33. Trace [use-atlas-history.ts](../../../src/public/use-atlas-history.ts) and [discovery-preview.tsx](../../../src/admin/discovery-preview.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `map-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `editorial-integrity`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. See the [execution record](../ux-03/HANDOFF.md).

**Visual approval.** Fresh and returning Home, out-of-period results, expired target and Studio featured selection. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Assess persistent ordering and editorial discovery settings separately from local resume preferences. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC03, AC04, AC05, AC08, AC10. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-03-T01 | **Research and baseline.** Capture the current task first. Expand early Meccan and Medinan examples. Include a reused alias, a person without imagery, an unlocated result and a revised or retired target. |
| UX-03-T02 | **Visitor.** Use T01 evidence. Add Home, alias search across periods, featured entries for people, journeys, genealogy and events, and a compact map. Test the proposed root and map fragment with saved links. Offer optional clearable local continuation. |
| UX-03-T03 | **Studio.** Starting with T01, design and verify alongside T02. Edit discovery titles and aliases, choose eligible featured content and attributed media, and preview search results for every scope. Verify a removed record drops out of the relevant preview. Escalate unsupported metadata separately. |
| UX-03-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-03-V01 · Behavior.** Test denied storage, corrupt preference, stale revision, direct citation link, refresh, Back, one-action atlas and late terrain. Verify no forced redirect, background playback or duplicate canvas. Start with [discovery tests](../../../tests/discovery.test.ts) and inspect [verify-atlas-discovery scenarios](../../../scripts/verify-atlas-discovery.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-03-V02 · Functional demonstration.** Search with the software keyboard, open a person and return. Revisit with and without a saved target. Clear it. Change an alias privately and verify the public result is unchanged. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-03-V03 · Screenshots.** Fresh Home, results with keyboard, valid continuation, unavailable preview, full map and Studio discovery preview. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-03/`.
- **UX-03-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-03-A01** Search works while terrain loads. A clear map action works on the first screen. Resume requires a tap, respects current eligibility and can be forgotten. Shared links bypass Home.
- [ ] **UX-03-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-03-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-03-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-03 · Adaptive Home and search” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.

**29 December 2026 disposition.** The [owner packet](../ux-03/HANDOFF.md) is available for manual review. The single approved sandbox rehearsal stopped before activation. V04 and A03 remain blocked pending positive release and restore evidence.
