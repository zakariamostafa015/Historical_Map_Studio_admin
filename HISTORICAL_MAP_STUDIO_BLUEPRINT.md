# Historical Map Studio — Complete Implementation Blueprint

**Document version:** 1.0  
**Date:** 22 November 2026  
**Project:** Standalone historical cartography, location, route, and animated storytelling editor  
**Implementation:** Admin-first, JSON-first, no production database or external backend in this initiative  
**Integration destination:** Islamic History Explorer (separate repository)  
**Roadmap:** 16 sequential phases (00–06, 06A, 07–14), each with its own manual PR and acceptance gate

> **Read this entire blueprint before making any changes. Begin with Phase 00. Stop at each manual PR handoff. The user's confirmation that they accepted the phase's PR authorizes the next phase.**

## 1. Vision and non-negotiable outcomes

Create a standalone Arabic RTL map studio where an editor can prepare accurate geographic reference points, historically qualified names and regions, dated events and character itineraries, and educational journey animations. The visitor-facing map must be uncluttered, visually calm, and dominated by a Natural Earth II terrain basemap. The administrator should be able to switch to a modern geographic reference view to find coordinates, then return to the historical presentation without any positional shift.

The primary user flow is: search for the modern geographic reference for Mecca, review the historical location and source, store a precise or approximate point; independently add Cave of Thawr; construct a documented or clearly labeled illustrative route **between these two distinct locations** using editable intermediate vertices; link a character, historical event, and evidence; preview the animation and its narrative cards; publish an export that the Islamic History Explorer can consume. Being within the same modern city is **not** a reason to omit a leg of a journey. Equally, a visit/event does **not** justify inventing movement where the sources do not establish movement.

**Core principles**

1. Treat basemap imagery, coordinates, historical assertions, labels, route geometry, and playback presentation as separate concepts.
2. Keep all canonical positions in WGS 84 longitude/latitude, serialized as `[longitude, latitude]` in GeoJSON. Never store canvas pixels as canonical locations.
3. Modern references may help locate a present-day feature; they do not establish a historical route or an ancient administrative boundary.
4. Distinguish `documented`, `approximate`, `disputed`, `illustrative`, and `unknown`, with clear UI labels, evidence and editorial review.
5. No fabricated exact dates, precise positions, routes, participant roles, or place boundaries. Illustrative traces are optional educational presentations and must never masquerade as sourced journeys.
6. Preserve source provenance, date precision, uncertainty, record revision, authorship, and review status.
7. Preserve original raster assets and historical source records; derived previews, tiles and exports are reproducible and versioned.
8. Support future API and database substitution without rewriting the map widgets or form components.
9. Never auto-route through Google/OSM roads to simulate a seventh-century journey.
10. The standalone project must not mutate the existing Islamic History Explorer repository; integration is a separate, approved step.

## 2. Explicit scope

### In this project

- Standalone Next.js frontend with an editor dashboard and public/preview experience.
- Local canonical JSON collections, typed read/write service boundaries, validation, migration/versioning, drafts and export/import.
- Local development-only persistence (see security contract below).
- Natural Earth II terrain ingestion, extent selection, tile generation, performance and georeferencing checks.
- Separate historical and editor-reference basemaps, synchronized geographic camera, and safe fallback.
- Historical region, map styling, label, city, landmark, event, character, route and source administration.
- Manual route vertex editing, route segmentation, uncertain geometry and documented-stop-only alternatives.
- Animation and synchronized historical storytelling for multiple characters and annual chronology.
- Preview, validation, quality assurance, source audit, and interoperability exports.

### Not in this initiative

- Production SQL database, identity provider, multi-tenant hosting or full production backend.
- Bulk automatically generated historical journeys or unsourced historical content.
- Replacing the main Islamic History Explorer UI or migrating its production data without a separately approved change.
- Pretending a low-resolution overview raster has detailed terrain at unlimited zoom.
- Uncontrolled public browser writes to JSON on a deployed server.

## 3. Pinned technology baseline

Match the **supplied Islamic History Explorer blueprint**. These are project pins, **not** claims about release availability; validate registry compatibility during Phase 00 and ask before any deviation.

| Technology | Pinned baseline | Purpose |
|---|---|---|
| Node.js | 26 LTS | Local tools/runtime |
| Next.js | 16.4.6 | UI and development-only local editing adapter |
| React | 19.3 | UI |
| TypeScript | Stable version compatible with the pinned framework | Types |
| Tailwind CSS | 4.3.5 | CSS/design tokens |
| MapLibre GL JS | 6.18.0 | Map renderer and geographic layers |
| @xyflow/react | 12.12.1 | **Do not install by default**; original app compatibility only, not needed for the map MVP |
| Zustand | 5.1.0 | Shared editor, selection and playback state |
| TanStack Query | 5.107.1 | Typed data loading/mutations |
| Tiptap | 3.34.0 | Sourced event/story rich text, only when its phase needs it |
| Lucide React | 1.74.0 | Icons |

Use the original app's exact lint/test formatting and package-manager conventions where applicable. Lock all installed versions. Geospatial build tools (GDAL, PMTiles tooling) are **build-time tools** and must have separately documented, reproducible versions; do not invent fixed versions without checking the actual environment. Prefer CLI preprocessing over bundling huge raster libraries in the browser. Do not add an editor drawing dependency until a targeted proof of need and approval.

## 4. Architecture

```text
Original Natural Earth II TIFF + georeference
               │  offline, repeatable pipeline
               ▼
      verified regional raster source
               │  tile pyramid and packaging
               ▼
       PMTiles or XYZ raster tiles ────────┐
                                          │
Canonical JSON ── typed repositories ──► MapLibre layered editor
     │                   │                │
     │                   ├─ CRUD UI       ├─ labels, points, regions
     │                   ├─ validation    ├─ routes and events
     │                   └─ drafts        └─ animation / previews
     ▼
Versioned export package ──► future Islamic History Explorer adapter
```

