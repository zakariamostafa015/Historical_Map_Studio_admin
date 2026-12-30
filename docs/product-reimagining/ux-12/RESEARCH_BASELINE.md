# UX-12 · Research and baseline

Captured 30 December 2026 on the canonical dataset in `data/` (schema
v7) before implementation. [Receipt](../../evidence/product-reimagining/UX-12/baseline.json)

## Current task, as found

- Studio **اكتمال البيانات** listed six gap groups only (people without
  routes 7, events without a mapped place 7, unmapped locations 9,
  disjoint linked periods 0, missing evidence 2, stale sources 16).
  There was no six-period reconciliation, no walkthrough, and no
  finding for duplicates, missing endpoints, locator precision,
  license restrictions or private labels (`[data-catalog-audit]` and
  `[data-audit-period]` counts were 0 at 1440×900 and 390×844).
- The visitor era cards already counted events per period (Umar:
  5 events, 0 routes, 6 locations, 1 region). The disputed Yarmuk
  event showed its dispute and «الموضع غير معروف», but its empty
  participant list was silently omitted — no heading, no explicit gap.
- The legacy `catalog-coverage` code is the INT migration ledger
  (Explorer rows, waves, dispositions), not an audit of the canonical
  dataset; it was traced and left untouched. INT-09 impact is zero:
  no migration code, schema or adapter changed.

## Six-period reconciliation (canonical `data/`, inclusive windows)

Shared transition years are inclusive, so a boundary event appears in
both neighbouring periods; counts are distinct linked IDs, not raw
totals. 73 linked paths (participants, event places, person places,
event relations, kinship claims, route/event and stop/event links).

| Period | Events | People | Places | Journeys | Citations | Sources | Disputed | Unlocated | No participants | Media |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| العهد المكي 610–622 | 3 | 6 | 6 | 4 | 13 | 3 | 0 | 2 | 0 | 0 |
| العهد المدني 622–632 | 9 | 7 | 12 | 4 | 26 | 7 | 0 | 2 | 0 | 1 |
| خلافة أبي بكر 632–634 | 5 | 3 | 6 | 0 | 5 | 1 | 1 | 3 | 1 | 0 |
| خلافة عمر 634–644 | 5 | 2 | 5 | 0 | 5 | 1 | 1 | 3 | 1 | 0 |
| خلافة عثمان 644–656 | 7 | 5 | 6 | 0 | 9 | 1 | 2 | 2 | 0 | 0 |
| خلافة علي 656–661 | 5 | 3 | 3 | 0 | 7 | 1 | 1 | 1 | 0 | 0 |

Verified clean: no duplicate IDs, no duplicate Arabic names, no
missing link endpoints, no uncited records, no unused citations, no
uncited sources. Editorial status across 235 records: 223 draft,
11 published, 1 without a status field (home curation).

## Gaps recorded, not filled

- **Yarmuk participants**: the only event without participants. No
  existing citation in `data/` names a participant with a precise
  locator, so none was invented; it stays an explicit gap.
- **Uthman death place**: the only event without a linked place.
- **Caliphate journeys**: none in Abu Bakr, Umar, Uthman or Ali
  periods; all 4 journeys are stops-only with 9 undrawn legs.
- **Empty Hijri years** (1–40 AH): 4, 8, 9, 10, 26–34, 37, 38, 39.
- **Media**: 1 asset (Badr, CC BY 2.0, attributed); 19 of 20 events
  have no media. 10 license-restriction rows (media restrictions plus
  no-republish source rights).
- **Locators**: 53 precise (page/narration/archive-id/dataset-version)
  vs 20 broad (section/url) of 73 citations.
- **Apparent precision**: 7 approximate locations carry 5–6-decimal
  modern-reference coordinates; provenance is cited and accuracy stays
  «approximate», but the display precision exceeds the certainty.
- **Private labels in canonical data**: the Phase-09 QA route source
  (`source-phase09-illustrative-route-qa`) and its 3 citations are
  test-geometry records inside `data/`, still cited by the shared
  Hijrah legs. The audit surfaces them; removing or replacing them is
  an owner data decision, not done here.
- **Comparison coverage**: every person has an event; 4 people have no
  documented kinship, 7 no journey, 5 no place association.

## Design decision

Audit surface inside the existing Studio **اكتمال البيانات** panel
(private, Green/manuscript, one collapsed period at a time on phones)
plus explicit visitor gap sections for empty participants/places. No
new visitor screen, no schema/API/dependency/backend change, no
canonical data change: corrections are rehearsed per period in
disposable stores only. Per-phase visual gate superseded by the
owner's UX-08–UX-14 direction; recorded in
[APPROVALS](../APPROVALS.md#ux-12-scope-and-review-record).
