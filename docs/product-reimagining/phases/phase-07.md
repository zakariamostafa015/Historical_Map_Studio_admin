# UX-07 · Comparison

Explain similarities and differences without duplicating historical data.

**Entry.** Owner acceptance of [UX-06](phase-06.md) and separate explicit UX-07 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 8, 25–26, 30. Trace [character-comparison.tsx](../../../src/shared/character-comparison.tsx) and [comparison-preview.tsx](../../../src/admin/comparison-preview.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `ux-testing`, `public-explorer-ux`, `historical-research-and-citations`, `historical-media-iconography`, `historical-domain-modeling`, `genealogy-modeling`, `editorial-integrity`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. [T01 record](../PROGRESS.md#ux-07--30-december-2026)

**Visual approval.** Two and four people, missing evidence, shared ancestor path and contributing-record correction. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Keep comparison derived. Assess changes only at a contributing source. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC03, AC06, AC07, AC10. Repeat affected cases on both adapters when implemented.

### Historical data walkthrough

Use the cumulative [Atlas development catalog](../ux-04/CATALOG.md) with the [UX-05 biography additions](../ux-05/HANDOFF.md#data-and-recovery). The owner accepted UX-06 and authorized UX-07 and local historical research on 30 December 2026. [Decision](../APPROVALS.md#ux-07-scope-and-review-record)

| Historical scenario | Existing stable records and checks |
| --- | --- |
| Hijrah and a four-person roster | Start with `prophet-muhammad` and `abu-bakr-al-siddiq`. Check the shared Hijrah event, independent journey IDs and recorded undrawn legs. Add `asma-bint-abi-bakr` and `ali-ibn-abi-talib`, then follow the linked Abu Bakr–Asmāʾ claim and try a fifth person. |
| Shared event and missing geometry | Compare `abu-bakr-al-siddiq`, `umar-ibn-al-khattab` and `saad-ibn-ubada` at `event-saqifa`. Test the alias عتيق and confirm the gathering remains searchable without a pin. In Studio, trace one derived role to its contributor and compare the same roster across working, saved and published scope. |
| Uthman and partial evidence | Use `uthman-ibn-affan` and `ruqayya-bint-muhammad` for the cited Abyssinia event, spouse claim and stops-only journeys. Compare Uthman, Ali and Hasan at the existing siege through two new [cited contributor links](../ux-07/RESEARCH_BASELINE.md#claims-read-in-context). Further dated place associations remain open research. |

Capture the existing two- and four-person views and corresponding Studio previews when T01 opens. Use those cases to assess persistent phone roster names, replacement and links back to contributors. Demonstrate tied closest ancestors and bad inputs in technical fixtures. Record which historical data reached the real app under the [phase data requirement](../DEMO_DATA_CATALOG.md#data-delivery-in-every-phase).

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-07-T01 | **Research and baseline.** Capture the current task first. Broaden the roster through Uthman’s period with partial overlaps, distinct aliases, repeated family paths and missing dates. Test tied paths with a separate graph if needed. |
| UX-07-T02 | **Visitor.** Use T01 evidence. Offer comparison from navigation, profile and family. Select two people, extend to four and remove or replace one. Show stacked sections on a phone with persistent names. |
| UX-07-T03 | **Studio.** Starting with T01, design and verify alongside T02. Jump from any derived fact to its person, event, relationship, place, journey or media editor. Recompute the same roster across revisions and show affected evidence. |
| UX-07-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-07-V01 · Behavior.** Test malformed and duplicate IDs, the fifth-person limit, removed people, insufficient data, tied common ancestors and source coverage. Verify counts use unique claims or events. Start with [character-comparison tests](../../../tests/character-comparison.test.ts) and inspect [verify-character-comparison scenarios](../../../scripts/verify-character-comparison.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-07-V02 · Functional demonstration.** Choose two people, inspect why they share an ancestor, add two more and follow a shared event. Correct one source claim privately and return to the roster. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-07-V03 · Screenshots.** Two and four people, stacked comparison, explanation with locator and changed result in the editor preview. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-07/`.
- **UX-07-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-07-A01** Every difference can be traced to a contributor. Absence of evidence stays explicit. Editing a source updates the private comparison without creating a new fact record.
- [ ] **UX-07-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-07-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-07-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-07 · Comparison” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
