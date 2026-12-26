# Admin extraction contract

Keep one Admin at /admin. The first useful extraction is a boundary around its dependencies. Physical deployment is a later owner decision. The existing map shelf contains both shared renderers and public navigation. Folder names alone would misclassify valid reuse.

## Proposed module dependency matrix

Rows import the columns marked ✓. A dash forbids a direct import. Within-module imports are allowed. Contracts (C) include historical value types and application ports. Domain (D) includes pure GIS validation. Application (U) includes shared query, editorial and publication use cases. Persistence (I) implements ports. G is shared GIS/rendering/playback presentation, DS is the design system, A is Admin use cases/session, AU is Admin UI, P is public queries/navigation, and PU is public UI. The composition root wires concrete adapters to ports. Each surface gets only the operations it needs.

| Importer ↓ / target → | C | D | U | I | G | DS | A | AU | P | PU |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C contracts | ✓ | — | — | — | — | — | — | — | — | — |
| D domain | ✓ | ✓ | — | — | — | — | — | — | — | — |
| U shared use cases | ✓ | ✓ | ✓ | — | — | — | — | — | — | — |
| I adapters | ✓ | ✓ | ✓ | ✓ | — | — | — | — | — | — |
| G shared GIS | ✓ | ✓ | — | — | ✓ | ✓ | — | — | — | — |
| DS design system | — | — | — | — | — | ✓ | — | — | — | — |
| A Admin application | ✓ | ✓ | ✓ | — | — | — | ✓ | — | — | — |
| AU Admin UI | ✓ | ✓ | — | — | ✓ | ✓ | ✓ | ✓ | — | — |
| P public application | ✓ | ✓ | ✓ | — | — | — | — | — | ✓ | — |
| PU public UI | ✓ | ✓ | — | — | ✓ | ✓ | — | — | ✓ | ✓ |
| Route composition | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

Same source file can currently embody multiple roles. Assign ownership by actual exports and callers. Domain types can remain with pure domain definitions until a real dependency requires a smaller contract. A composition import of both UI entry points is appropriate only when composing the relevant routes. Public bundle and runtime tests must prove Admin capabilities cannot be reached.

## Baseline and remediation

The parser scanned 124 Studio TypeScript/TSX modules. Of 19 direct Admin→map imports, six reach mixed or public presentation. The other thirteen refer to viewport controls, configuration, feature construction, formatting or playback suitable for explicit shared ownership. Two additional edges expose composition problems.

| Existing importer and dependency | Target treatment | Exit evidence |
| --- | --- | --- |
| [Admin shell](../../src/admin/admin-shell.tsx) → region-browser and lazy region-details | Extract the region controls and list used by both into pure shared views; pass region choices and callbacks. Public region navigation stays in its screen. | Same region selected in editor and atlas; Admin builds without public region entry points. |
| [Admin journey preview](../../src/admin/use-admin-journey.tsx) → journey-controls, timeline-controls, history-browser and journey-story | Share transport controls, cited event card and story renderer with explicit view models. Admin supplies preview scope and edit links. Public supplies visitor navigation and focus return. | Working/saved/published journeys render from supplied revisions. An isolated Admin test mounts without public page state. |
| [Map workspace](../../src/map/map-workspace.tsx) → load-public-panels | Move public directory loading to the public caller and inject rendered panels or callbacks into the viewport. Keep map lifecycle and hit testing shared. | No public panel chunk required by the neutral viewport. Both surfaces retain coincident-point selection, focus and attribution. |
| [Public workspace](../../src/public/public-map-workspace.tsx) → general client transport | Give public composition a published-reader interface with no kind parameter, generic request or mutation surface. The local route independently enforces visibility. | Public graph reaches no command adapter. A draft request from deployed mode fails and a public query still returns published data. |

No direct map→Admin or domain→presentation imports were found. Four imports from domain modules reach the pure geometry validator. Preserve that direction. Two additional extraction costs need behavioral tests: Admin's shell owns pane state, draft session selection and map editing handoffs, and the workspace class currently orchestrates file persistence and domain publication policy. Extract a narrow port at each caller before moving either responsibility.

## Executable baseline and future enforcement

Run from the Studio root with the pinned Node runtime:

```text
node docs/platform-integration/verification/check-boundaries.cjs
node docs/platform-integration/verification/check-boundaries.cjs --strict
```

The first command rejects newly detected forbidden edges. The second rejects outstanding baseline edges too. INT-00 measured eight direct findings. INT-01 reports zero direct findings and zero forbidden chains from the two route entry points and domain modules. The probe parses static imports, type imports, re-exports and literal dynamic imports, including relative and @/ paths. Computed dynamic imports require inspection. Browser and production asset checks cover runtime data flow and generated chunks. [INT-01 verification](INT-01-REVIEW.md)

