# The single canonical dataset · first revelation through 40 AH

**Owner rule (30 December 2026).** There is one dataset: the owner's data in
[`data/`](../../data), schema v7, one JSON file per collection. It is what the
deployed app shows, what Studio edits, and what every phase extends —
genealogy, events, characters and everything else are added onto this same
visible dataset. No demo catalog, review seed, isolated catalog or dataset
switcher exists. The owner said the multiple datasets confused him and that
the data is experimental: whatever is edited or added must be visible to him
in the repository and the deployed app, never hidden in a local-only seed.
[Owner decision](APPROVALS.md#single-canonical-dataset--30-december-2026)

Working, saved-draft and published snapshots are revisions of this one
dataset, not separate datasets. A local `.studio-data` workspace keeps its
own revision history of the same data and is not overwritten by repository
changes; the deployed app serves `data/` read-only. Disposable sandbox
stores in verification scripts are test mechanics seeded from `data/` (see
[`scripts/canonical-dataset.mjs`](../../scripts/canonical-dataset.mjs)),
never a second dataset. Synthetic records stay in clearly named test
fixtures (`tests/fixtures/`), and version-upgrade tests derive a v1
projection from the canonical dataset at runtime instead of storing a copy.

## Consolidation record · 30 December 2026

Before consolidation three variants existed: the v1 seed in `data/` (what the
deployed app showed: 4 characters, 3 events), the cumulative v7 catalog in
`docs/product-reimagining/ux-04/data/atlas-demo-v7.json` (visible only
through the isolated demo launcher), and the UX-05 biography additions
overlay. They were merged into `data/` and the variants and the demo
launcher/switcher were removed:

- The cumulative catalog supplied the base records, including the UX-07
  siege contributors and the four relationship claims.
- The UX-05 biography profiles, aliases and citations were merged into
  their people.
- Every seed-only record was kept: 23 citations, 8 sources and the Uhud
  participant `assoc-battle-of-uhud-uthman-ibn-affan`.
- On shared records, citation and source ID lists are the union of both
  variants, and the seed's source-date `originalText` was preserved where
  the catalog had dropped it. The catalog's later wording wins elsewhere;
  the three English event summaries it had already dropped stay dropped
  (recoverable from Git history).
- The one deliberate drop is the 19 illustrative QA route vertices from the
  old seed. Waypoints may only exist on drawn legs, and the cumulative
  catalog made every route stops-only and undrawn rather than fabricate a
  path; restoring them would redraw an invented line. They remain in Git
  history before this consolidation.

| Collection | Old seed (v1) | Catalog (v7) | Canonical now |
| --- | ---: | ---: | ---: |
| characters | 4 | 11 | 11 |
| events | 3 | 20 | 20 |
| event-participants | 6 | 28 | 29 |
| event-locations | 6 | 25 | 25 |
| locations | 6 | 19 | 19 |
| location-names | 0 | 4 | 4 |
| regions | 1 | 2 | 2 |
| routes | 2 | 4 | 4 |
| route-segments | 5 | 7 | 7 |
| shared-route-legs | 2 | 2 | 2 |
| route-waypoints | 19 | 0 | 0 (QA vertices, see above) |
| person-locations | 2 | 6 | 6 |
| route-event-links | 2 | 4 | 4 |
| route-stop-event-links | 0 | 2 | 2 |
| event-relations | 0 | 3 | 3 |
| relationship-claims | 0 | 4 | 4 |
| external-identity-bindings | 0 | 0 | 0 |
| home-curations | 0 | 1 | 1 |
| media | 0 | 1 | 1 |
| sources | 12 | 8 | 16 |
| citations | 33 | 45 (+5 biography) | 73 |
| maps | 2 | 2 | 2 |
| map-styles / label-styles / settings / editorial-reviews | 0 | 0 | 0 |

No historical record was lost. Stable IDs, citations, locators, uncertainty,
source-date precision and calendar, and missing geometry are preserved.

## Data delivery in every phase

At T01 of each phase, name the existing records and any additions,
corrections or links needed to exercise the phase. Additions go directly
into `data/` through the typed contract, sourced and cited, preserving
stable IDs, source dates, exact locators, rights and missing geometry.
Record unsupported or unreviewed additions as research gaps instead of
inventing them. Use the owning Studio editor and scoped preview to
demonstrate corrections and review. A prototype, screenshot fixture or
automated test alone does not satisfy the walkthrough requirement; the
handoff names the launch command, stable visitor links and matching Studio
records on this dataset.

## Coverage and remaining research gaps

The coverage target is unchanged: a substantial linked dataset across the
six owner-selected periods, approximately 610–661 CE (first revelation and
early Meccan years; Hijrah and Medinan years; Abu Bakr; Umar; Uthman; Ali
through his death in 40 AH). The consolidated dataset now carries that
material in the open: 20 events from the first revelation to Ali's death,
with varying precision (year, month, ranges), disputed and approximate
dates, absent geometry for unlocated sites, and directed event relations
crossing periods. Known gaps to keep visible rather than fill by invention:

- No undated events exist yet; the undated group is exercised by synthetic
  test fixtures until a sourced undated record is researched.
- Several Hijri years between 1 and 40 AH have no event; empty years are
  honest gaps, not slots to fabricate.
- Genealogy is four relationship claims; the 40-person tree from UX-06 was
  a fictional design study, not owner data, and was not merged.
- Only one media record exists, with reviewed rights; every other visual
  slot is missing until an asset and its usage rights are reviewed.
- Route geometry is undrawn (stops-only) wherever the path itself is not
  sourced; named stops and gaps stay distinct.

Research assignments per period from the earlier catalog plan remain valid
as assignments onto this dataset. Never fill a target by fabricating
records, dates, geometry or citations.
