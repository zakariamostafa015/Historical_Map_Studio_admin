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
