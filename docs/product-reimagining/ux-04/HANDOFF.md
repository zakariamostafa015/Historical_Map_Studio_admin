# UX-04 · Atlas and places

> **Superseded data location (30 December 2026).** The separate demonstration catalog and biography-additions files named below were merged into the single canonical dataset in `data/` and removed. See the [consolidation record](../DEMO_DATA_CATALOG.md). Historical counts and receipts below describe the runs as they happened.


Green Atlas 0.1 is implemented on the main Explorer and Studio routes. The owner approved the design on 29 December 2026. This local handoff stops at UX-04-H01. Formal acceptance still requires the separately authorized V04 sandbox rehearsal. [Visual approval](VISUAL_REVIEW.md) · [Approval record](../APPROVALS.md#ux-04-scope-and-review-record)

## What shipped in the code

| Surface | Included in the main application |
| --- | --- |
| Explorer | A viewport-led MapLibre Atlas with category glyphs, numbered clusters, a keyboard-operable chooser for coincident sites, reachable map controls, a collapsible place sheet, historical period and layer controls, and camera and focus return after evidence navigation. Search supports Arabic and English aliases independently of terrain. Unlocated places have full record and evidence access through search and the map drawer. The map draws approximate positions as approximate, and sources distinguish historical reports from modern reference points. Journey controls use the existing Atlas engine. |
| Studio | Search for a place, manage its type, aliases, source evidence, dates and positioning, and follow navigation to the linked person and event editors. Point correction exposes the prior and proposed coordinates on the live map, blocks invalid values, and has independent Apply and Cancel. Working, saved and published previews use the existing revisioned state. Media fields show rights, attribution and the symbol fallback. Existing region/name/geometry controls and per-site appearance remain available. |
| Historical demonstration | A development-only launcher runs the same routes with the v7 fixture, a revisioned private draft and a separate read-only visitor snapshot. The fixture has 19 places, 20 events, 11 people, four family claims, four stop-only journeys, two label-only regions, one CC BY 2.0 photograph and 43 evidence locators. The six periods extend from the opening revelation report to Ali’s death in 40 AH. Ten markers use approximate geographic anchors and nine places have no point. [Locations, provenance, media rights and recovery](CATALOG.md) · [Six-period coverage and UX-05–12 work](../DEMO_DATA_CATALOG.md#ux-04-t01-coverage-and-delivery) |
| Design artifact | The approval prototype remains available for comparison. Its synthetic overlap and simulated editorial states were confined to proposal and test artifacts. Actual Atlas and Admin screenshots in the evidence index come from the main application. [Proposal](VISUAL_REVIEW.md) · [Running-app evidence](../../evidence/product-reimagining/UX-04/integrated/INDEX.md) |

The data contract uses the approved v7 collections and media permissions. No material schema or API evolution was required. The production build serves the existing read-only v1 pack. The demo fixture is opt-in and uses an OS temporary directory that must match the local launcher and editor origin. Demo publication, publication rollback and bulk import are denied. The accepted provider configuration, technology pins and split between the public reader and Admin write service continue to apply. [Dataset v7 contract](../ux-03/CONTRACT_V7.md) · [Demo adapter](../../../src/services/studio/atlas-demo.ts)

## Owner file review

| Group | Paths |
| --- | --- |
| Explorer and projections | `src/app/page.tsx`, `src/public/public-map-workspace.tsx`, `src/public/location-details.tsx`, `src/public/map-shell.tsx`, `src/shared/historical-evidence.tsx`, `src/domain/historical-period.ts`, `src/domain/discovery.ts`, `src/domain/timeline.ts`, `src/services/places/search.ts`. |
| Map | `src/map/map-workspace.tsx`, `src/map/map-workspace.css`, `src/map/studio-map.ts`, `src/map/location-features.ts`, `src/map/location-layers.ts`, `src/map/location-glyph.ts`, `src/map/location-symbol.tsx`. |
| Studio and data boundary | `src/app/admin/page.tsx`, `src/app/api/studio-data/route.ts`, `src/admin/admin-entry.tsx`, `src/admin/admin-shell.tsx`, `src/admin/admin-workspace.css`, `src/admin/admin-editor-sessions.ts`, `src/admin/location-editor.tsx`, `src/admin/draft-panel.tsx`, `src/services/studio/atlas-demo.ts`, `scripts/dev-atlas-demo.mjs`. |
| Historical and testing artifacts | `docs/product-reimagining/ux-04/` contains the v7 fixture, catalog, approval prototype and browser harnesses. `docs/evidence/product-reimagining/UX-04/` contains before and after screenshots and receipts. `tests/atlas-demo.test.ts` adds three targeted regression cases. `APPROVALS.md`, `PROGRESS.md` and `DEMO_DATA_CATALOG.md` record decisions, verification and the six-period plan. |

## Review status

| Gate | Result and evidence |
| --- | --- |
| V01 · Atlas | The running app preserved camera coordinates while switching map layers and basemaps. The reference provider was exercised with controlled tile responses. The run used the existing Natural Earth imagery and both providers’ real credit labels. Live OpenStreetMap tile availability and independent pixel-level georegistration against a reference image remain unverified. [Browser evidence](../../evidence/product-reimagining/UX-04/integrated/INDEX.md) |
| V02 · Functional | Browser evidence covers place and citation return, overlap with keyboard selection, filtering, unlocated search with terrain unavailable, and private positioning and save. The Atlas preserves the existing genealogy, comparison, UX-03 discovery and journey flows. [Verification](../../evidence/product-reimagining/UX-04/integrated/INDEX.md) |
| V03 · Visual | Main application captures span all six requested sizes. The matched comparisons use the same v1 pack on both sides. The v7 screenshots show the richer historical fixture on the same application routes. Physical mobile devices and assistive technology remain unverified. [Before and after](../../evidence/product-reimagining/UX-04/integrated/INDEX.md) |
| V04 · Editorial boundary | The local demo saved a private revision while the visitor stayed on its initial snapshot. Application tests cover release eligibility and the demo’s operation denial. The positive publication, readback, and independent draft and publication restore rehearsal requires a separate scoped owner grant. A03 remains open for that evidence. [Scoped grant rules](../APPROVALS.md#disposable-editorial-rehearsal) |
| Contract and adapters | AC01, AC02, AC03 and AC06 coverage comes from the existing port and validation tests, the packaged walkthrough and the real isolated JSON adapter run. AC09 adds a historical v7 fixture round-trip and v6 projection alongside the existing v1–v7 cases. AC10 still uses the existing domain, reader and writer boundaries and tests. The port double provides deterministic scope, request and error cases. The browser scopes exercise the actual local JSON adapter and packaged reader. [New contract tests](../../../tests/atlas-demo.test.ts) · [Adapter matrix](../FRONTEND_ARCHITECTURE.md) |

The initial photo coverage is Badr. Other locations, people, events and journeys use symbols where a verified image is unavailable. Editor marker choices use site category and the existing appearance controls. Arbitrary per-place image placement inherits the rules of the approved v7 usage model. Early Basra, the Trench, Hudaybiyyah, and several other sites need further geographic verification, and Fustat remains pending an exact historical locator. The demo journeys deliberately stop at source-supported waypoints. The packaged moving-journey regressions use their existing approved v1 data. [Open research](CATALOG.md#open-research)

## Manual PR checklist

- [ ] Review the approved 0.1 design and its running-app evidence. Use the matched Badr pairs for desktop and phone and the v7 snapshots for historical coverage. Inspect the short-screen control layout and phone coordinate editor.
- [ ] Run the checks in the integrated evidence index. Check the two existing UX-01 lint warnings when assessing the repository-wide result. Changed UX-04 files pass scoped lint.
- [ ] Check the historical, geographic and media evidence in the catalog and verify the saved seed receipt. In the private demo, open Badr, change and cancel a candidate point, save a label change, and compare the three preview scopes. The published visitor label stays on revision 0.
- [ ] Review the file groups above and record the owner-managed PR reference and decision after manual review. Record the separately granted V04 rehearsal and its receipt before marking A03 complete.

For recovery, exit the isolated loopback launcher to resume the packaged reader. Keep any temporary demo root whose drafts are needed for review. The immutable v1 copy and the two prior v7 fixture versions are identified by hash in the catalog. Use the owner-managed PR for application rollback if needed. [Backup and recovery](CATALOG.md#recovery-and-reconciliation)