The `raster` source is the artwork, not the authority for site coordinates. A georeferenced basemap can be re-styled or replaced without editing the historical JSON. Dedicated overlay layers render event locations, uncertain areas, route vertices and labels. The reference map and historical map share the same camera center, zoom, bearing and selection. Geographic camera limits are set by the intended exploration region, not by a specific source image's rectangle.

### Local JSON persistence contract (critical)

**A static browser cannot safely edit JSON source files on the host.** In development, a narrow local-only Next.js route handler or equivalent trusted CLI may persist validated JSON files on disk. Restrict this write adapter to local/trusted development; enforce allowlisted collection names, path containment, atomic temp-file + rename, backups, validation, stale-revision protection and write serialization. Do not describe this local adapter as a secure public admin backend.

For deployed read-only previews: fetch versioned JSON and offer **download/export** of proposed changes instead of pretending that the files were saved on the server. If future publicly hosted multi-user editing is requested, plan a separately authorized authenticated API, audit log and database/cloud storage. The UI consumes repository interfaces so this future swap is isolated.

## 5. Canonical dataset and contracts

Create JSON files with stable IDs, schema versions and source references. Keep map appearance and geographic facts separate.

```text
data/
  schema-version.json
  maps.json                   # Natural Earth II asset profiles and extents
  map-styles.json             # colors, saturation, hillshade, layer ordering
  label-styles.json           # typography, opacity and zoom rules
  regions.json                # eras, approximate polygons, historic names
  locations.json              # named sites, point/area, modern reference
  location-names.json         # alternate scripts, names and valid periods
  characters.json             # compact IDs, names, color link to Explorer
  events.json                 # independent event records and precision
  event-participants.json     # separate event/person roles
  event-locations.json        # event/place roles and uncertainty
  routes.json                 # journeys and status, dates and evidence
  route-segments.json         # distinct legs, event/location links
  route-waypoints.json        # ordered sourced/illustrative geometry points
  person-locations.json       # independent historical associations
  route-event-links.json      # explicit route/event references
  sources.json                # bibliographic records and locators
  citations.json              # specific claims / page / narration / URL
  media.json                  # rights and usage restrictions
  editorial-reviews.json      # status, reviewer, provenance
  settings.json               # editor defaults and presentation config
```

The precise shape of each file must be written as a validated TypeScript + JSON Schema contract before content additions. The schema must include at least:

- `id`, `schemaVersion`, `createdAt`, `updatedAt`, `revision`, editorial status and source locators where applicable.
- Locations: historical display name, modern reference name, feature type, `geometry` as GeoJSON Point/Polygon or `null`, WGS84 CRS contract, coordinate provenance, uncertainty radius/area and accuracy label; distinguish modern reference centroid from historic site location.
- Regions: historical-era validity, explicitly approximated MultiPolygon/Polygon or label anchor, visibility threshold, soft border rendering and sources; absence of evidence for a fixed border must not produce a precise hard border.
- Routes: stable ID, character ID, temporal interval with source precision, provenance class, confidence, source IDs, visibility, allowed animation, and **an ordered set of segments**.
- Segments: start/end location refs, sequence, geometry `LineString | null`, ordered vertices, drawn/undrawn status, certainty and per-leg evidence. Permit a known-stop-only sequence with `geometry=null` and no connecting line.
- Events: independent ID, multilingual title/summary/full detail, source calendar, year/month/day precision or unknown/range, event category, citations and participant/location relationships; never store participant names as unvalidated comma-separated strings.
- Date policy: preserve original source dates and estimated cross-calendar overlap separately. Document year-zero handling, range boundaries and source-calendar assumptions.
- Sources/citations: bibliographic metadata, locator, URL if permitted, quote/reference text limits, media rights and last-checked notes. A citation to a broad book is not a substitute for a claim locator.
- Record relationships: avoid duplicate event objects merely because several people attended; reference a shared event by ID.
- Style defaults: text size/color/halo/opacity, min/max zoom, priority, language, collision policy, layer visibility, region fill/border, sea tint and raster color controls. Style has no authority to alter longitude/latitude.

**GeoJSON geometry order** is `[longitude, latitude]`, not `[latitude, longitude]`. Use `null` for genuinely unknown positions; never use `[0,0]` as a placeholder. Reject invalid coordinate ranges, non-finite numbers, duplicate stable IDs, broken references, impossible route geometry, disallowed source types and stale editor revisions.

## 6. Historical confidence and ethics

The application distinguishes: **documented route geometry**, **approximate reconstruction based on referenced landmarks**, **disputed alternative**, **illustrative educational connector**, and **documented stops with no path**. In Arabic UI, every illustrative route must plainly say `مسار تصوري للتوضيح، وليس طريقًا تاريخيًا موثقًا`. A progress marker represents movement along the chosen trace, **not** the person's true position at a known minute or day. Movement duration/playback speed are interface choices, not historical travel-time claims.

Never automatically transform an event in a place into a recorded journey to that place. A user can author an expressly illustrative connector, with explanation and editorial review. Retain alternate scholarly interpretations as separate proposed geometries linked to the same journey, rather than overwriting one with another.

## 7. Map and interaction design

