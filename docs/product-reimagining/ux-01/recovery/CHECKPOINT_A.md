# UX-01 recovery · Checkpoint A

**Design version v2.1 · Green selected with the Atlas as Home.** On 28 December 2026, the owner approved Green’s story-led experience and requested that the Atlas open first. The Green prototype opens to the Atlas and keeps its editorial landing page under **القصص**. Both family graphs read top to bottom.

| Review | السجلّ · Register | الميدان · Field |
| --- | --- | --- |
| Home | [Atlas](http://127.0.0.1:4180/register/) | [Field landing](http://127.0.0.1:4180/field/) |
| Stories | [القصص](http://127.0.0.1:4180/register/#home) | [Linked records on Field Home](http://127.0.0.1:4180/field/#home) |
| Family graph | [Open](http://127.0.0.1:4180/register/#tree) | [Open](http://127.0.0.1:4180/field/#tree) |
| Comparison | [Open](http://127.0.0.1:4180/register/#compare) | [Open](http://127.0.0.1:4180/field/#compare) |
| Journey in the Atlas | [Open](http://127.0.0.1:4180/register/#atlas/journey/demo-crossing) | [Open](http://127.0.0.1:4180/field/#atlas/journey/demo-crossing) |
| Editorial counterpart | [Open](http://127.0.0.1:4180/register/#editor) | [Open](http://127.0.0.1:4180/field/#editor) |

The loopback runner uses the repository’s pinned Node 26.13.1 and installed dependencies. Start it from the Studio directory if it has stopped.

```powershell
& '.tools/node-v26.13.1-win-x64/node.exe' 'docs/product-reimagining/ux-01/recovery/directions/serve.mjs'
```

## Approval decisions

[FEASIBILITY.md](FEASIBILITY.md) proposes `@xyflow/react@12.12.1` and `elkjs@0.12.1` for prototype use. Those pins need separate written owner approval. The ELK proposal also requires a license choice under EPL-2.0 or GPL-3.0-or-later and the applicable notices before distribution. v2 follows the assessment’s native SVG, HTML and browser input option. It introduces no new dependencies. Deployment, schema or contract changes, adoption into either app, a different basemap provider and release operations retain their separate approval gates.

The prototype runner has an explicit code and asset allowlist. It executes the installed Studio MapLibre 6.18.0 renderer and worker with the existing versioned Natural Earth II tiles and attribution. Studio’s existing OpenStreetMap reference option can be selected by a visitor. Both apps’ production code, package pins and historical records were outside the change. The reference imagery and local typography use the pinned assets and existing attribution. The generated architectural artwork carries an illustration caption. The local Arabic font notice is [available with the runner](http://127.0.0.1:4180/assets/OFL.txt).

## Design rationale

| Task | السجلّ · Register | الميدان · Field |
| --- | --- | --- |
| Start and discover | The Atlas opens immediately. **القصص** groups a person, event, place and journey in a linked reading path. The catalogue has a dedicated time filter column. | Search and a featured map journey start the visit. Visitors choose a task from a compact dashboard, and timeline filters open as a disclosure above results. |
| Read a record | The record starts with biography or evidence. Related places and travel follow in a dossier. | The lead modules show where the record connects to participants, events or routes. Source and narrative modules remain one tap away. |
| Explore family | At desktop the tree and its inspector sit alongside one another. On phones the graph leads and a tap opens the person’s relationships in a sheet. | The roster sits above a wide graph to support comparing first. Common paths and claim context run beneath the canvas. The phone keeps the roster controls above the same top-down tree. |
| Explore the Atlas | A map title and period frame the canvas, a right-side inspector holds context on desktop, and transport stays centered below the map. On phones the inspector opens above the transport. | A floating tool cluster frames the map, with a separate inspector opposite the tools and route transport pinned to the corner. Phones open time and layers near the tool cluster and keep the stop sheet over the transport. |

Both directions use one validated, frozen v6 fixture, one domain projection for genealogy and comparison, one journey controller and one in-tab continuity model. The native graph arranges documented parentage in vertical ranks, draws converging edges, and draws independently cited spouses with a separate line treatment. Shared paths use Studio’s nearest-ancestor calculation. Disputed claims can be inspected from a person’s family context. The position of a pin’s label is presentation state. The linked coordinates remain the supplied fixture coordinates.

## Guided review

1. Open Green Home to see the Atlas. Choose **القصص** to follow the four linked dossier records or search for **ابن الوادي** or **Valley guide**. Select the Atlas tab or the wordmark to return to the map.
2. Open **الأنساب**. The default root has 35 connected people, 40 edges and eight generations. Change the root, collapse a branch, expand all, use zoom and fit, and drag the graph. The arrow keys pan the focused canvas. **قائمة الشخصيات والشواهد في الرسم** provides a text route to the same nodes and claims.
3. Switch to **المسارات المشتركة** with سالم and مريم. Switch between both tied ancestors. Add راوية and خالد to see the merged paths and four-person comparison. Replace خالد with **نَجْد الرحّالة** to see the no-established-common-ancestor state.
4. Open **من الوادي إلى الواحة** in the Atlas. Play it, pause after the traces begin, and resume. Open **محطات الرحلة**, inspect **باب الوادي** and its event, and return using **العودة** or browser Back. Stop navigation reaches the undrawn gap and the next known stop. The gap keeps both the bridge line and moving marker absent.
5. In the directory, select **الأحداث**, year 194 AH and category **سياسي**. Search **مجلس**. Open the result and its map link. Return and check the query, year, category, and focus. Set the event scope to undated to find **رواية منزل القافلة** and its unlocated place.
6. Open **التحرير**. Clear the locator and try to save, then correct it and save again. Switch between working, saved and public versions. Choose the restricted-media option to see its fallback. Review the saved revision and observe the blocked publication control.

## Admin counterparts

| Public feature | Proposed editing and preview workflow |
| --- | --- |
| Home, discovery and linked navigation | Edit record names, aliases, titles and explicit links in their owning editors. Use the discovery preview to check bilingual matching, direct links and missing-location results in working, saved and published scopes. Home curation is a presentation choice for this checkpoint. Any persistent curation field requires separate contract review. [Discovery preview](../../../../src/admin/discovery-preview.tsx) |
| Biography, life dates, and media | Edit a person’s identity, structured biography, source dates and exact evidence. Confirm the media rights, attribution and display permission. Preview the image or the name-medallion fallback. [History fields](../../../../src/admin/history-fields.tsx) · [Catalog fields](../../../../src/admin/catalog-fields.tsx) |
| Genealogy, root context, and shared ancestry | Edit the claim’s endpoints, direction or spouse assertion, date and confidence, then attach a locator. Validate the claim and preview the effect on the family graph at both endpoints and the comparison paths. Roster, root and collapse are visitor session choices. [Family claim fields](../../../../src/admin/family-claim-fields.tsx) |
| Comparison of events, places, and journeys | Correct participant roles, person-place associations and independent route records in their owning editors. Preview alongside other participants at the selected time and review the impact of shared legs. [History fields](../../../../src/admin/history-fields.tsx) · [Route editor](../../../../src/admin/route-editor.tsx) |
| Chronology and event context | Enter source calendar, precision, certainty and category. Link people with roles, locations and related events with locators. Verify estimated calendar presentation and the undated tray. [History fields](../../../../src/admin/history-fields.tsx) |
| Atlas overlays and geography | Edit a site or region with evidence and uncertainty, use the geographic reference while positioning, and preview marker appearance. Keep a searchable record when geometry is missing. Check event markers at coincident locations and region display at the relevant period. [Catalog fields](../../../../src/admin/catalog-fields.tsx) · [Region editor](../../../../src/admin/region-editor.tsx) |
| Playback, stops and undrawn legs | Edit the ordered route, drawn vertices or undrawn leg, participant role and evidence. Review affected uses of a shared leg. Attach an event to the specific documented stop occurrence, then preview pause, steps, gaps and reduced motion on the Atlas. [Route editor](../../../../src/admin/route-editor.tsx) · [Route leg fields](../../../../src/admin/route-leg-fields.tsx) · [Stop event fields](../../../../src/admin/route-stop-event-fields.tsx) |
| Sources, validation and release | Correct evidence at the relevant field and preserve the existing locator. Preview working and saved changes privately. Review the exact revision and its affected records before a separately authorized publication. [Draft controls](../../../../src/admin/use-admin-draft.ts) · [Review comparison](../../../../src/admin/review-comparison.tsx) |

## Scope limits and handoff

- All characters, relationships, events, dates and route geometry in the recovery fixture are demonstrative. The terrain is genuine. Speaker, witness, route and source evidence are linked within the fixture. Catalogue migration, historical research and publication require their own scope.
- The Admin card demonstrates one private event correction, a missing locator, media fallback, preview scopes and simulated approval. Claim, spatial, route, and publication editor workflows are traced in the table for owner review. Their full editors were outside the interactive demo.
- The default Natural Earth II terrain, stop animation and graph run in Chromium. Live reference-tile behavior, physical phones, iOS Safari, Firefox, screen readers, production offline behavior, and large genealogy performance are unverified. Field Home’s map card is a terrain preview linking to the working Atlas.
- The benchmark audit still documents broader legacy catalogue coverage, chronology settings, archival basemap and the product offline citation issue. This checkpoint demonstrates recovery on isolated examples.
- [Browser evidence and command results](../../../evidence/product-reimagining/UX-01/recovery-checkpoint-a/INDEX.md) · [Original parity criteria](FUNCTIONAL_PARITY_MATRIX.md) · [Functional audit](AUDIT_REVIEW.md)

**Suggested owner PR title** — UX-01 recovery · Two interactive visual directions.

The review scope is the isolated runner, its typed fixture and browser checks, matched screenshots, and the UX-01 decision and progress records. Stopping the loopback runner closes the review environment. The owner controls any PR and its acceptance. Checkpoint A records Green with the requested Atlas landing. PR acceptance and UX-02 authorization are separate decisions.

