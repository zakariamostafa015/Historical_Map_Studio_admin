# UX-12 · Catalog audit

Implemented 30 December 2026 under the owner's direction to work through
UX-08–UX-14 without asking except important yes/no decisions, in the
approved Green/manuscript direction (per-phase visual gate superseded;
design decision recorded in [APPROVALS](../APPROVALS.md#ux-12-scope-and-review-record)).
One canonical dataset in `data/`; no records were added or changed —
the per-period claim corrections exist only inside disposable
verification stores, and unsourceable gaps stay explicit.
[Research baseline](RESEARCH_BASELINE.md)

## Review in the running app

1. Open Studio (`/admin`) → **المراجعة** → **اكتمال البيانات**. Above
   the existing gap lists, **تدقيق الفهرس عبر الحقب الست** reconciles
   each period by distinct linked events, people, places, journeys,
   citations and sources, with disputed/approximate counts and named
   gaps (no journey, no participants, no place, unlocated). Each
   period shows a walkthrough from a person and from an event —
   relatives, location or explicit gap, journey or explicit gap, and a
   precise source locator. Every listed record opens its responsible
   editor.
2. Below the periods, **نتائج التدقيق** groups duplicates, missing
   endpoints, uncited records/citations/sources, broad locators,
   apparent precision beyond recorded certainty, license restrictions,
   stops-only journeys, comparison-coverage gaps and private/test
   labels inside the canonical data. Empty groups say so plainly.
3. Visitor: an event with no documented participants or no linked
   place now states the gap explicitly (try وقعة اليرموك under
   خلافة عمر, and مقتل عثمان for the missing place) instead of
   silently omitting the section. Era walking, disputed and unlocated
   states are unchanged.

Caveat: the owner's local `.studio-data` workspace keeps its own
revision history and is not overwritten by repository changes; the
deployed app serves `data/` read-only with proposal downloads.

## What changed

- Domain (`src/domain/catalog-audit.ts`): derived projections only —
  six-period reconciliation by distinct linked IDs, person/event
  walkthroughs that follow stored links or name the gap, and findings
  for duplicates, missing endpoints, uncited/unused evidence, broad
  vs precise locators, invented precision, license restrictions,
  trace continuity, comparison coverage, private labels, editorial
  statuses and empty Hijri years. Citation extraction recurses into
  nested biography/provenance/narrative lists.
- Studio: `CatalogAuditPanel` inside the existing completeness panel;
  collapsed period/finding details keep phones one-thing-at-a-time;
  rows open the responsible editor through the existing handler.
- Visitor: explicit participant/place gap sections in
  `EventHistoryConnections`; no false pin, no invented participant.
- No schema, API, dependency, backend, auth or data change. The legacy
  INT `catalog-coverage` ledger was traced and left untouched
  (zero INT-09 impact).

## Verification

| Check | Result |
| --- | --- |
| V01 · behavior | 147 tests pass (142 prior + 5 new in `tests/catalog-audit.test.ts`): six-period reconciliation, distinct IDs, explicit disputed/unlocated/participant-less/journey-less gaps, precise vs broad locators, license and private-label findings, walkthroughs ending in a precise locator or named gap, fingerprint stability and pure-projection proof, synthetic broken copy reported not repaired. Adapter cases: AC01 by visitor unavailable/failed-update in V02; AC04/AC05/AC06 by unchanged typed boundaries and denied approval/release; AC09 by lossless fingerprint; AC10 by no UI JSON imports; AC11 by the V04 rehearsal. Error/empty/loading/offline/reduced-motion outcomes covered in V02. |
| V02 · demonstration | [implementation.json](../../evidence/product-reimagining/UX-12/implementation.json): six viewports, touch on phones, keyboard on desktop, reduced motion, audit periods and findings, audit field traced to its editor, approval blocked by missing evidence (`invalid_review_evidence`), one correction per period changing only its intended draft record, visitor era walk across all six periods, person-entry and event-entry paths, disputed/unlocated/explicit-gap states, unavailable and failed-update retention, published fingerprint unchanged throughout. |
| V03 · visuals | Before/after 1440×900 and 390×844 plus 320×640, 375×812, 430×932, 768×1024 in the [evidence index](../../evidence/product-reimagining/UX-12/INDEX.md): six period summaries, dense findings, disputed/unlocated Yarmuk, private editor from audit, person entry. PNGs local; JSON/MD receipts pushed. Physical phones and assistive technology unverified. |
| V04 · editorial boundary | [Sandbox release](SANDBOX_RELEASE.md): denied release, approval without evidence refused, rejection reason, per-period corrections, dependent media retained, positive publish/readback, independent publication and draft restores in a disposable store seeded from `data/`. Never live storage. |

Gates on Linux, Node 26.13.1: `npm test` (147 pass), `npm run
validate:data`, `npm run lint`, `npm run typecheck`, `npm run build`,
and the V02 browser script all pass.

Skills applied: `historical-research-and-citations` and
`historical-domain-modeling` (period reconciliation, precise locators,
gaps left visible, nothing invented), `genealogy-modeling` (kinship
step or explicit gap), `historical-media-iconography` (license and
attribution findings), `admin-ux` and `public-explorer-ux` (private
audit vs visitor explicit gaps), `editorial-integrity` and
`integration-testing` (evidence before approval, denied release,
isolated rehearsal), `ux-testing` (six widths, before/after,
touch/keyboard). Tools: Playwright with Chromium headless shell via
the existing harness pattern; no new dependency.

## Gaps

- Yarmuk still has no documented participants and Uthman's death no
  linked place: no existing citation supports adding either, so both
  remain recorded gaps for owner research, not invented fills.
- The Phase-09 QA source and its 3 citations remain inside canonical
  `data/`, cited by the shared Hijrah legs; the audit surfaces them as
  private labels. Removing/replacing them changes owner data and
  needs his yes/no.
- No caliphate-period journeys and 16 empty Hijri years (4, 8–10,
  26–34, 37–39) remain coverage gaps; 20 broad locators await
  edition-level verification; 7 approximate locations display
  5–6-decimal modern-reference coordinates.
- The correction step in V02 used the same workspace edit operation
  the record editor saves with; audit-to-editor navigation itself was
  driven in the UI by keyboard and touch.

Suggested PR title: **UX-12 · Catalog audit**. Rollback is a plain
revert; no data migration. Live publication remains a separate owner
decision. UX-13 is next under the same authorization.