- Desktop: an expansive edge-to-edge map canvas; compact toolbars; context-sensitive, collapsible inspector (not permanently occupied 3-column panels).
- Mobile/tablet: full map with bottom sheet inspector, accessible 44px-ish touch targets, zoom and layer controls, Arabic RTL.
- Modes: `Historical Preview`, `Editor Reference`, `Add Location`, `Edit Region`, `Edit Route`, `Journey Preview`, `Source Review`.
- Historical preview initially has **no city labels from the basemap**; all visible titles are overlays authored by this project.
- Region labels are large, low-opacity and period-aware. City labels have zoom-dependent sizes, collision handling, language variants, halos and priority; important event markers stay discernible.
- Selection, camera, current character, event, year and visible layers survive basemap switches and panel changes.
- Show coordinate cursor, coordinate-copy, locate-by-reference, zoom-to-feature, fit route and undo/redo.
- Differentiate draft/approved/published labels, inaccessible points and unlocated historical records without silently hiding them.
- Support non-motion alternative to animation, including system reduced-motion preference, keyboard traversal and textual journey step list.

## 8. Shared phase verification gate

Every implementation phase (not documentation-only phases that do not alter code) ends with:

1. Full automated unit/integration tests; focused tests for the phase's edge cases.
2. `npm test`, `npm run validate:data`, `npm run lint`, `npm run typecheck`, and `npm run build`.
3. Verify Node pinned version and lockfile reproducibility.
4. Desktop Chromium and touch-emulated 390px/320px RTL review; record keyboard/reduced-motion checks for interactive phases.
5. Verify no runtime/map worker errors, broken attribution, stale map layers or changed historical data outside approved changes.
6. Verify relevant exports are deterministic and reference integrity holds. Fail the phase if essential checks fail; mark unavailable browsers `Blocked`, not `Passed`.
7. Capture short screen recordings/screenshots, exact commands, results, limitations and remaining research gaps in `PROJECT_PROGRESS.md`.

### Per-phase reporting and PR contract

The user owns all Git and GitHub operations, including read-only checks, branching, staging, commits, pushes, and PR creation, merging, and acceptance. Agents work on local files and run local project checks. Use task IDs `P{phase}-Tnn`, verification IDs `P{phase}-Vnn`, acceptance IDs `P{phase}-Ann`, and handoff IDs `P{phase}-Hnn`. Use the phase identifier as shown in the roadmap, including `06A`. Track `Not started / In progress / Blocked / Ready for manual PR / Accepted` and tests/build status. Once validation passes, stop at the manual PR handoff. The user's confirmation of acceptance authorizes the next phase through Phase 14.

Before each verified phase handoff, extend the existing [phase guide](docs/phase-guide.md) with the new user workflows, their controls, and any limits readers need to know. Keep the guide cumulative and update earlier instructions when a workflow changes.

## 9. Detailed development roadmap

### Phase 00 — Repository Initialization and Dependency Audit

**Entry:** explicit initial authorization. No previous phase.  
**Status:** Not started | Tests: Not run | Build: Not run | Manual PR: Not created

- [ ] P00-T01 — Read this blueprint and original Explorer blueprint; record the independent repo boundary and shared package/version policy.
- [ ] P00-T02 — Verify registry availability/compatibility of pinned Node/Next/React/MapLibre/Tailwind/Zustand/TanStack versions without silently changing any pin.
- [ ] P00-T03 — Initialize Next.js TypeScript app, package lock, ESLint, test runner, RTL Arabic font and semantic theme tokens.
- [ ] P00-T04 — Set up aliases and folders: `src/map`, `src/admin`, `src/domain`, `src/services`, `src/lib/geo`, `data`, `public/maps`, `scripts`, `tests`, `docs`.
- [ ] P00-T05 — Add `.gitignore` policies for oversized original TIFFs, processing temp files and credentials; document asset ownership and licensing.
- [ ] P00-T06 — Create `PROJECT_PROGRESS.md`, `ARCHITECTURE_DECISIONS.md`, changelog, asset inventory and initial issue register.
- [ ] P00-T07 — Implement no-op map/page shells and errors-only global UI; no map migration yet.
- [ ] P00-V01 — Fresh dependency install, dev server, test/lint/typecheck/build and RTL smoke test.
- [ ] P00-A01 — Reproducible pinned baseline, documented constraints and clean checks.
- [ ] P00-H01 — Completion evidence; user manual PR + acceptance; stop before Phase 01.

### Phase 01 — Geospatial Asset Forensics and Basemap Proof

**Entry:** User confirms acceptance of the Phase 00 PR.

- [ ] P01-T01 — Inventory the official large Natural Earth II with Shaded Relief, Water, and Drainages (3.2.0). Record variant, checksum, dimensions, bands, compression, projection, georeferencing, world file, and license.
- [ ] P01-T02 — Confirm the geographic bounding box for the regional crop, covering Egypt, the Levant, Iraq, Yemen, and Oman.
- [ ] P01-T03 — Record imagery resolution at Mecca/Thawr zoom; calculate native useful max zoom and identify where detailed local DEM will later be needed.
- [ ] P01-T04 — Build deterministic GeoTIFF processing workflow (reprojection if needed, clipping by bbox, correct interpolation, alpha/nodata, color profile and pixel registration).
- [ ] P01-T05 — Generate *small representative* XYZ/WMTS test tiles in PNG, visually-lossless/high-quality WebP, and JPEG where appropriate; measure sizes and artifacts at coastlines, text-free terrain and mountains.
- [ ] P01-T06 — Create decision matrix for `XYZ directory` versus `raster PMTiles`; verify direct MapLibre access and HTTP byte-range behavior for the chosen hosting model.
- [ ] P01-T07 — Save commands/manifests/checksums and native raster master outside served assets; generated tiles are reproducible.
- [ ] P01-V01 — Pixel/shoreline side-by-side comparison, source-vs-tile coordinate check on several landmarks, downloaded bytes/requests benchmark and mobile load test.
- [ ] P01-A01 — Basemap visible without downloading master raster; georeferencing verified, acceptable visual quality and documented zoom limit.
- [ ] P01-H01 — Report exact pipeline and decision; manual PR checkpoint; stop.

