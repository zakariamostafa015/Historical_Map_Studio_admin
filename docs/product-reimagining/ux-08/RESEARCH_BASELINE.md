# UX-08 · Research and baseline

Captured 30 December 2026 on the single canonical dataset in `data/`
(schema v7) before any UX-08 change, under the owner's direction to work
through UX-08–UX-14 without per-phase visual gates, implementing in the
approved Green/manuscript direction. [Owner decision](../APPROVALS.md#ux-08-scope-and-review-record)
· [Baseline receipt](../../evidence/product-reimagining/UX-08/baseline.json)

## Chronology in the canonical dataset

- 20 events, first revelation (610 CE, approximate, Gregorian) through
  Ali's death (40 AH, stated, Hijri). 11 characters, 29 participant rows,
  25 event-location rows, 19 locations, 73 citations, 16 sources,
  3 directed event relations, 4 relationship claims.
- Precision variety: 14 point dates and 6 ranges; 18 year-precision and
  2 month-precision (Trench 5/10 AH, Khaybar 7/1 AH); 16 Hijri and
  4 Gregorian source calendars. Certainty: 10 stated, 7 approximate,
  3 disputed (Yarmuk 13–15 AH, Alexandria 25 AH, Uthman's death 35–36 AH).
  Disagreements stay visible as disputed ranges, never collapsed.
- Empty Hijri years between 1 and 40 AH: 4, 8–10, 16, 18–24, 26–34,
  37–39. These are honest research gaps; no event was fabricated to fill
  them in this phase.
- Absent geometry: 9 of 19 locations have no geometry. Seven events have
  no mapped place at all (first revelation, Abyssinia, Yamama orders,
  Yarmuk, Qadisiyya context, Uthman's death, Basra approach); Uthman's
  death has no event-location row. These must show no false pin.
- Yarmuk has no participant rows; every other event has at least one.
- Cross-period directed links: Hijrah → Badr (`hijrah-badr`), Uthman's
  siege → Uthman's death (`siege-uthman-death`), Basra approach → Kufa
  mission (`basra-kufa-mission`), each cited. Wide approximate ranges
  (Jerusalem accord and Qadisiyya context, 634–644 CE) overlap several
  owner periods; the period filter is an overlap test and does not narrow
  the source date.
- No undated events exist. The undated mechanism is exercised by a
  synthetic test fixture only, per the single-dataset rule.

## Baseline behavior (before screenshots)

Before captures at 1440×900 and 390×844 are in the
[evidence index](../../evidence/product-reimagining/UX-08/INDEX.md).
Observed gaps that UX-08 closes:

1. Period choices were plain labels with no Gregorian range or event
   count, and the event list only appeared after choosing a year.
2. The undated group never rendered on canonical data (zero undated
   records), so it was undiscoverable.
3. Timeline cards had no participant summary or place/geometry status.
4. Canonical participant/location roles (`participant`, `leader`,
   `subject`, `support`, `negotiator`, `context`, `origin`, `stop`) had
   no Arabic labels and rendered as raw English keys; Studio role pickers
   treated them as custom roles.
5. An event outside the selected year offered only "go to event year"
   with no explicit stay choice or reversibility explanation, and no
   optional map focus / no-geometry statement in the event view.
6. Studio event-relation editing showed no inline rejection for a
   missing, self, unknown or duplicate target and no direction preview
   from both ends; a reversed date range had no error state; the editor
   did not explain time-filter impact.

Already working and preserved: Arabic-Indic and Eastern numeral year
entry, year-zero rejection, calendar switching with approximate-overlap
notes, historical-progress vs year-snapshot modes, category filters,
source-date text with original wording, participant/place/relation
evidence disclosures, Studio source-date/calendar/range/participant/
location-role/illustration/locator editing, three preview scopes, and
Back-restored selection (year, filters, event) through the atlas history.
