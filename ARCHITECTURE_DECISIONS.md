# Architecture decisions

| Decision | Rationale |
| --- | --- |
| Independent Studio repository and build | Explorer provides version and tooling conventions. Studio has its own npm lockfile, local fonts, tests and entry points. Integration requires separate approval. |
| Use the verified patch releases | Node 26.13.1 and React 19.3.1 implement the blueprint's version series and match Explorer. See the [exact dependency audit](docs/dependency-audit.md). |
| Render the initial shells on the server | Both routes require only navigation and an empty state. The client boundary handles errors. MapLibre, state stores and query providers can enter the runtime when a phase needs them. |
| Keep canonical facts separate from presentation | Future UI consumes typed repositories. Store WGS 84 longitude/latitude independently of raster selection. Phase 00 reserves folders and keeps the dataset empty. |
| Keep deployed previews read-only | Future editing uses the blueprint's local-only, validated, revision-checked file adapter with atomic writes and backups. Hosting a writable service requires separate authorization. |
| Keep source artwork local | Inventory the supplied Natural Earth I source under its own name. The approved Natural Earth II requirement and outstanding source decision are recorded in the [issue register](docs/issues.md). |
| Keep the detailed progress log local | The user chose to preserve the ignore rule and track a concise verification report with the PR. |

Approved architectural deviations in Phase 00: none.

## Phase 01 — Regional terrain proof

Use the approved large Natural Earth II with Shaded Relief, Water, and Drainages, identified by its archive checksum. Process it offline to regional, 256 px, lossless WebP tiles at XYZ zooms 3–6. Use XYZ for the Phase 02 local basemap and retain the PMTiles proof as a single-file hosting option. The [geospatial pipeline](docs/geospatial-pipeline.md) records the source, reproduction steps, and measurements.

## Phase 02 — Dual basemap

Use one MapLibre instance with a persistent neutral layer and selection marker. Replace only the active raster on a mode switch and observe its request outcomes so missing tiles can be reported independently of the overlays. The map camera uses one regional center limit and zoom range. Historical zooms above camera zoom 5 enlarge the z6 imagery and show a resolution notice.

The `predev` and `prebuild` scripts copy the pinned MapLibre module worker into the ignored public vendor directory. The map uses that versioned same-origin URL so the worker loads in the bundled Next.js application.

The owner approved OpenStreetMap Standard for interactive Studio use. The browser requests visible tiles directly with normal browser caching and referrer behavior. This is a best-effort service. Automated checks intercept its requests, and the open workspace can fall back to a neutral base and the local reference search. [Tile usage policy](https://operations.osmfoundation.org/policies/tiles/) · [Attribution and license](https://www.openstreetmap.org/copyright)

## Phase 03 — JSON contracts and local snapshots

Strict record definitions generate TypeScript types and JSON Schema. The data command also validates relationships and geometry. The seed contains verified basemap configuration and citations. Local changes go to immutable workspace generations, with one atomic active-pointer replacement per commit. The previous committed generations provide rollback history. Deployed reads use the bundled seed. [Data contracts](docs/data-contracts.md) · [Workspace instructions](docs/security-and-deployment.md)

## Phase 05 — Map appearance

Use MapLibre raster paint and a whole-map tint layer with the existing tile sources. Store styles and their defaults in the local JSON workspace. Admin label previews use approximate raster alignment points and never write those points to historical collections. Public views resolve raster defaults from the published snapshot.

The owner deferred separate sea coloring. The final acceptance step for sea-only tint still requires a sourced water layer and coastline alignment verification.

## Phase 06 — Offline reference search

The admin search consumes `PlaceSearchProvider` and provider-neutral candidates through `src/services/places/client.ts`. One bundled catalog serves the initial search. Its names and aliases are normalized and indexed on first use, then filtered and ranked locally. Catalog extensions can add records and source metadata without changing the UI or the historical JSON contract. A future configuration can compose an online fallback at the same entry point.

GeoNames supplies modern city and mountain points. The approved Wikidata entries supply independent points for Cave of Thawr and Quba Mosque. The editor records their citations on the modern reference and preserves a separate workflow for historical geometry. All local edits use the existing version 1 draft API. [Catalog documentation](docs/admin-user-guide.md#offline-catalog)

## Phase 09 — Shared route legs

Store reusable legs and their waypoint order in an independent collection. Journey segments retain their own IDs, direction, and citations for using the leg. A shared-leg edit lists affected journey and character IDs and commits through the existing revision-checked batch. Older version 1 snapshots load with an empty reusable-leg collection. [Data contracts](docs/data-contracts.md#route-authoring-and-shared-geometry)

## Phase 12 — Local editorial decisions

Local workspace generations store review decisions alongside the saved draft and publication. The write lock and workspace revision protect review, publication and recovery. Dataset exports retain the version 1 record contract. Source evidence stays on historical records, while the generation history retains local reviewer names, decisions and reasons. [Editorial contracts](docs/data-contracts.md#editorial-decisions-and-research-gaps)

## Phase 13 — Public offline cache

The production public page prepares a release-specific cache with its document, published seed, required public assets and viewed Natural Earth tiles. A new cache becomes eligible after the required shell and history resources have been stored. The worker retains the latest usable prior release during an update. Online navigation and published reads use the network first. Browser caching remains provider-controlled for OpenStreetMap Standard, and local editing stays on the revision-checked JSON workspace. [Deployment and asset preparation](docs/geospatial-pipeline.md)