Atlas composition and visitor panels live in `src/public`. Shared map views live in `src/map` and take inputs and callbacks from their callers. Admin composes its editor client at its own entry point. Run the [import fixtures](verification/check-boundaries.test.cjs) when extending the rules. At INT-10, demand zero forbidden edges and zero unexplained exceptions. Exercise shared GIS, editor actions, access denial and recovery through injected adapters.

## INT-10 ownership audit

| Dependency | Owner and extraction requirement |
| --- | --- |
| App shell, CSS and fonts | The Next layout supplies Arabic RTL, the global stylesheet and locally bundled IBM Plex Sans Arabic. Both routes load the MapLibre and workspace styles. `/admin` loads the Admin stylesheet. Preserve load order, Tailwind source paths and the font's SIL Open Font License when moving a composition root. [Asset inventory](../asset-inventory.md) |
| GIS, workers and attribution | Both surfaces use `MapWorkspace`, the pinned MapLibre renderer and the staged BSD-3-Clause MapLibre worker. Keep WGS 84 longitude/latitude, terrain bounds and the versioned XYZ path together with the shared renderer. Preserve Natural Earth credit and the OpenStreetMap link and interactive usage limits. The Atlas owns registration of the release-specific offline worker and requires the existing scope and cache headers. [GIS staging and usage](../geospatial-pipeline.md) |
| Admin commands and history | `AdminEntry` owns the editor adapter. Regions now requests a historical draft through `StudioEditorPort.readDraftRevision`, alongside the existing current snapshots, commands and exports. The adapter delegates to the existing revision GET. Admin owns query cache, unsaved forms, review decisions and recovery controls. |
| Published content | `MapShell` supplies `PublishedReader`. Its result is the published revision and validated dataset. Atlas owns search, navigation, timeline state and the optional loopback journey demonstration. |
| Source and runtime checks | The strict import probe traces the route pages, their shared App Router wrappers, static imports, re-exports, type references and lazy imports. It rejects computed lazy imports and direct Admin editor transport imports. Build manifests, request traces and browser-mounted fixtures exercise the runtime boundary. |

## Composition cutover rehearsal

1. The application integrator would inventory and move the Admin composition root with its existing shell, CSS order and injected `StudioEditorPort`. Ship the same dependency pins and shared map and evidence components. Verify the versioned font, worker and tile paths on the destination origin before changing navigation.
2. The editorial workspace maintainer would verify access to the same revision-aware authority from the destination, including draft history, conflict handling, review, publication and both restore operations. Rehearse against a disposable workspace and match the starting publication and restored content digests. The deployment owner would need a separately approved authenticated service and durable storage before enabling remote writes.
3. For a future authorized cutover, retain the old entry wiring until the isolated and ordinary browser receipts agree. If a route, asset or adapter check fails, revert the composition wiring and route selection. Recovering data remains an explicit draft or publication restore under the existing review rules.

## Eventual extraction · proposed sequence

```mermaid
flowchart LR
  Now[One Next app and two route compositions] --> Ports[Isolate UI and application ports]
  Ports --> Harness[Run Admin against test adapters]
  Harness --> Choice{Separate deployment approved}
  Choice --> Sibling[Sibling Next Admin consumes shared modules]
  Sibling --> API[Authenticated revision-aware service when approved]
  Choice --> Keep[Continue in one deployment]
```

| Option | Ownership, cost and migration implications |
| --- | --- |
| Current modular monolith · recommended | One release, one contract version, one renderer and one local workspace. Lowest operating cost. Requires import discipline, isolated tests and explicit wiring. |
| Sibling Next app or workspace package · possible later | Independent build and routing, shared versioned contracts and map assets, explicit CSS/font/worker ownership. Moderate packaging, CI, integration and deployment cost. A package by itself does not supply secure multi-user persistence. |
| Separately deployed Admin with authenticated API · conditional | Strong deployment and role separation. Highest cost for identity, server authorization, audit, durable transactions, API compatibility, observability and independent rollback. Fund after owner approval and operational ownership. |

At a future extraction decision, first reproduce Admin with a disposable adapter and published reader, inventory shared CSS/fonts/worker/tile licenses and measure bundle/build costs. Define version compatibility and contract tests, then move a single entry point behind the approved adapter. Verify editorial history and snapshot parity before any cutover. Revert the route composition on failure. [Deployment prerequisites](SECURITY_AND_DEPLOYMENT.md)
