# Platform architecture

## Current · verified in both repositories

```mermaid
flowchart LR
  XA[Explorer pages and overlays] --> XS[History services and mock loaders]
  XS --> XJ[Explorer JSON]
  XA --> XG[Genealogy and comparison projections]
  XA --> XT[Explorer timeline and map stores]
  P[Studio public atlas] --> T[Studio snapshot transport]
  A[Studio Admin] --> C[Studio client and editing sessions]
  A --> M[Map workspace and presentation modules]
  P --> M
  C --> H[Studio HTTP handler]
  T --> H
  H --> S[Validated packaged seed]
  H --> W[Loopback workspace generations]
  W --> V[Domain validation and publication guards]
```

The handler selects the packaged published seed in deployed read-only mode. A configured loopback editor can read its workspace's draft and published snapshots. Client-side working changes are a third, unsaved state. The owner retains one editorial authority throughout the proposed program. [HTTP adapter](../../src/services/studio/http.ts) · [workspace](../../src/services/studio/workspace.ts)

## Target · proposal for the existing Next application

```mermaid
flowchart TB
  R[App Router composition] --> P[Public screens]
  R --> A[Admin screens]
  P --> Q[Published queries]
  A --> U[Admin use cases and previews]
  U --> E[Validation review and publication]
  U --> I[Workspace reader and command ports]
  Q --> O[Published snapshot reader port]
  E --> D[Historical domain]
  Q --> D
  U --> D
  F[JSON and HTTP adapters] -. implement .-> I
  F -. implement .-> O
  P --> M[Shared GIS and design system]
  A --> M
  M --> D
```

Compose adapters at the route or service factory. The dependency rules concern logical ownership. Directories can stay in place until an approved change needs a seam. Share pure date, geometry, graph and evidence rules and presentation-only primitives. Let the two application surfaces own navigation, selection and session lifetime. [Permitted dependency matrix](ADMIN_EXTRACTION.md)

| Interface or use case | Existing asset | Proposed minimum change and owner |
| --- | --- | --- |
| Historical record queries | Typed list/getById repositories take a snapshot kind. Public map reads a published snapshot through a general transport. | Expose a published-only reader and projected profile, graph and comparison queries. Memoize within a snapshot revision and selection. Public application owns query composition. |
| Draft commands and validation | StudioOperation, base and record revisions, semantic validator, workspace save and form issues | Extend the same command and issue paths for claim/group changes. Domain owns semantic checks. Admin use cases translate issues into field links. |
| Evidence | Citation fields, evidence use index, source replacement and evidence browser | Add relationship and biography anchor paths to evidence usage and reverse references, including deletions. |
| Editorial and snapshots | Review targets name collection, ID, revision and edit/delete kind. Restore and publication are distinct operations. | Extend review scope and release evidence for new collections. Keep decisions private to the local workspace. |
| GIS editing and preview | MapWorkspace, map controls, route builder, Admin journey preview | Share rendering and explicit interaction callbacks. Inject preview data and mode. Keep draft lifecycle and public directory actions at the callers. |
| Import/export and persistence | Validated versioned envelope, fingerprint, revision-checked apply, generation-backed adapter | Add a reviewed mapping plan and coverage report as migration inputs. Wrap current persistence behind narrow readers and commands. Do not introduce another storage engine. |

## Snapshot to screen · proposal

```mermaid
flowchart LR
  Pub[Published revision] --> Read[Read-only record queries]
  Read --> Links[Evidence and relationship projections]
  Links --> UI[Profile tree comparison and atlas]
  Work[Working form] --> Prev[Explicit preview dataset]
  Saved[Saved draft revision] --> Prev
  Pub --> Prev
  Prev --> Render[Same projection and shared renderer]
```

A URL or selected year describes exploration context. A working preview value is supplied by the Admin session. Each query result carries its source revision so old indexes cannot survive publication. [Public UX](PUBLIC_EXPLORER.md) · [editorial integration](EDITORIAL_INTEGRATION.md)
