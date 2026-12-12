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
| [Public workspace](../../src/map/public-map-workspace.tsx) → general client transport | Give public composition a published-reader interface with no kind parameter, generic request or mutation surface. The local route independently enforces visibility. | Public graph reaches no command adapter. A draft request from deployed mode fails and a public query still returns published data. |

No direct map→Admin or domain→presentation imports were found. Four imports from domain modules reach the pure geometry validator. Preserve that direction. Two additional extraction costs need behavioral tests: Admin's shell owns pane state, draft session selection and map editing handoffs, and the workspace class currently orchestrates file persistence and domain publication policy. Extract a narrow port at each caller before moving either responsibility.

## Executable baseline and future enforcement

Run from the Studio root with the pinned Node runtime:

```text
node docs/platform-integration/verification/check-boundaries.cjs
node docs/platform-integration/verification/check-boundaries.cjs --strict
```

The first command rejects newly detected forbidden edges. The second rejects outstanding baseline edges too. The observed strict result is eight. Four disposable negative cases also triggered the expected failures for an Admin→public dynamic import, a map→Admin re-export, a domain→UI type-only import and a computed dynamic import needing review. The probe parses static imports, type imports, re-exports and literal dynamic imports, including relative and @/ paths. Computed dynamic imports require inspection. It measures direct dependencies under src. CommonJS, CSS, generated bundles, indirect paths and runtime data flow need separate coverage.

For INT-01, classify modules by the matrix and add transitive reachability tests from each entry point. A negative fixture for each forbidden direction, including lazy imports and type-only leaks, must fail the check. Allow-list existing edges by source and target only while the owning task removes them. Include an isolated Admin mount with a fake revision reader, a public mount with only a published reader, and bundle inspection for public→Admin chunks. At INT-10, demand zero forbidden edges and zero unexplained exceptions. Exercise shared GIS, editor actions, access denial and recovery through injected adapters.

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