### Phase 02 — MapLibre Foundation and Dual Basemap

**Entry:** Phase 01 accepted + authorization.

- [ ] P02-T01 — Add SSR-safe client map, regional extent limits, sensible initial camera and empty-state fallback.
- [ ] P02-T02 — Serve prepared Natural Earth II tiles via checked-in small sample or external static archive, not the entire raw master file.
- [ ] P02-T03 — Add `Historical` and `Reference` basemap modes; reference map uses an approved provider with documented attribution/limits, and a local search substitute if unavailable.
- [ ] P02-T04 — Preserve center/zoom/bearing and selection when switching; overlay layers must outlive background failures.
- [ ] P02-T05 — Implement map controls, coordinate readout and click-to-copy WGS84; update geographic bounds independently of source image bounds.
- [ ] P02-T06 — Provide request/error status, loading and offline fallback; no overlay should disappear due solely to failed raster fetch.
- [ ] P02-V01 — Compare known landmarks in both modes, switch repeatedly while zoomed, simulate missing tiles and test desktop/touch/keyboard.
- [ ] P02-A01 — Both map modes align, switch without jumps or lost state, and recover from unavailable backgrounds.
- [ ] P02-H01 — Manual PR checkpoint; stop.

### Phase 03 — JSON Domain Models, Validation and Local Persistence

**Entry:** Phase 02 accepted + authorization.

- [ ] P03-T01 — Define all JSON schemas/TS types in Section 5, relationship cardinality, precise coordinate and date semantics.
- [ ] P03-T02 — Implement pure validators, readable field-level errors, referential integrity, duplicate-detection and deterministic serialization.
- [ ] P03-T03 — Build async typed repositories (`MapConfig`, `Location`, `Region`, `Person`, `Event`, `Route`, `Source`, `Review`) and query adapters.
- [ ] P03-T04 — Add narrow localhost-only validated write route with path allowlist, atomic backup+replace, revision comparison, and serialized mutation; forbid arbitrary paths and public deployment writes.
- [ ] P03-T05 — Create import/export dry-run and atomic batch import; detect schema-version mismatch, conflict IDs and unsupported changes before applying.
- [ ] P03-T06 — Add draft vs published snapshots, diff preview, change log and explicit unsaved-changes guard.
- [ ] P03-T07 — Provide initial **small and clearly sourced** fixtures; don't fill unrelated history just to satisfy UI.
- [ ] P03-V01 — Invalid IDs/geometry, broken refs, concurrent saves, interrupted writes, malformed JSON, stale edits, rollback and read-only deployment tests.
- [ ] P03-A01 — Safe local JSON editing works, read-only hosting cannot silently mutate files, all contracts validated.
- [ ] P03-H01 — Manual PR checkpoint; stop.

### Phase 04 — Admin Shell, Navigation and Workspaces

**Entry:** Phase 03 accepted + authorization.

- [ ] P04-T01 — Build map-first desktop layout, compact top commands, left/right collapsible inspector, and mobile bottom sheets; default map >=75% usable area on wide screens where possible.
- [ ] P04-T02 — Build dashboard navigation for Basemaps, Styles, Locations, Regions, Characters, Events, Routes, Sources, Reviews, Preview and Exports.
- [ ] P04-T03 — Implement unified searchable entity picker, active record inspector, breadcrumbs, favorites, recently edited and draft filter.
- [ ] P04-T04 — Build reusable validated form fields, source picker, date precision inputs, text styling controls and status indicators.
- [ ] P04-T05 — Add undo/redo for in-memory map edits, save draft, discard, diff, publish, optimistic updates with rollback and toast errors.
- [ ] P04-T06 — Responsive RTL, focus management, keyboard navigation, large-click targets and onboarding tips.
- [ ] P04-V01 — Unsaved changes, navigation away, failed mutation, touch keyboard, empty datasets and no-geolocation checks.
- [ ] P04-A01 — Editor can navigate and modify a sample record confidently without losing data; map retains useful space.
- [ ] P04-H01 — Manual PR checkpoint; stop.

### Phase 05 — Map Appearance and Label Style Studio

**Entry:** Phase 04 accepted + authorization.

- [ ] P05-T01 — Style controls for raster brightness/contrast/saturation/hue/opacity and optional overlay tint, with instant preview and reset.
- [ ] P05-T02 — Make sea tint a separate vector/water overlay if per-water coloring is required; warn that a single raster cannot independently recolor sea/terrain perfectly.
- [ ] P05-T03 — Configure fonts, Arabic/English variants, labels, text halo, weight, color, size, opacity, priority, alignment and min/max zoom.
- [ ] P05-T04 — Implement label preview at several zooms and in narrow view; avoid overlap with points, maps controls and animations.
- [ ] P05-T05 — Add map style presets, duplicated style variations, local drafts, comparison before/after and versioned publish.
- [ ] P05-T06 — Keep styling changes independent of published coordinate and historical datasets.
- [ ] P05-V01 — Typography/opacity/zoom and raster contrast under two base modes; validate readable labels against varying terrain.
- [ ] P05-A01 — Admin can adjust look and feel without raster re-export or moving pins.
- [ ] P05-H01 — Manual PR checkpoint; stop.

### Phase 06 — Location Editor and Reference Geocoding

**Entry:** Phase 05 accepted + authorization.

