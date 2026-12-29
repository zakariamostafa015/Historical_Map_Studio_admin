# Historical Map Studio progress

> **Status: Deactivated / Reference Only (2026-12-28).** The owner deactivated this original roadmap in favor of [Product Reimagining (`UX-00`–`UX-14`)](docs/product-reimagining/PROGRESS.md), which is now the sole active plan. Phases 00–13 remain preserved here as accepted historical records; Phase 14 was superseded. Do not start or advance work under this tracker without explicit owner reactivation.

Original Phase 13 — Performance, Offline Strategy, UX and Accessibility Polish (accepted).
The original roadmap has 16 phases. Phases 00–13 were accepted by the owner. Original Phase 14 is paused.

The owner accepted UI-05 and authorized [UI-06 · Drafts, review, comparison, and publishing](docs/ui-redesign/phases/phase-06.md) on 2026-12-03. UI-06 is ready for the owner-managed PR. The five pinned gates, disposable editorial transitions, and four-width browser checks passed. Captured twelve matched screenshot pairs and verified 84 protected-file digests. Physical-device checks remain open. [UI-06 handoff](docs/ui-redesign/UI-06-REVIEW.md) · [Redesign progress and backlog](docs/ui-redesign/PROGRESS.md)
The user owns all Git and GitHub operations.

## Phase 13 — Performance, Offline Strategy, UX and Accessibility Polish

