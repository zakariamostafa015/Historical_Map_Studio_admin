# UX-08 · Events and historical time

Implemented 30 December 2026 under the owner's direction to work through
UX-08–UX-14 without asking except important yes/no decisions, in the
approved Green/manuscript direction (per-phase visual gate superseded;
design decision recorded in [APPROVALS](../APPROVALS.md#ux-08-scope-and-review-record)).
One canonical dataset in `data/`; no records were added or changed in this
phase — the existing 20 events through Ali's death (40 AH) exercise the
whole surface, and unsourceable additions were recorded as gaps instead.
[Research baseline](RESEARCH_BASELINE.md)

## Review in the running app

1. Open the Atlas, tap **الخط الزمني والأقاليم**. Period cards show the
   Gregorian window and event count; the event list is present before any
   year is chosen, with participant summary and place status per card.
2. Enter year **٢** (Arabic numerals; **٠** is rejected), filter category
   **معركة**, then open **سجلات غير مؤرخة (0)** — discoverable with an
   honest empty state, since canonical data has no undated records.
3. Search **مقتل علي** while year 2 AH is selected: the event view offers
   an explicit choice — move to the event year (40 AH) or stay — and
   browser Back restores year 2 with the event still selected.
4. Open **وقعة اليرموك**: no map button and an explicit no-false-pin
   note. Open **غزوة بدر**: **إظهار مواقع الحدث على الخريطة** focuses its
   mapped places. Event details show the source date first and the
   approximate overlap in the other calendar second.
5. In Studio (`/admin`, local editor), open **الهجرة إلى المدينة** →
   **روابط الأحداث** → **إضافة رابط حدث**: an empty target and a duplicate
   Badr link are rejected inline; retargeting to Uhud shows the direction
   preview from both ends. The date section explains time-filter impact;
   a reversed range is an inline error.

Caveat: the owner's local `.studio-data` workspace keeps its own revision
history and is not overwritten by repository changes; the deployed app
serves `data/` read-only. Studio edits made locally therefore do not
appear in the deployed app until the owner publishes/exports them through
his own workflow.

## What changed

- Visitor: period cards with range + counts; event list without a year;
  participant summary and mapped/unlocated/no-place status on cards;
  discoverable undated group with honest empty state; explicit reversible
  outside-year choice (move/stay); optional event map focus and
  no-false-pin statement; converted-overlap row in event details;
  Arabic labels for all canonical participant/location roles.
- Studio: inline broken-link rejection (missing/unknown/self/duplicate)
  with correction guidance and both-ends direction preview; incoming
  links labelled; time-filter impact explanation and reversed-range /
  zero-year error states in the event date editor; canonical roles in
  role pickers; illustration-rights and citation-locator notes.
- Domain: pure projections in `src/domain/event-time.ts` (period counts,
  converted overlap, place status, participant summary, relation/date
  issue codes). No schema, API, dependency, backend or data change.

## Verification

| Check | Result |
| --- | --- |
| V01 · behavior | 131 tests pass (123 prior + 8 new in `tests/event-time.test.ts`): western/Arabic-Indic/Eastern numerals, year zero, source vs converted dates, undated group mechanism, distinct Arabic roles, no-pin status, broken-link codes, reversed range, AC09 round-trip. Adapter cases: AC01/AC03/AC04/AC05 covered by existing reader/search/history tests and the V02 Back-restoration run; AC06 by broken-link validation tests; AC09 by round-trip; AC10 by unchanged typed boundaries (no UI JSON imports added). Loading/empty/error/offline/reduced-motion: existing snapshot retry and offline paths unchanged; reduced motion asserted in V02; empty undated and empty filtered states shown. |
| V02 · demonstration | [implementation.json](../../evidence/product-reimagining/UX-08/implementation.json): six viewports, touch on phones, keyboard on desktop, Arabic-numeral year, outside-year stay/move, restored selection, event-to-map, no false pin, Studio rejection + correction preview with zero save writes. |
| V03 · visuals | Before/after 1440×900 and 390×844 plus 320×640, 375×812, 430×932, 768×1024 in the [evidence index](../../evidence/product-reimagining/UX-08/INDEX.md). PNGs local; JSON/MD receipts pushed. Physical phones and assistive technology unverified. |
| V04 · editorial boundary | [Sandbox release](SANDBOX_RELEASE.md): broken-link rejection, denied release (`unapproved_publication`), positive publish/readback of an event correction, independent publication and draft restores in a disposable store seeded from `data/`. Never live storage. |

Gates on Linux, Node 26.13.1: `npm test` (131 pass), `npm run
validate:data`, `npm run lint`, `npm run typecheck`, `npm run build`, and
the V02 browser script all pass.

Skills applied: `ui-design-system` and `map-ux` (period cards, one-thing
phone panel), `public-explorer-ux` (explicit reversible time choice,
restored selection), `admin-ux` (inline rejection, correction preview),
`historical-domain-modeling` and `historical-research-and-citations`
(source precision/calendar preserved, gaps not filled),
`historical-media-iconography` (illustration rights note, no invented
image), `editorial-integrity` and `integration-testing` (denied release,
isolated rehearsal, adapter cases), `ux-testing` (six widths, before/after,
touch/keyboard). Tools: Playwright with Chromium headless shell via the
existing harness pattern; no new dependency.

## Gaps

- No undated event exists in canonical data; the group is mechanism +
  honest empty state until a sourced undated record is researched.
- Empty Hijri years (4, 8–10, 16, 18–24, 26–34, 37–39) and Yarmuk's
  missing participants remain research gaps, not filled by invention.
- Only one rights-reviewed media record exists; other events stay textual.

Suggested PR title: **UX-08 · Events and historical time**. Rollback is a
plain revert; no data migration. Live publication remains a separate
owner decision. UX-09 is next under the same authorization.
