# UX-09 · Journeys and playback

Make the geography and limits of an animated story legible on a small screen.

**Entry.** Owner acceptance of [UX-08](phase-08.md) and separate explicit UX-09 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 7, 11, 23, 30, 33. Trace [journey-playback.ts](../../../src/map/journey-playback.ts) and [route-editor.tsx](../../../src/admin/route-editor.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `map-ux`, `motion-design`, `ux-testing`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `editorial-integrity`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Active player, undrawn gap, static step and shared-segment impact in Studio. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Keep sampled playback distinct from authored stops, evidence and illustration status. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC02, AC03, AC06, AC07, AC09, AC10. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-09-T01 | **Research and baseline.** Capture the current task first. Revisit all six periods for supported journey examples. Include independent travelers, alternatives, uncertain endpoints and an undrawn interval. Use fictional test geometry for unsupported stress cases. |
| UX-09-T02 | **Visitor.** Use T01 evidence. Synchronize each leading marker and trace from stored vertices. Keep pause, previous or next, speed, seek, replay and optional follow reachable with a story sheet open. |
| UX-09-T03 | **Studio.** Starting with T01, design and verify alongside T02. Edit stops, shared legs, ordered vertices, waypoint links, confidence, traveler icon and stop art. Check affected users of a shared leg and preview both directions before review. |
| UX-09-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-09-V01 · Behavior.** Test zero-length and undrawn legs, reversed usage, one-person chronological order, stop association evidence, backgrounding, mid-play reduced motion and frame timing. Review the motion trace alongside stills. Start with [journey tests](../../../tests/journey.test.ts) and inspect [verify-journeys scenarios](../../../scripts/verify-journeys.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-09-V02 · Functional demonstration.** Play two travelers, pan to interrupt follow, pause for evidence, seek and encounter a gap. Repeat through text steps. Show the editor impact of changing a shared segment. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-09-V03 · Screenshots.** Start, mid-leg leading edge, documented stop, missing segment, static mode, editor preview and impact warning. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-09/`.
- **UX-09-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-09-A01** Trace and marker agree on the same sampled position. No connector crosses an unknown gap. Follow remains suspended after manual movement. Timings are explicitly illustrative.
- [ ] **UX-09-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-09-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-09-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-09 · Journeys and playback” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