- Entry confirmed. The owner accepted Phase 12 and approved the Phase 13 implementation plan. Captured hashes for the 22 bundled data files, 59 live workspace files and the dependency lockfile.
- P13-T01 baseline captured on the Phase 12 production build in Chromium 157 at 1440, 390 and 320 px. The public map reached terrain readiness in 1.29 s at 390 px and 7.78 s in the throttled profile.
- P13-T02 and T06. Added versioned XYZ tile URLs and a production public-map cache restricted to the published snapshot, public assets and viewed Natural Earth tiles. Verified immutable tile responses, PMTiles byte ranges and cross-origin headers in the local proof.
- P13-T03 and T04. Started MapLibre alongside the public snapshot, split out long editors and history details, indexed location labels, and added independent map controls, cluster expansion and a paginated chooser.
- P13-T05. Added a collapsible journey story, improved active traces and camera follow, and reorganized long RTL forms with persistent actions, editorial states and field-level error navigation.
- P13-V01. All 68 tests passed. Data validation, lint, type checking and the production build passed. Chromium passed the production browser matrix at 1440, 768, 390 and 320 px, the 5,000-point chooser, failure recovery and offline release upgrade. The pinned install preserved the lockfile. Draft, review, rejection, approval, publication and rollback passed in a disposable editor.
- P13-T01 and A01. Public terrain readiness improved from 1,316 to 1,192 ms at 390 px and from 7,221 to 6,693 ms under throttling. Tile traffic and frame intervals stayed steady. The public JavaScript transfer increased 0.8%, Admin transfer fell 3.3% against the 10% target, and Admin camera readiness regressed. The verification records the retained and pre-collection heap results.
- P13-H01. Confirmed identical hashes for all 81 bundled and live workspace files after the final production build. The owner’s manual PR checkpoint is ready with the recorded performance exceptions. [Verification evidence](docs/phase-13-verification.md) · [Phase guide](docs/phase-guide.md#phase-13--layers-journey-story-and-offline-reopening)

## Phase 12 — Editorial Workflow, Validation and Dataset Maintenance

- Entry confirmed. The owner accepted the Phase 11 PR and chose to fill the existing sample gaps. All 64 baseline tests and the version 1 data check passed. Captured baseline hashes for the local workspace, bundled collections and lockfile.
- P12-T01 and T02. Added revision-checked editorial decisions in local generations and enforced approval, geometry and evidence rules at publication. Routed illustrative reviews through the same gate.
- P12-T03 through T06. Added the Changes comparison, duplicate merge and bulk visibility previews, import and recovery controls, and the completeness dashboard. Copied the two Medina associations and one missing citation from published revision 54 with original dates and confidence.
- P12-V01 passed. All 68 tests, validation of the 21 version 1 collections, lint, type checking, and the production build passed. A clean pinned install preserved the lockfile. In Chromium 157.0.8103.80, the editorial and recovery flows passed at 1440, 390, and 320 px. Import validation, saved-draft download, duplicate merge, and bulk visibility preview passed on desktop. The production journey regression passed at all three widths with both motion preferences, and the public character panels showed both Medina links and their narration locators.
- P12-A01 met. The original 55 local workspace files kept their hashes. The local atlas still opens at draft revision 53 and published revision 54. Only the two approved bundled data files changed. P12-H01 is ready for the owner's manual PR. [Verification evidence](docs/phase-12-verification.md) · [Phase guide](docs/phase-guide.md#phase-12--review-changes-and-maintain-the-dataset)

## Phase 11 — Animated Journey Playback and Storytelling

- P11-H01 accepted by the owner before Phase 12.
- Refinement accepted for implementation. Chromium confirmed that bundled line prefixes and markers respond to seeking. The local atlas supplies static lines because its saved animation flags are off. Captured SHA-256 baselines for all 55 workspace files and 22 bundled data files.
- Refined the Phase 11 renderer and clock. Route prefixes and leading points share one MapLibre frame. Journeys queue per character and run concurrently across characters. The story shows cited stops and leg states, and manual map interaction suspends camera follow.
- Added the session-only local map demo and temporary admin playback controls. Both use the existing loopback development capability and preserve the route records and animation settings.
- Refinement verification passed. All 64 tests, data validation, lint, typecheck, and the production build passed. The journey harness checked MapLibre's actual feature payload for hidden future lines, aligned leading points, shared offsets, and repeatable forward and backward seeks.
- Ran `node scripts/verify-journeys.mjs http://127.0.0.1:3000` and `node scripts/verify-journeys.mjs http://127.0.0.1:3010 --seed` with Playwright 1.63.0 and Chromium 157.0.8103.80. Both public modes passed at 1440, 390, and 320 px, with and without reduced motion. Coverage included the two Hijrah journeys, scrub hold and resume, follow suspension, year transitions, and the cited stop card. All three temporary admin snapshots played both journeys, the overrides cleared on reload, and both controls were absent in production. The timeline regression harness passed at all three widths for each dataset.
- All 77 SHA-256 comparisons matched across the 55 local workspace files and 22 bundled data files. Playback sent no write requests in the browser checks. P11-H01 is at the owner's manual acceptance checkpoint. [Short testing guide](docs/phase-guide.md#phase-11--play-and-preview-journeys)
- Entry complete. The owner accepted Phase 10 and selected a playable bundled Hijrah sample. All 60 baseline tests passed with the pinned runtime. The local atlas at published revision 54 has animation switched off for its existing routes. Its files were hashed before implementation.
- P11-T01–T08 implemented the shared year clock, separate route progress, gap and stop presentation, cited story cards, and reduced-motion controls.
- P11-T09 connected the same playback to the Working, Saved Draft, and Published map previews. The route editor exposes its existing animation flag.
- Added the approved bundled sample from published revision 54. The two Hijrah copies enable animation and retain their illustrative geometry labels and evidence. Badr and Uhud are year-only event cards.
- P11-V01 passed in Chromium 157.0.8103.80 at 1440, 390, and 320 px with Playwright 1.63.0. The Browser plugin was unavailable. Playback verification covered the 1–3 AH sequence, two simultaneous traces, one shared card, consultation of cited details, speed and seek, replay, year snapshot visibility, empty years, and the Gregorian round trip while playing. Reduced motion kept traces static with keyboard and touch steps. All three admin snapshots were verified against the local atlas. [Playback test](scripts/verify-journeys.mjs)
- Ran `node scripts/verify-journeys.mjs http://127.0.0.1:3000` and `node scripts/verify-journeys.mjs http://127.0.0.1:3010 --seed`. The harness writes screenshots under `STUDIO_JOURNEY_EVIDENCE` when set, or the OS temporary directory. Both published snapshots also passed the existing timeline browser checks.
- All 63 tests, data validation, lint, typecheck, and production build passed. A clean `npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit` preserved the lockfile with Node 26.13.1 and npm 11.20.0. The gap fixture verified that a marker disappears during an unknown path and starts separately on the next drawn leg.
- P11-A01 met. The bundled release has two playable routes and three events, and production draft access returns HTTP 403. All 55 local workspace file hashes match the baseline. The local atlas publishes revision 54 with the existing five routes and eleven events. Its route animation flags are unchanged. The illustrative paths still carry their geometry research limits. P11-H01 is ready for the owner's manual PR. [Journey guide](docs/phase-guide.md#phase-11--play-and-preview-journeys)

## Phase 10 — Timeline Engine and Historical Map Filtering

- Entry complete. The owner accepted the Phase 09 PR and approved the timeline plan. The local atlas has five routes and eleven events. The packaged seed and local workspace are inputs to verify without editing either dataset.
- P10-T01 implemented shared civil calendar spans, source precision, inclusive overlaps and a stable calendar anchor after the 57 passing baseline tests.
- P10-T02 and P10-T03 derivation added. Published relationships supply temporal context for places, with independent event and route filters and an undated view.
- P10-T04 and P10-T05 wired the shared view into the public map, record directories, year summaries and undated tray. The public controls preserve the historical anchor when changing calendars. Admin period editing keeps its own controls.
- P10-V01 passed locally in Chromium 157.0.8103.80 at 1440, 390 and 320 px. The harness verified 1–3 AH, two independent Hijrah routes with one shared event, an empty year, route visibility, keyboard input and focus, reduced motion, and Arabic RTL layout. A separate desktop check verified the existing admin preview at 13 AH. [Timeline guide](docs/phase-guide.md#phase-10--explore-the-timeline)
- Ran `npm test` (60 passed), `npm run validate:data` (schema v1 and 21 collections), `npm run lint`, `npm run typecheck`, and `npm run build`. A clean `npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit` in a disposable directory preserved the lockfile on Node 26.13.1 and npm 11.20.0.
- Ran `node scripts/verify-timeline.mjs http://127.0.0.1:3000` against local revision 54 and `node scripts/verify-timeline.mjs http://127.0.0.1:3010 --seed` against the production build. The Browser plugin was unavailable, so the harness used Playwright 1.63.0 with installed Chromium. Both runs passed at all three widths. Screenshots are under `.tools/phase-10-browser`.
- P10-A01 met. The local atlas still publishes five routes and eleven events at revision 54. Production uses the packaged seed with its undated Hijaz region, empty event and route directories, and HTTP 403 for drafts. SHA-256 checks matched across all 77 local workspace and packaged data files. P10-H01 is ready for the owner's manual PR.

## Phase 09 — Route Builder and Segment Editor

- Local atlas follow-up. Backed up workspace revision 47, compared all 48 file hashes, and opened the restore copy at draft 46 and published 47. Verified all 47 generations. Live cutover awaits separate approval.
- Added the optional version 1 atlas display settings and exercised draft, publication, and rollback. Prepared six cited browsing periods, four separately documented itineraries, and a distinct bilingual fictional workspace for route editing checks.
- Rehearsed the core release and the evidence-only cleanup. Read back workspace 48, published 49, saved draft 50, and published 51 at the respective operations. [Local atlas guide](docs/phase-09-atlas-rebuild.md)
- Atlas approval checks passed. All 56 tests, schema and data validation, lint, type checking, and production build passed. The actual restored atlas and the isolated fictional workshop passed Chromium checks at desktop, 390 px, and 320 px. The historical admin Preview verified all three snapshot views. A final file and snapshot comparison confirmed the live baseline.
- The owner approved live cutover with six explicitly illustrative period outlines. Baseline and backup matched all 48 hashes. Rehearsal accepted the six dated overlays, two era groups and the sourced Yathrib label, with every previously approved non-region record intact.
- Published the local atlas through the existing editor service. Verified the actual workspace and published revisions at 51, saved draft at 50, and the complete baseline backup after publication.
- Verified the live atlas at 1440, 390, and 320 px with all six period overlays, overlap selection, the historical alternate name, linked history, and admin polygon editing controls. All 57 tests, schema and data validation, lint, type checking, and the production build passed.
- Prepared Phase 09 acceptance routes using the existing editor contract. Verified the revision 51 backup and rehearsed the separate geometry save, revision approvals, and publication. The stops-only interrupted departure and unrelated records are outside the geometry batch.
- Published the acceptance geometry at workspace and published revision 54, draft 53. The two existing Hijrah journeys retain their separate participants and reuse two shared legs. The Hudaybiyyah alternative and its split-test anchor are explicitly illustrative. [Manual acceptance guide](docs/phase-09-route-acceptance.md)
- Verified the live public atlas at 1440, 390, and 320 px, all three admin route previews, and GeoJSON export. The restore rehearsal exercised drawing and dragging, split and merge, undo and redo, shared-leg impact and detach, GeoJSON import, and review-gated publication. All 57 tests and lint passed. Stopped at the Phase 09 manual acceptance checkpoint.

- Entry complete. The owner accepted the Phase 08 PR and approved linked shared legs, the static public route overlay, and the reuse of the existing era and year filters.
- Baseline on Node 26.13.1 and npm 11.20.0. All 47 existing tests passed.
- P09-T01, P09-T05 to P09-T09 contracts and workspace safeguards implemented. Shared geometry has an independent revision, and saved shared edits require an exact confirmation of affected journeys and characters.
- P09-T03 and P09-T04 now have route form operations and GeoJSON parsing/export. P09-T05 and P09-T07 static rendering and browsing use the published snapshot, explicit region period links, and the existing calendar matcher.
- P09-T02, P09-T03, P09-T06, and P09-T08 editor paths are wired into the working, saved, and published previews. Map handles, keyboard coordinate entry, evidence review, explicit shared confirmation, and independent forks are available in the route workspace.
- P09-T09 adds a local Natural Earth ocean advisory for land or unknown travel modes. The data contracts and phase guide document sharing, gaps, filters, and the review workflow.
- P09-V01 passed. All 54 tests, data validation, lint, type checking, the 78 terrain tile checks, and the production build passed. Chromium passed desktop, 390 px, and 320 px checks for the public overlay, filtering, linked itinerary evidence, shared editing, fork isolation, rollback, and GeoJSON. All 48 original workspace file hashes matched. [Verification evidence](docs/phase-09-verification.md)
- P09-A01 met. The editor handles independent and shared multi-leg journeys, explicitly undrawn gaps, and review of illustrative geometry. The public map shows only the published route snapshot and uses the existing era and year controls.
- P09-H01 accepted by the owner before Phase 10. [Phase guide](docs/phase-guide.md#phase-09--build-and-publish-routes)

## Phase 08 — Characters, Events and Source Workbench

- Entry complete. The owner accepted the Phase 07 PR, chose an empty workbench, and approved the Valley of the Narrative scenario for isolated QA.
- Baseline on Node 26.13.1 and npm 11.20.0. All 42 existing tests passed.
- P08-T01 through P08-T03 implemented. Characters and events use the existing record picker and draft review. The version 1 contract now supports Explorer bindings, links to dated region records, and separate cited relationships.
- P08-T04 implemented. The Sources section edits bibliographic, citation, and media records. Referenced evidence is copied and corrected through explicit relinking.
- P08-T05 and P08-T06 implemented. Published map details connect characters, events, sites, and region periods. Narrative sections render bounded formatted text and HTTP or HTTPS links. Media links require recorded permission.
- P08-V01 started. The existing Valley region IDs and alternate-name dates are preserved in the isolated fixture. The fixture adds two characters, two events, and associated fictional sites and evidence.
- P08-V01 passed. All 47 tests passed, along with version 1 schema and data validation, lint, type checking, 78 terrain tile checks, and the production build. Chromium passed desktop, 390 px, and 320 px checks for the two periods, shared events, unlocated sites, citation replacement, draft privacy, and publication rollback. The 33 original workspace file hashes matched before and after. [Verification evidence](docs/phase-08-verification.md)
- P08-A01 met. Published map details connect characters, events, places, and region periods. Editors can review claim locators and remove unsourced changes from the publication. The default workbench starts empty.
- P08-H01 ready for the owner's manual PR. [Phase guide](docs/phase-guide.md#characters-events-and-sources) · [Valley QA scenario](QA_HISTORICAL_SCENARIO.md)

## Phase 07 — Historical Regions, Names and Time-Sensitive Borders

- Entry complete. The owner accepted the Phase 06A PR and approved linked era and year filters, both calendars, and the cited label-only Hijaz seed.
- P07-T01 implemented. The schema accepts optional region evidence, presentation, name explanations and version grouping. Added pure region and calendar matching for both calendars.
- P07-T03 seed prepared. The packaged الحجاز record has two linked citations, an approximate placement for the label and no boundary.
- P07-T04 public rendering implemented. Shared overlays distinguish disputed and approximate geometry and resolve label collisions against location labels and map controls. The public map exposes evidence and overlapping or label-only records through the region chooser.
- P07-T05 public filters implemented. Named era and year combine, and switching calendars offers the overlapping years without replacing the active filter automatically. Publication scope and historical draft reads are wired into the local workspace.
- P07-T02 editor implemented. The Regions section supports map and typed vertex editing, multipart polygons and holes, topology checks, previous-record restore, and the shared draft review.
- P07-V01 passed. The clean pinned install preserved the lockfile. All 39 tests, schema and data validation, 78 terrain tile checks, lint, type checking, and the production build passed. Chromium verified both calendar filters, region editing and restoration, publication and rollback, and map regressions at desktop, 390 px and 320 px. Focused location regressions passed, including the 5,004-record case. [Verification evidence](docs/phase-07-verification.md)
- P07-A01 met. The packaged الحجاز label appears in the undated overview with sources and an approximate label placement. Sourced test boundaries appeared only under their applicable filters, with distinct approximate and disputed styles and a coverage message for gaps.
- P07-H01 ready for the owner's manual PR. The cumulative phase guide and existing-workspace import instructions are updated. Phase 08 awaits PR acceptance.
- P07-T06 started. The original label used the primary name in every year. The shared name resolver now uses the existing year matcher, handles overlapping names with an optional editorial preference, and leaves stored records intact.
- P07-T06 verified. Chromium reproduced the expected name in working, saved, published, and public views. It also verified overlap resolution, the combined era and year filter, and the source and approximate date in details. All 42 automated tests and project checks passed, and the 33 original workspace files matched their prior hashes. [Follow-up verification](docs/phase-07-verification.md#time-aware-historical-names-follow-up)

## Phase 06 task history

- Entry complete. The owner confirmed Phase 05 PR acceptance and approved offline search with GeoNames and the two Wikidata landmarks.
- P06-T01 implemented. The typed offline provider indexes the bundled catalog on first search, matches Arabic and English aliases, and ranks results.
- P06-T02 implemented. Location editing separates search, source inspection, map preview and confirmation of a modern reference before draft review.
- P06-T03 implemented. The editor accepts labeled coordinates, map selections, pin moves and uncertainty geometry.
- P06-T04 implemented. The editor offers sourced aliases from existing records, and reference confirmation leaves historical geometry independent.
- P06-T05 implemented. Location, alias, source and citation changes stage together in the revision-checked JSON workspace.
- P06-T06 implemented. MapLibre renders clustered locations and an accessible chooser. Unlocated records appear in the location list.
- P06-T07 implemented. The duplicate preview compares records and lists their incoming references.
- P06-V01 passed. The pinned clean install reproduced the lockfile. All 25 tests, data validation, 78 terrain tile hashes, lint, typecheck and production build passed. Chromium passed the location workflow at desktop, 390 px and 320 px, plus the shell, admin and appearance regression checks. [Verification evidence](docs/phase-06-verification.md)
- P06-A01 met. An editor saved independent modern references and explicitly sourced historical geometry through local JSON drafts. An unlocated record stayed searchable. Mobile citation inputs survived map selection and exported successfully. Verification used disposable workspace data.
- P06-H01 complete. The owner accepted the manual PR and authorized Phase 06A.

## Phase 06A — Public Location Rendering & Label Customization

- Entry complete. The owner accepted the Phase 06 PR, approved implementation, and chose Styles for shared defaults and the location editor for individual overrides. [Blueprint](HISTORICAL_MAP_STUDIO_BLUEPRINT.md#phase-06a--public-location-rendering--label-customization)
- P06A-T01 implemented. Admin and public use MapLibre layers for historical geometry and uncertainty. Modern references have a separate editor layer.
- P06A-T02 implemented. Published details, evidence, category filters, a searchable list and map chooser use the typed snapshot.
- P06A-T03 implemented. Arabic and English labels use historical anchors, local fonts, priorities and bounded collision layout.
- P06A-T04 implemented. Shared and category styles are in Styles, with per-location overrides and live preview.
- P06A-T05 implemented. Version 1 fields are additive. Working, saved and published previews use the same map. The revision-checked workspace scopes publication and can restore the preceding location publication. Verification is pending.
- P06A-V01–V03 passed. Chromium verified publication and rollback, three preview snapshots, camera and label behavior, 5,004 records, and read-only proposals. Desktop, 390 px and 320 px checks passed. All 28 tests, schema and seed validation, 78 terrain tile checks, lint, typecheck and production build passed. [Verification evidence](docs/phase-06a-verification.md)
- P06A-A01–A03 met in the isolated workspace. Publication exposed the location on refresh, rollback restored the preceding public release, and the saved draft was retained.
- P06A-H01 ready for the owner's manual PR. Phase 07 awaits PR acceptance.
- Publication follow-up verified. Draft review, publish and publication rollback compare record content independently of revision and storage timestamps. All 32 tests, data validation, lint, typecheck and build passed. Chromium published both saved locations in a workspace copy and verified rollback. The six original workspace files matched their original hashes. [Follow-up verification](docs/phase-06a-verification.md#publication-scope-follow-up)
- Development reload follow-up verified. The API now replaces a cached workspace when its implementation reloads. A single QA server process reproduced the stale rejection, then published both copied locations and rolled back after the fix. The running editor showed Publish enabled, and the original workspace hashes still matched. All 32 tests, lint, typecheck and build passed. [Reload verification](docs/phase-06a-verification.md#development-reload)
- Combined publication follow-up verified. Drafts can publish map and label styles, appearance defaults, and location edits together. Real basemap and unrelated settings edits still block location publication. All 33 tests, data validation, lint, typecheck and build passed. Chromium verified the original draft could be published and rolled back on a copy. All 12 original workspace file hashes matched. [Combined publication verification](docs/phase-06a-verification.md#combined-style-and-location-publication)
- Added the cumulative [phase guide](docs/phase-guide.md) through Phase 06A and included its update in the verified phase handoff.

## Phase 05 task history

- Entry complete. The owner confirmed Phase 04 PR acceptance and approved whole-map tint and admin-only sample labels.
- P05-T01 implemented. Both modes use live raster controls and in-place MapLibre paint updates, with a neutral reset.
- P05-T02 implemented. The tint is a separate presentation layer for the full basemap. The sea-only overlay is deferred by the owner.
- P05-T03 editor implemented. Label styles expose bilingual previews, font, halo, alignment, priority and zoom controls.
- P05-T04 label placement and editor integration implemented. The preview uses the verified reference anchors and avoids label, marker and control collisions.
- P05-T05 implemented. Presets, variations, defaults, working/published comparison and revision-aware appearance edits are connected to the local draft and JSON proposal workflow.
- P05-T06 implemented. Appearance defaults and variations use the existing style and settings collections. The local publication guard protects unrelated records and coordinates.
- P05-V01 passed. The strict clean install preserved the lockfile. All 21 tests, validation, lint, typecheck, production build and 78 terrain hashes passed. Chromium passed the appearance, admin and shell workflows at desktop and narrow widths. [Verification evidence](docs/phase-05-verification.md)
- P05-A01 met. Live comparison preserved the camera, selected point and tile requests. Publishing appeared on the public map for both modes and preserved the other collections. Deployed proposals downloaded deterministically with zero write requests.
- P05-H01 ready for the owner's manual PR. Stop before Phase 06.

## Phase 04 task history

- Entry complete. The owner confirmed acceptance of the Phase 03 PR, selected existing basemap labels for the sample editing workflow, and authorized Phase 04 implementation.
- P04-T01 layout implemented. The reusable workspace panels sit beside the map at desktop widths and open as modal bottom sheets at compact widths. Integration and browser verification are pending.
- P04-T02 navigation defined. The 11 sections use one registry with the existing dataset collection names. Preview and Exports open task panels.
- P04-T03 implemented. Arabic and English search, stable-ID matches, browser-local favorites and recents, and draft filters feed the active inspector.
- P04-T04 implemented. The inspector displays editorial status, citations and date precision. The basemap form validates Arabic and English names, and Styles includes a temporary typography sample.
- P04-T05 implemented. Connected snapshot loading, optimistic draft save with rollback, diff, discard, publish, conflict review, export and pin undo/redo. Local and public map previews use snapshot labels.
- P04-T06 implemented. The workspace has RTL panels, modal focus management, keyboard actions and browser unload protection. Verification is pending.
- P04-V01 passed. Strict clean install reproduced the lockfile. All 18 tests, data validation, lint, typecheck, production build and 78 terrain tile checks passed. Chromium passed both verification scripts at 1440 × 900, 390 × 844 and 320 × 640. The viewport checks confirmed map attribution fits on screen, and the keyboard check confirmed the text preview controls are labelled. [Commands and evidence](docs/phase-04-verification.md)
- P04-A01 met. The default desktop canvas occupies 79% of the usable viewport. A basemap label draft survived reload, conflict review preserved a concurrent English edit, and publication appeared in the public map. Production proposals downloaded without write requests. The QA publication was stored in an isolated copy.
- P04-H01 ready for manual PR. The owner handles PR creation and acceptance. Stop before Phase 05.
- P04 follow-up verified. Preview screens show the disabled save control, explain local editing, and offer a direct JSON download. Chromium verified local draft persistence and production downloads with the reported root class injected before hydration. All 18 tests, data validation, lint, typecheck, and build passed. [Follow-up verification](docs/phase-04-verification.md#save-control-and-hydration-follow-up)

## Phase 03 task history

- Entry complete. The owner confirmed Phase 02 PR acceptance and approved an ignored local snapshot workspace and a verified map-only seed.
- P03-T01 implemented. Shared TypeScript contracts and generated Draft 2020-12 JSON Schema cover the 20 collections, geography, provenance, editorial metadata and source dates.
- P03-T02 implemented. Pure validation reports field paths, checks relationships and route geometry, and produces deterministic JSON. Added the CLI seed and schema drift checks.
- P03-T03 implemented. Typed repositories and snapshot-scoped TanStack Query adapters provide the read boundary for future editors.
- P03-T04 implemented. The dedicated loopback launcher enables a development-only write handler with same-origin checks. File mutations validate complete datasets, compare revisions and atomically activate immutable generations.
- P03-T05 implemented. Import preview reports changes and conflicts. Apply checks the workspace revision and preview fingerprint before a single commit.
- P03-T06 implemented. The workspace tracks published and draft revisions with a change log. A reusable client session previews edits, preserves failed saves and guards dirty navigation and browser unload.
- P03-T07 implemented. Added the two verified basemap profiles and their source citations. Historical collections start empty.
- P03-V01 passed. The isolated strict install reproduced the lockfile. All 18 tests, data validation, lint, typecheck, and the production build passed. Chromium passed at 1440 × 900, 390 × 844, and 320 × 640, including keyboard WebGL recovery. All 78 terrain hashes verified. [Commands and browser evidence](docs/phase-03-verification.md)
- P03-A01 met. In Chromium the local route saved, published and rolled back a draft, retaining all three committed generations. Stale saves, cross-origin requests, and writes in ordinary development and production were rejected. The deployed seed contains the approved basemap configuration and citations.
- P03-H01 ready for manual PR. Phase 03 acceptance is pending. Stop before Phase 04. The user owns the PR and acceptance.
- The owner confirmed Phase 03 PR acceptance and authorized Phase 04.

## Phase 02 task history

- Entry complete. The user confirmed Phase 01 PR acceptance and approved OpenStreetMap Standard and enlarged terrain beyond its native detail. All 78 local Phase 01 tile hashes match the verification manifest.
- P02-T01 implemented. The map route mounts an Arabic client-only MapLibre workspace with a regional fit, a separate center limit and a WebGL fallback.
- P02-T02 implemented. The staging command verifies and copies the existing lossless WebP XYZ tiles into the ignored static directory.
- P02-T03 implemented. Historical and Reference modes use typed source profiles and local search over the seven Phase 01 alignment points.
- P02-T04 implemented. Background switches replace the raster source and layer within one map instance and leave the camera and selection marker in place.
- P02-T05 implemented. Added zoom, north and regional reset controls, WGS 84 readouts, click-to-copy and a keyboard center selection action.
- P02-T06 implemented. Raster request tracking distinguishes missing and partial backgrounds, supports retry, and isolates results from earlier sources. Verification pending.
- P02-V01 initial checks. Node 26.13.1, npm 11.20.0, strict clean install, unchanged lockfile, tests 6/6, validation, lint, typecheck, and production build passed. Interactive comparison displayed both basemaps and showed a MapLibre worker load error. Added staging for the pinned worker and a browser assertion for its URL. Reverification in progress.
- P02-V01 layout refinement. Moved Reference search into the map frame so switches keep the canvas in place. The browser check now compares the frame geometry as well as camera and selection.
- P02-V01 passed. The final implementation passed tests 6/6, data validation, lint, typecheck, and production build. Chromium passed at 1440 × 900, 390 × 844, and 320 × 640. The narrow layout keeps attribution on-screen. A separate WebGL failure probe recovered with a keyboard retry. [Verification commands and evidence](docs/phase-02-verification.md)
- P02-A01 met. Live OpenStreetMap and Natural Earth II showed regional coastline alignment at the same camera and map frame. Automated checks preserved camera, frame, and selection through switches, 404s, and reference outage. The pinned worker loaded without browser errors, and the fresh administration route made no map requests. Canonical data validation still reports zero collections.
- P02-H01 ready for manual PR. Phase 02 acceptance is pending. Stop before Phase 03.
- The owner confirmed Phase 02 PR acceptance and authorized Phase 03.

## Phase 01 task history

- P01-T01 complete. Natural Earth II with Shaded Relief, Water, and Drainages. The publisher page labels the large archive 3.2.0 and the bundled sidecar reports 2.0.0. Both publisher endpoints reported the same size and ETag. The archive, source TIFF, and sidecars were inventoried and checksummed.
- P01-T02 complete. User approved WGS 84 bounds `[24, 11, 62, 39]` in west, south, east, north order.
- P01-T03 complete. Source pixels are 1 arc minute. The useful regional tile limit is z6 at 256 pixels per tile. Mecca and Thawr need a higher-resolution source for local terrain details.
- P01-T04 complete. The GDAL pipeline validates source registration, crops the geographic bounding box, and warps to the z6 Web Mercator grid with an alpha mask.
- P01-T05 complete. Generated 78 tiles across z3–6. Lossless WebP preserved visible RGB and alpha while reducing total tile bytes from 5,234,833 to 3,723,320. Coast and mountain samples include PNG, lossless WebP, quality-90 WebP, and quality-90 JPEG.
- P01-T06 complete. Built raster PMTiles and XYZ from the same tile bytes. Confirmed HTTP `206`, matching `Content-Range`, and a stable `ETag` locally. Chose XYZ for the Phase 02 local basemap.
- P01-T07 complete. Two fresh builds produced identical manifests, including all 78 tile hashes and the PMTiles archive hash. The source, pipeline outputs, and proof site are under the ignored processing directory.
- P01-V01 passed. Seven coordinate checks and 71 interior borders passed. Visually reviewed the source and tile comparisons. Both map formats passed Chromium at 1440 × 900, 390 × 844, and 320 × 640, with keyboard and touch zoom. The production shell navigation and RTL smoke checks passed at the same sizes.
- P01-V01 project checks passed. Pinned Node 26.13.1 and npm 11.20.0, strict clean npm install with identical lockfile, tests 3/3, data validation, lint, typecheck, and production build. The GIS environment lock resolved in a dry run. The [geospatial pipeline report](docs/geospatial-pipeline.md) contains the commands, browser statistics, and evidence.
- P01-A01 met. Both sources render without requesting the master TIFF. Alignment and zoom limits are recorded. No canonical data or database schema changes. Detailed local terrain remains a future source decision.
- P01-H01 ready for manual PR. Stop before Phase 02 until the user confirms acceptance.

## Phase 00 task history

- P00-T01 complete. Read the Studio 1.0 and Explorer 1.1 blueprints completely. Studio is independent. Explorer provides read-only conventions and exact pins. Studio will have its own runtime, lockfile, sources and build. Preserve the supplied blueprint and ignore policy as the common Git base. The user selected a local-only progress log and a tracked verification summary.
- Open issue: the supplied Natural Earth I land-cover bundle differs from the approved Natural Earth II basemap. Await a source decision before Phase 01.
- P00-T02 complete. Exact pins resolved in the strict dry run. Verified the official Node Windows archive checksum, extracted the runtime into Studio .tools, and confirmed Node 26.13.1 Lithium and npm 11.20.0. See docs/dependency-audit.md.
- P00-T03 in progress. Created the app configuration, layout, local IBM Plex Sans Arabic fonts and OFL, semantic theme, test runner and data baseline checks. First installation is resolving with strict peers. npm reports the pinned ESLint release is deprecated.
- P00-T04 complete. Configured the source alias and created all ten blueprint directories. Git placeholders preserve empty directories across checkouts.
- P00-T05 complete. Inventory records all five original files, actual product and license. Verified exclusions for the local tracker, master TIFF, generated tiles, processing workspace and credentials. Original raster was not processed.
- P00-T06 complete. Added setup and phase workflow, architecture decisions, changelog and initial issues. Recorded the existing-map mismatch, future GIS tool availability, initial manual PR base and pinned ESLint maintenance notice.
- P00-T03 complete. First strict installation succeeded (388 packages) and produced the standalone npm lockfile. The only reported maintenance warning was pinned ESLint 9.39.5.
- P00-T07 complete. Added map and admin routes, accessible navigation, skip links, static empty states and Arabic route/global error boundaries. Added baseline and shell test coverage. P00-V01 in progress.
- P00-V01 verification. Fresh clone installed with npm ci --strict-peer-deps and preserved its lockfile checksum. Baseline tests 3/3, data validation, lint, typecheck and production build passed. Verified both routes in the in-app development browser and with instrumented Chromium on development and production at 1440×900, 390×844 and 320×640. Both route and root error injection probes recovered via keyboard retry in an isolated production build. See tracked report for exact commands and evidence.

## Phase 00 acceptance and handoff history

- P00-A01 technical criteria met. Clean checkout reproduced the pinned baseline. Browser QA passed. No architectural pin deviations. User acceptance pending.
- P00-H01 Ready for manual PR. Local base main at f82c90b. Local compare codex/phase-00 at d9b69a0. PR link pending from user. Phase 01 authorization pending.
- Commands: npm ci --strict-peer-deps --no-fund --no-audit, npm test, npm run validate:data, npm run lint, npm run typecheck, npm run build, git diff --check, git diff --check main...HEAD. Browser commands, screenshots, error recovery and limits are in [the tracked report](docs/phase-00-verification.md).
- Dataset and database schema changes: none. Source decision MAP-001 remains open. GDAL and PMTiles evaluation is deferred. The pinned ESLint maintenance notice is recorded as DEP-001.
- STOP at Phase 00. Phases 01 through 14 remain Not started.
- Final workspace rerun at d9b69a0: npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit, tests, data validation, lint, typecheck, production build and diff check all exited 0. Working tree clean. The disposable QA checkout was restored to clean tracked contents. Automatic command review blocked its recursive cleanup under Windows Temp.
