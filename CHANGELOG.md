# Changelog

## Phase 13 — Performance, Offline Strategy, UX and Accessibility Polish

- Control regions, labels, locations, routes, character markers and illustrative overlays independently. Browse crowded points through cluster expansion and a paginated chooser.
- Collapse and reopen the journey story during playback, distinguish active traces and stopped markers, and keep camera follow responsive to user navigation.
- Edit long RTL forms in sections with persistent actions, saved editorial states and field-level validation links.
- Reopen the production public map offline after preparing the published snapshot and viewed Natural Earth terrain. Map data and stable IDs are preserved.

## Phase 12 — Editorial Workflow, Validation and Dataset Maintenance

- Review saved record revisions with source checklists, approval and rejection reasons before local publication.
- Compare geometry and appearance, preview duplicate-location merges and bulk route visibility, and import, export or restore saved datasets.
- Browse gaps in coverage, dates and citations. The bundled Hijrah sample now includes the two cited Medina associations.

## Phase 07 — Historical Regions, Names, and Time-Sensitive Borders

- Added historical region editing, cited alternate names, polygon ring editing, and single-region draft restoration.
- Added combined era and Hijri/Gregorian year filtering, evidence-aware boundaries, and a sourced label-only Hijaz record.
- Extended local publication, preview, and rollback to region changes using the existing version 1 JSON workflow.

## Phase 06A — Public Location Rendering and Label Customization

- Display published historical sites, labels, uncertainty and citations on the public map, with filtering and keyboard-accessible discovery.
- Style markers and bilingual labels for all sites, a category or an individual location. Compare live edits, saved drafts and published appearance.
- Publish validated location releases through the local JSON workspace and restore the preceding publication while retaining the draft.

## Phase 06 — Location Editor and Reference Geocoding

- Search and inspect attributed modern reference points from the offline place catalog.
- Create and edit historical points, polygons, uncertainty, and evidence through the local draft workflow.
- Browse overlapping sites and review duplicate candidates and their references before making changes.

## Phase 05 — Map Appearance and Label Style Studio

- Live raster adjustments and whole-map tint for both basemaps, with presets and reusable variations.
- Arabic and English label-style previews with zoom and collision checks.
- Per-basemap defaults, snapshot comparison and revision-checked local publication for appearance.

## Phase 04 — Admin shell, navigation and workspaces

- Browse the Arabic RTL workspace in desktop panels or mobile sheets while the map stays mounted.
- Search records, inspect evidence, and edit basemap labels through a local draft, diff, and publish workflow.
- Review stale changes, undo temporary map pin placement, and download a validated proposal from the deployed preview.

## Phase 03 — JSON domain models and local persistence

- Validate all 20 versioned Studio collections, with field errors for invalid geometry, dates and references.
- Read typed draft and published snapshots and save revision-checked changes through the loopback editor.
- Preview imports, export deterministic JSON, and recover earlier drafts from local generation history.

## Phase 02 — MapLibre foundation and dual basemap

- Open verified Natural Earth II terrain in the Arabic map workspace and switch to OpenStreetMap without moving the camera or selection.
- Copy WGS 84 coordinates, search approximate reference points locally, and recover from unavailable tile backgrounds.
- Stage the verified Phase 01 XYZ tiles with `npm run stage:terrain`.

## Phase 01 — Geospatial asset forensics and basemap proof

- Documented the approved Natural Earth II source, geographic bounds, and native resolution.
- Added a reproducible regional tile pipeline and local XYZ and PMTiles comparisons.
- Recorded the user-owned Git and GitHub workflow and the next-phase acceptance gate.

## Phase 00 — Repository initialization

- Established independent Node, npm, Next.js, React, TypeScript and Tailwind pins, with a reproducible lockfile.
- Added Arabic RTL map and administration shells, local font assets, errors-only feedback, and baseline checks.
- Documented the original asset, source discrepancy, architecture, and manual verification workflow.
