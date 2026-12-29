# UX-03 · Adaptive Home and search

**Manual review packet · Phase verification blocked by UX-03-V04.** The owner approved Green 0.1, Dataset v7 contract 1.0 and the Mini Genealogy supplement. The named release execution aborted at the first candidate generation write because Node permission mode disabled the mandatory `fsync`. The disposable store had zero committed generations. The receipt and preparation scope are in [the sandbox record](SANDBOX_RELEASE.md).

## Application changes

| Route or entry | Implementation |
| --- | --- |
| `/`, `/#path=<id>&step=<id>` | The existing Atlas canvas hosts ordered Home placements and guided steps. Entries resolve from the published revision. Direct links and in-tab Back retain record and map context. A guide opens eligible playback in the same Atlas with an explicit visitor action. [Atlas workspace](../../../src/public/public-map-workspace.tsx) · [Fragments](../../../src/public/atlas-links.ts) |
| `/#character=<id>`, `/#family=<id>` | The profile and family view have a native compact disclosure. It follows at most three documented, individually cited paternal links, stops at missing or competing evidence, and returns focus after the full tree or citation. [Domain projection](../../../src/domain/genealogy.ts) · [Disclosure](../../../src/shared/mini-genealogy.tsx) |
| `/admin` → مختارات الأطلس | Edit and reorder placements and steps, select targets, set Arabic and optional English copy, attach evidence, and choose icons or eligible images. Compare working, saved, exact review and published views. Use the existing change queue for saves, decisions, publication and restores. [Curation editor](../../../src/admin/home-curation-editor.tsx) · [Media rights editor](../../../src/admin/catalog-fields.tsx) · [Review UI](../../../src/admin/editorial-panel.tsx) |
| `/api/studio-data` | Negotiate dataset version, enforce the generation writer floor, preserve exact legacy snapshots and provide a validated read-only public projection to legacy readers. Curation release depends on exact target and rights revisions. [HTTP](../../../src/services/studio/http.ts) · [Workspace](../../../src/services/studio/workspace.ts) · [v7 schema](../../studio-data-v7.schema.json) |
| Public offline preparation | Warm the Region List and Route Directory chunks before claiming offline readiness. Mark cached public snapshot responses as offline so Home imagery falls back to icons. [Preload](../../../src/public/offline-map-status.tsx) · [Worker](../../../scripts/studio-offline-worker.js) |

The existing packaged dataset remains v1. Historical claims, coordinates, IDs and artwork sources come from the existing catalog. The new populated curation and ancestry used in end-to-end checks are synthetic fixtures. The six historical anchors and open research gaps remain recorded in the [research register](HISTORICAL_EVIDENCE.md).

## Verification and open gates

| Phase condition | Status and evidence |
| --- | --- |
| V01 · Discovery behavior | Production bundle exercised at six widths. Search, direct links, validated continuation, recovery from blocked storage and held terrain, curated steps and return focus were exercised. [Browser evidence](../../evidence/product-reimagining/UX-03/v7/INDEX.md) |
| V02 · Functional demonstration | Main-app Atlas and Admin were exercised with a compiled JSON workspace in a disposable directory. Editing changed the saved draft without changing the published head. The public and Admin previews used the same curation projection. [Browser evidence](../../evidence/product-reimagining/UX-03/v7/INDEX.md) |
| V03 · Visual evidence | Production captures and prior reference pairs are indexed for desktop, tablet and four phone viewports. Browser touch, keyboard and reduced motion are covered. Physical devices and manual screen-reader checks remain unverified. [Visual comparison](../../evidence/product-reimagining/UX-03/v7/INDEX.md) |
| V04 · Editorial evidence | JSON and in-memory transports cover private edit, stale save and published-reader isolation. The disposable release stopped before v7 activation. Positive mixed release, readback, the activation race and both restores remain blocked. [Sandbox record](SANDBOX_RELEASE.md) |
| Build and standard gates | Pinned Node 26.13.1 and npm 11.20.0. Automated tests, data validation, typecheck and production build passed. Scoped lint passed. Repository-wide lint reports existing unused variables in UX-01 files. [Commands and receipts](../../evidence/product-reimagining/UX-03/v7/INDEX.md) |

| Adapter case | Observed coverage |
| --- | --- |
| AC01–05 | Shared projection and scope, validated read model, aliases and search, snapshot revision and stale draft cases. The two transports exercised the same edit, readback and conflict sequence. The browser exercised real file-backed private save via the typed HTTP editor. |
| AC06–07 | v1–v7 round trips, malformed version declarations, invalid input and older writer pre-body refusal in a v7 private test fixture. |
| AC08–10 | Local proposal export, strict legacy public projection and old private read refusal, ordered conflict comparison, and denied media. Explicitly approved Home images use a fresh online fetch; the offline path uses an icon. |
| AC11 | Published isolation and denial cases passed on fixtures. Positive activation, release and recovery sequence blocked as recorded in V04. |

Formal network and CPU budgets, cold offline without preparation, and manual assistive-technology checks remain unverified. Terrain attribution and camera continuity were checked in the existing real-map flows. Positive release acceptance remains open regardless of the visual and unit results.

## Skills and review

- `ui-design-system`, `admin-ux`, `public-explorer-ux`, `map-ux`, and `ux-testing` guided the shared Arabic controls, full map, native disclosure, phone forms and focus, real browser captures and isolated verification.
- `genealogy-modeling` and `historical-research-and-citations` guided the paternal projection, source and locator checks, and preservation of unverified or disputed claims.
- `historical-media-iconography`, `editorial-integrity`, `integration-testing`, and `integration-architecture` guided the image fallback, split reader and editor ports, writer negotiation, revision checks and isolated release preflight.
- The owner-requested Gemini Helium design review informed the native disclosure, full-width mobile action, preview panes, stable row IDs and focus return. Playwright 1.63.0 and Chromium 151.0.7922.34 generated the browser evidence. The production build used the already pinned MapLibre renderer and local typography.

## Manual PR notes

Suggested title **UX-03 · Adaptive Home and search**. Review the application and contract changes in `src/domain`, `src/services/studio`, `src/app/api/studio-data`, `src/public`, `src/shared` and `src/admin`. The offline preloader and worker, generated v7 schema, regression harnesses, tests and this phase’s evidence belong in the same review.

To inspect the feature locally, run the read-only browser or private-draft fixture walkthrough in the [verification index](../../evidence/product-reimagining/UX-03/v7/INDEX.md). The failed rehearsal directory has no active pointer or generation to restore. Any future code rollback against an activated workspace must retain a v7-capable writer or use a proven separate legacy snapshot. [Recovery contract](../../security-and-deployment.md#v7-generation-format-and-writer-compatibility)

**UX-03-A03 and H01 readiness are blocked.** No PR reference or acceptance has been supplied. UX-04 entry remains gated on explicit owner confirmation of UX-03 PR acceptance.