- [ ] P06-T01 — Search an approved geographic gazetteer/provider by place name, language, aliases and category; display attribution and usage limits; do not hard-code provider dependency into historical facts.
- [ ] P06-T02 — Create `find → inspect source → preview coordinate → confirm → save` workflow for cities, caves, mountains, wells, battlefields and landmarks.
- [ ] P06-T03 — Support exact coordinate entry, map click, drag pin, optional uncertainty radius/polygon, modern centroid vs historic feature and view-source side-by-side.
- [ ] P06-T04 — Autosuggest historical names but **never** silently treat a modern city center as the exact historic settlement.
- [ ] P06-T05 — Store aliases, precision, category, provenance, source/citation, period, notes, media and confidence.
- [ ] P06-T06 — Show dense points with clusters/chooser and priority rules; separate missing-geometry records remain searchable.
- [ ] P06-T07 — Provide duplicate-place detection and location merge preview preserving existing references.
- [ ] P06-V01 — Mecca, Medina, Cave of Thawr, Quba and one unknown-location sample; reference/historical camera equality; wrong-order coordinate rejection.
- [ ] P06-A01 — Admin adds accurate or honestly approximate points in seconds rather than manually guessing pixel placement.
- [ ] P06-H01 — Manual PR checkpoint. Wait for the owner's acceptance before starting Phase 06A.

### Phase 06A — Public Location Rendering & Label Customization

**Entry:** Owner confirms acceptance of the Phase 06 PR.  
**Status:** See the [phase tracker](PROJECT_PROGRESS.md#phase-06a--public-location-rendering--label-customization).

#### Shared rendering and public map

- [ ] P06A-T01 — Share rendering across admin and public maps using the existing MapLibre instance, typed repositories and snapshots. Render historical points, polygons and uncertainty radii or areas with stable feature IDs and WGS 84 coordinates in `[longitude, latitude]` order. Keep modern references separate and locations with unknown historical geometry searchable without a map marker. Update GeoJSON layers in place, cluster dense points and verify performance with thousands of records. Preserve the camera and selection across updates and basemap switches.
- [ ] P06A-T02 — Load historical locations from the published snapshot on public map refresh. Keep nearby landmarks independently selectable. Show name, category, period, confidence, accuracy, notes and available citations, with graceful handling of missing details. Add compact location and label toggles and category filters to the public map and admin preview. Preserve visibility preferences during map interactions.
- [ ] P06A-T03 — Draw saved location names anchored to their historical geometry in Arabic by default, with optional English and proper RTL rendering. Use configurable priority, collision handling and zoom ranges to keep names readable against Natural Earth terrain. Keep places accessible through markers and lists when their labels are hidden or overlap.

#### Customization and publishing

- [ ] P06A-T04 — Reuse Phase 05 label controls and provide configurable marker color, size, opacity, shape or approved icon, outline color and width, visibility, and selected and hovered states. Support label color, size, weight, opacity, halo, anchor, offset, visibility, priority and zoom range. Resolve reusable global defaults, category styles and individual overrides in that order. Keep confidence and uncertainty distinguishable across styles.
- [ ] P06A-T05 — Preview geometry, names and styles before save, and compare unsaved edits, saved drafts and published appearance. Use the existing revision-checked JSON workflow for diff review, conflict recovery, deterministic export and rollback of published visual configurations. Publish a validated location and its styles together while preserving safeguards for unrelated records. The admin's explicit Publish action approves the validated revision for public display. The public map reads only the published snapshot and refreshes to pick up publication or rollback. Phase 12 retains the record-level editorial workflow. Keep schema additions additive, validated, documented and backward-compatible. Use the pinned dependencies and existing storage architecture.

- [ ] P06A-V01 — Create `مكة المكرمة` in `/admin`, set its historical coordinates, style its marker and label, verify the unsaved preview, save and reload, and compare the draft against the published view. Publish and refresh the public map. Confirm marker placement, the Arabic name, site details and citations.
- [ ] P06A-V02 — Verify coordinate order, alignment and camera stability across basemaps, pan, zoom and resize. Test nearby landmarks, polygons and uncertainty overlays, unknown positions, approximate and disputed geometry, style inheritance, label collision and zoom limits, layer toggles and category filters.
- [ ] P06A-V03 — Verify draft isolation, save and reload, publication and rollback, conflicts, invalid style values, missing references, deterministic exports and existing dataset compatibility. Run the shared pinned verification gate and map calibration checks. Review Chromium at 1440 × 900, 390 × 844 and 320 × 640 for Arabic RTL, touch, keyboard navigation, screen-reader labels, visible focus, reduced motion and recovery from map or tile failures.
- [ ] P06A-A01 — Published historical points and polygons appear at their recorded positions with readable names and accessible evidence. Unknown, approximate and disputed positions retain their distinct treatment.
- [ ] P06A-A02 — Admins can preview marker and label edits before saving and compare drafts with published appearance. Global, category and individual styles resolve consistently, and dense locations remain discoverable.
- [ ] P06A-A03 — Publication and rollback update the public map after refresh. Unsaved changes and saved drafts stay private, and existing data remains compatible.
- [ ] P06A-H01 — Record verification evidence and stop at the owner's manual PR checkpoint. Wait for acceptance before starting Phase 07.

### Phase 07 — Historical Regions, Names and Time-Sensitive Borders

**Entry:** Owner confirms acceptance of the Phase 06A PR.

- [ ] P07-T01 — Region model: historic name, valid era/date, multilingual alternative names, label anchor, optional approximate area, confidence and citations.
- [ ] P07-T02 — Region editing: add/move/remove polygon vertices, close ring, detect self-intersections and restore previous version.
- [ ] P07-T03 — Allow **label-only historical regions** if a reliable boundary is unknown; never demand a precise boundary to display a large faint title.
- [ ] P07-T04 — Opacity, fill, outline/dash, background-friendly text, zoom visibility and collision controls per region.
- [ ] P07-T05 — Handle temporal changes between regions/labels without overwriting older data; multiple names may coexist with explanations.
- [ ] P07-V01 — Era switches, overlapping regions, disputed borders, missing geometry and label selection behavior.
- [ ] P07-A01 — Large low-opacity historic region labels work and do not imply unsupported territorial precision.
- [ ] P07-H01 — Manual PR checkpoint; stop.

### Phase 08 — Characters, Events and Source Workbench

**Entry:** Phase 07 accepted + authorization.

- [ ] P08-T01 — Character list with stable Explorer-compatible IDs, names/colors, aliases and introductory biographical link; no genealogy editor in this project.
- [ ] P08-T02 — Event CRUD with title, category, source calendar, date precision/range, narrative sections, media rights and confidence.
- [ ] P08-T03 — Separate participant roles, event-location roles and person-location association records; deduplicate shared events by event ID.
- [ ] P08-T04 — Source/citation editor with book/page/narration/research URL, attribution, editorial notes and claim linking.
- [ ] P08-T05 — Evidence inspector showing why a route, event or site is treated as documented/approximate/disputed; citation corrections never silently alter unrelated historical claims.
- [ ] P08-T06 — Rich text with sanitization, safe linking, media permission and mobile/keyboard accessible details; add Tiptap only if required and approved.
- [ ] P08-V01 — Shared event and two characters, uncertain date, multiple locations, missing geometry, missing citations and unsourced statement blockers.
- [ ] P08-A01 — Map records have connected historical metadata and independently browsable, sourced details.
- [ ] P08-H01 — Manual PR checkpoint; stop.

### Phase 09 — Route Builder and Segment Editor

**Entry:** Phase 08 accepted + authorization.

- [ ] P09-T01 — Create route, character, year/date range, start/end, movement context, confidence class and sourced explanation.
- [ ] P09-T02 — Add route **legs** between locations, including very close points (Mecca → Cave of Thawr) when there is an actual relevant journey claim.
- [ ] P09-T03 — Add/move/delete/reorder vertices, drag handles, snap-to-known-landmark (opt-in only), split/merge legs, reverse direction, route variants, and undo/redo.
- [ ] P09-T04 — Import/export GeoJSON LineString/MultiLineString, parse correctly, preserve supplied geometry unless explicitly edited, reject invalid/extreme/disconnected vertices.
- [ ] P09-T05 — Separate geometrically known/drawn legs from known stops with **undrawn gaps**. No straight-line auto-connector for gaps.
- [ ] P09-T06 — Implement explicit `illustrative connector` workflow with prominent warning, research note and required review; never call it historical fact.
- [ ] P09-T07 — Record segment-level citations, historical certainty, approximate/disputed styling and alternative route versions.
- [ ] P09-T08 — Manage shared route segments without merging different characters' journeys or overwriting separate route IDs.
- [ ] P09-T09 — Validate start/end geometry, min distinct points, reference integrity, closed-loop itineraries, duplicates, traversed water warning and non-land segments without falsely rejecting valid sea journeys.
- [ ] P09-V01 — Two independent Hijrah participant records; a short local leg; source-only stops; multiple legs/person; one person with two routes; disputed alternative; invalid geometry.
- [ ] P09-A01 — Admin can manually author and review long and short multi-leg historical journeys without being forced onto modern roads.
- [ ] P09-H01 — Manual PR checkpoint; stop.

### Phase 10 — Timeline Engine and Historical Map Filtering

**Entry:** Phase 09 accepted + authorization.

- [ ] P10-T01 — Reuse/port a pure date engine compatible with Islamic History Explorer: Hijri source dates, approximate Gregorian overlap, precision and no year zero.
- [ ] P10-T02 — Year controls, filter by character/event category/route confidence, unknown-date separate tray and stable year bounds.
- [ ] P10-T03 — Historical Progress retains previous dated records; Year Snapshot shows records overlapping chosen year; do not mutate canonical data.
- [ ] P10-T04 — Sync year, selected places, participant routes, event cards and layer visibility; deduplicate shared events.
- [ ] P10-T05 — Preserve calendar anchor on calendar switches and show approximate conversion disclaimer.
- [ ] P10-V01 — 1, 2, 3 AH, empty years, unknown/approximate dates, spanning intervals, same-year ties and two routes at once.
- [ ] P10-A01 — Time filtering consistently governs overlays and event summaries without erasing recorded history.
- [ ] P10-H01 — Manual PR checkpoint; stop.

### Phase 11 — Animated Journey Playback and Storytelling

**Entry:** Phase 10 accepted + authorization.

- [ ] P11-T01 — Single deterministic controller for time/year clock and route animation; Play/Pause/Resume/Replay Year, speed 0.5×/1×/2×, seek and manual year selection.
- [ ] P11-T02 — Draw each route progressively along its individual ordered vertices; stable character color, offset on shared geometry, symbolic progress marker and independent route visibility.
- [ ] P11-T03 — Animate segmented journeys with pauses at **documented locations** and clearly visible undrawn gaps. Don't leap a marker across unknown geography as though the route were known.
- [ ] P11-T04 — Highlight linked events with concise readable story cards; full details pause animation, resume restores control and cites sources.
- [ ] P11-T05 — Year-only events appear in that year without invented precise arrival time or route vertex.
- [ ] P11-T06 — Advance automatically to next calendar year after year playback; include empty years; historical progress retains earlier traces, snapshot omits them.
- [ ] P11-T07 — Support multi-person simultaneous journey, several routes/person, shared-event deduplication and one playback per continuous route range.
- [ ] P11-T08 — Provide reduced-motion static traces and stepwise cards with keyboard and accessible announcements.
- [ ] P11-T09 — Add authoring preview timeline to test whether route, event and year association make historical/narrative sense before approval.
- [ ] P11-V01 — Hijrah animation for two figures, long/short leg, untraced gap, event cards, 1→2→3 AH, pause/resume/speed, Year Snapshot, empty year, no motion and overlapping dates.
- [ ] P11-A01 — Core educational animation is clear, truthful about uncertainty and robust with simultaneous routes.
- [ ] P11-H01 — Manual PR checkpoint; stop.

### Phase 12 — Editorial Workflow, Validation and Dataset Maintenance

**Entry:** Phase 11 accepted + authorization.

- [ ] P12-T01 — Workflow `Draft → In Review → Approved → Published` with rejection reasons and record-level source checklist.
- [ ] P12-T02 — Block publishing invalid geometry, broken refs, uncited factual claims or unlabeled illustrative content.
- [ ] P12-T03 — Show changes to points/legs/styles side-by-side; calculate consequences for event/route links when deleting or merging.
- [ ] P12-T04 — Provide backups, diff, import/export validation, restore previous revision, duplicate resolution and bulk edit preview.
- [ ] P12-T05 — Build content completeness dashboard: characters with no routes, events without place geometry, unmapped places, date conflicts, source gaps and stale citations.
- [ ] P12-T06 — Preserve historical claims and GIS info as separate audited data; never silently adjust historical statements when an editor drags a pin.
- [ ] P12-V01 — Broken source rejection, rollback, restore, concurrent/stale save rejection, orphan references and publish-only-approved checks.
- [ ] P12-A01 — Provenance and data integrity survive iterative admin edits and exports.
- [ ] P12-H01 — Manual PR checkpoint; stop.

### Phase 13 — Performance, Offline Strategy, UX and Accessibility Polish

**Entry:** Phase 12 accepted + authorization.

- [ ] P13-T01 — Benchmark first map render, tile requests, panning, zoom, route playback and mobile memory; define explicit budgets based on baseline measurement.
- [ ] P13-T02 — Optimize raster tiles, CDN/static caching, PMTiles byte ranges, prefetch around view only when policy permits, and versioned cache invalidation.
- [ ] P13-T03 — Avoid loading entire world imagery, every historical fixture or expensive editors in the initial route; lazy-load drawing UI and large history panels.
- [ ] P13-T04 — Improve marker density, collision, layer ordering, zoom labeling, map resizing and route line contrast over bright terrain.
- [ ] P13-T05 — Polish desktop/tablet/mobile Arabic RTL, focus, contrast, keyboard controls, error recovery, loading states and reduced motion.
- [ ] P13-T06 — Check attribution, licensing, third-party source limitations, HTTPS/CORS and hosting ranges for PMTiles.
- [ ] P13-V01 — Full production build browser regressions at desktop, 390px, 320px; slow connection/offline, map failure and large fixture test.
- [ ] P13-A01 — Smooth map/animation, minimal clutter, recoverable errors and accessible map editing/preview flows.
- [ ] P13-H01 — Manual PR checkpoint; stop.

### Phase 14 — Integration Export, Documentation and Final Acceptance

**Entry:** Phase 13 accepted + authorization.

- [ ] P14-T01 — Define stable export schema compatible with the Islamic History Explorer's location, event, participant, person-location and route IDs; document explicit mapping and unresolved conflicts.
- [ ] P14-T02 — Export source locators, confidence, precision, route segment geometry, undrawn stop sequences and styling conventions without embedding unrelated admin/editor metadata into historical facts.
- [ ] P14-T03 — Provide versioned ZIP/JSON export bundle, manifest, checksums, deterministic validation, schema migration notes and dry-run import integration test.
- [ ] P14-T04 — Document map asset regeneration, backups, source updates, title/citation licensing, local JSON persistence risks and production backend handoff.
- [ ] P14-T05 — Complete final acceptance journey below with screenshots/video and test evidence, record known data gaps and blocked browsers.
- [ ] P14-T06 — Stop at manual PR; require user review and separate authorization before any integration into the existing Explorer repository.
- [ ] P14-V01 — Export→import→export roundtrip with same IDs and equivalent historical records; all shared checks pass.
- [ ] P14-A01 — Complete standalone editor works and produces a safe, documented integration artifact; original Explorer remains unchanged.
- [ ] P14-H01 — Final report, manual PR checkpoint and explicit user acceptance; no unapproved backend or Explorer integration.

## 10. Final end-to-end acceptance scenario

Mark every step Pass/Fail/Blocked with evidence; any core failure blocks final acceptance.

1. Start the project with pinned versions and load a mostly full-screen Arabic RTL map.
2. See Natural Earth II regional imagery served as tiles. Verify browser requests are limited to the tile service and application assets.
3. Pan and zoom across the chosen Arabian Peninsula/Levant/Egypt/Iraq extent without tile alignment seams.
4. Inspect map loading bytes, source license attribution and raster quality at zoomed terrain.
5. Switch from Historical to Reference mode while preserving center, zoom, bearing and selection.
6. Search for modern Mecca in reference mode, copy coordinates and preview a marker in historical mode.
7. Save `مكة المكرمة` as a historic site with a modern reference centroid, separately sourced historical geometry, and explicit confidence and citations. Preview the historical marker, Arabic name and configured appearance before saving. Reload the admin, compare the saved draft with the published view, publish it and verify its marker, name, details and citations on the refreshed public map.
8. Add Cave of Thawr separately and inspect the shorter local distance between its reference point and Mecca's. After publishing both sites, verify their historical markers are independently selectable.
9. Add Quba, Medina, Badr, Uhud and a location with unknown coordinates. Check that published historical locations with geometry appear according to the active layer settings and that the unlocated record stays searchable without a marker.
10. Create a large, faint `الحجاز` region label without inventing a precise border.
11. Change label language, size, opacity, halo and min/max zoom. Check marker and label styling at the global, category and location levels, independent layer toggles, category filters and readable placement at regional and close zooms.
12. Adjust map saturation/contrast and separate sea tint; verify coordinates and IDs remain unchanged.
13. Add two historical characters with stable comparison colors and citations.
14. Add the Hijrah event **once**, with independent participant roles and location associations.
15. Create a route leg between Mecca and Cave of Thawr, with intermediate vertices and appropriate reconstruction disclaimer.
16. Edit/reorder/undo vertices, save the route and reload without changes to ordering.
17. Add documented Hijrah stops and leave any unsupported connecting paths undrawn.
18. Create two independent route records on partially shared geometry; show distinguishable traces.
19. Mark an alternative route as disputed and a purely illustrative connector as explicitly non-evidentiary.
20. Link one route to the shared Hijrah event and another to a later event; no duplicate event cards.
21. Switch years 1→2→3 AH; progress mode retains prior traces while snapshot respects selected-year records.
22. Play two colored Hijrah traces, pause at sourced narrative detail, resume and replay at different speeds.
23. Verify no marker moves across an undrawn gap or claims a historically exact travel timestamp.
24. Turn on reduced motion, operate playback and cards fully with keyboard and touch.
25. Test missing route geometry, unknown event dates, spanning intervals and a person with several journeys.
26. Edit a sourced point and its appearance, inspect the draft diff, reject unsupported claims and publish the approved revision. Verify the public map shows the previous version before publication, the new version after publication and refresh, and the restored version after rollback and refresh.
27. Simulate corrupt JSON, stale concurrent save, missing map tiles and failed reference geocoder; verify graceful recovery.
28. Export the canonical dataset, validate stable IDs and schema compatibility, and re-import dry-run.
29. Verify the original image, original Explorer repository and unapproved historical records are untouched.
30. Run complete tests, data validation, lint, typecheck, production build and map alignment checks; record reproducible QA evidence.

## 11. Required documentation deliverables

- `README.md` — setup, workflow, screenshots, original asset requirements and local-only caveats.
- `PROJECT_PROGRESS.md` — after every task, with phase statuses and manual PR links supplied by user.
- `ARCHITECTURE_DECISIONS.md` — rationale and approved deviations.
- `docs/geospatial-pipeline.md` — source checksums, projection, clipping, tile generation, zoom limits and hosting.
- `docs/data-contracts.md` — schemas, reference semantics, coordinate ordering, precision and migrations.
- `docs/historical-confidence.md` — evidence hierarchy, illustrative routes, chronology disclaimers and review criteria.
- `docs/admin-user-guide.md` — create location, region, event, route, citations, review and export.
- `docs/interop-explorer.md` — stable ID mappings, import/export compatibility and limitations.
- `docs/security-and-deployment.md` — local JSON editing vs read-only public deployment; future authenticated persistence.
- `docs/final-acceptance.md` — all 30 checks with links to proofs and remaining research gaps.

## 12. Mandatory agent instructions

1. Read the complete blueprint and the user's original Explorer blueprint before coding.
2. Work only on the independent Historical Map Studio repository.
3. Work on the current authorized phase only. Return a complete written implementation proposal before changing an architectural pin.
4. Divide each phase into small local tasks and update the tracker immediately after each task.
5. All Git and GitHub operations are user-only. Agents must never use Git or GitHub commands or tools, including read-only checks. Stop at the manual PR handoff. User confirmation of acceptance authorizes the next phase through Phase 14.
6. Respect versions in Section 3. No canary releases, dependency upgrades or unapproved substitutions.
7. Store large source imagery and generated tiles in the ignored processing directory. Document reproduction and hosting requirements.
8. Treat filenames, geospatial data and source citations as untrusted external inputs. Validate all imports and writes.
9. No automatic road-following historical routes and no fabricated geometry, exact dates, events, biographies or regional boundaries.
10. Do not promise unlimited zoom on Natural Earth II; use genuine higher-resolution terrain where needed, after explicit approval.
11. Do not add credentials to JSON or commit secrets; record reference map service license/limits and attribution.
12. No production backend, database or public writable admin until a separate future scope explicitly authorizes it.
13. Keep all data access behind typed interfaces. Avoid direct JSON imports from React UI.
14. Never run database schema-changing commands, including add-migration and update-database. Obtain explicit approval and a backup before destructive actions or bulk historical record overwrites.
15. Verify map-source alignment numerically and visually before approving a background change.
16. If data are uncertain, represent uncertainty transparently, preserve missing geometry and document research gaps.
17. Do not equate animation playback speed with historical speed or marker position with exact location at a historical date.
18. Require accessible keyboard and reduced-motion alternative and clear RTL styling.
19. Record tests, commands, browser outcomes, build result, missing environments and remaining research gaps at every phase.
20. After Phase 14, report readiness and stop. A separate review/authorization is necessary to import into Islamic History Explorer or build production authentication/backend.

## 13. Standard phase completion report template

```md
### Phase XX completion report
- Status: Ready for manual PR / Blocked
- Implementation tasks: [each task ID, status and file summary]
- Files created/changed:
- Dataset/schema changes and reviewed citations:
- Map alignment and performance measurements:
- Automated tests, validation, lint, typecheck and build:
- Browser QA: desktop / 390px / 320px / keyboard / reduced motion
- Acceptance criteria and proof:
- Defects, research gaps and risks:
- Architectural decisions/deviations:
- PR: Awaiting user's manual PR
- User acceptance: Pending
- Next phase: Awaiting user confirmation of PR acceptance
- STOP: Do not start Phase XX+1.
```

**Final objective:** a carefully sourced, geographically aligned, customizable, map-first historical journey authoring platform, with truthful animation and export contracts; it should feel visually simple to a learner and operationally precise to the editor, without coupling historical facts to any particular map image or frontend implementation.
