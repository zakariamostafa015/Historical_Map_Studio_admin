# UX-10 · Unified Studio workspace

Implemented 30 December 2026 under the owner's direction to work through
UX-08–UX-14 without asking except important yes/no decisions, in the
approved Green/manuscript direction (per-phase visual gate superseded;
design decision recorded in [APPROVALS](../APPROVALS.md#ux-10-scope-and-review-record)).
One canonical dataset in `data/`; no records were added or changed —
the single Badr media asset and its three dependent uses exercise the
whole surface, and no artwork or rights were invented.
[Research baseline](RESEARCH_BASELINE.md)

## Review in the running app

1. Open Studio (`/admin`) → **السجلات**. **لوحة مهام الاستوديو** leads
   the pane: counts from the working copy beside the saved and
   published revisions, the derived **الخطوة التالية**, parked/pending
   counts, collection shortcuts and exact technical values on request.
2. Tap **مكتبة الوسائط**: the list filters to the one asset. Open
   **بدر اليوم** and scroll to **أين تُستخدم هذه الوسائط؟** — غزوة بدر,
   بدر and مختارات واجهة الأطلس with its illustrated fallback, what the
   visitor sees, current display restrictions (no crop, no offline),
   and replacement impact (no second asset exists yet, so the panel
   says what to add first).
3. From the usage list open a linked record, then **العودة إلى السجل
   السابق**; Escape returns to the same filtered row with focus on it.
4. In **مختارات الأطلس**, the Badr artwork's **الرمز عند تعذّر عرض
   الصورة** assigns the illustrated fallback used whenever rights deny
   the image.

Caveat: the owner's local `.studio-data` workspace keeps its own revision
history and is not overwritten by repository changes; the deployed app
serves `data/` read-only with proposal downloads.

## What changed

- Domain (`src/domain/media-usage.ts`, `src/domain/studio-tasks.ts`):
  reconciled media usages across characters/events/locations and home
  artwork; visitor display classification (public link, embed, crop,
  offline) with named rights issues; replacement impact with lost
  rights and home-fallback warning; pure replacement that preserves alt
  text and fallback icons and keeps the replaced asset in the library.
  Dashboard counts and the next-task derivation (reload → conflict →
  parked → issues → review → save → publish-review → browse) come only
  from real workspace state.
- Studio: task dashboard at the top of the records pane with
  scope/revision-labelled counts, next action and shortcuts (media
  library, map, review, completeness, curation); the explorer scope is
  now driven from those shortcuts. Media editor gains the usage /
  rights / replacement section with exact technical values on request;
  replacement stages every dependent use into review, blocked while
  the editor itself is dirty so unsaved values are preserved. Assigning
  media in character/event editors now states the denied-link fallback
  beside the picker.
- Visitor consistency: the media list uses the same safe public-URL
  rule as the location view, hides rejected assets, and shows
  «النسبة غير مسجلة» instead of a blank credit. Home embedding now
  fails closed when the rights-proof citation list is empty, and the
  publication-rollback guard compares rights content only, so restoring
  the published rights is not mistaken for a revocation.
- No schema, API, dependency, backend, auth or data change. Durable
  per-usage display metadata (role, order, focal point) would need a
  versioned contract proposal; recorded as a gap instead.

## Verification

| Check | Result |
| --- | --- |
| V01 · behavior | 138 tests pass (134 prior + 4 new in `tests/media-usage.test.ts`): canonical three-use reconciliation, denied rights / missing credit / missing proof failing closed to illustrated and text fallbacks, replacement impact with lost rights and preserved alt/fallback, dashboard counts and next-task priority. Adapter cases: AC01/AC02/AC03 by existing reader/search tests; AC04/AC05 by media rights and home projection tests; AC06 by usage validation in V04; AC07 by stale-target refusal in V04; AC08 by dashboard scope/revision labelling in V02; AC10 by unchanged typed boundaries (no UI JSON imports added). Loading/empty/error/offline paths unchanged; reduced-motion asserted in V02. |
| V02 · demonstration | [implementation.json](../../evidence/product-reimagining/UX-10/implementation.json): six viewports, touch on phones, keyboard on desktop, reduced motion, dashboard counts/scope/next task, media-library filter to one row, usage list with rights and fallback, linked editor from usage, Escape return to the same row with focus, geometry capture cancel preserving the editor, illustrated fallback assignment in curation, visitor home artwork, zero save writes. |
| V03 · visuals | Before/after 1440×900 and 390×844 plus 320×640, 375×812, 430×932, 768×1024 in the [evidence index](../../evidence/product-reimagining/UX-10/INDEX.md). PNGs local; JSON/MD receipts pushed. Physical phones and assistive technology unverified. |
| V04 · editorial boundary | [Sandbox release](SANDBOX_RELEASE.md): withdrawn-permission embed denial, missing-evidence rejection, stale-target refusal, denied release (`unapproved_publication`), positive publish/readback of the alt-text correction, independent publication and draft restores in a disposable store seeded from `data/`. Never live storage. |

Gates on Linux, Node 26.13.1: `npm test` (138 pass), `npm run
validate:data`, `npm run lint`, `npm run typecheck`, `npm run build`, and
the V02 browser script all pass.

Skills applied: `ui-design-system` and `admin-ux` (one-thing phone
dashboard, next action first, exact values on request), `map-ux` (map
handoff and geometry cancel preserved), `public-explorer-ux` (consistent
media treatment and fallbacks), `historical-research-and-citations` and
`historical-media-iconography` (attribution reachable, illustrated
fallback, no invented artwork), `editorial-integrity` and
`integration-architecture`/`integration-testing` (denied release,
isolated rehearsal, adapter cases), `ux-testing` (six widths,
before/after, touch/keyboard). Tools: Playwright with Chromium headless
shell via the existing harness pattern; no new dependency.

## Gaps

- Only one canonical media asset exists, so replacement has no real
  candidate to stage in the app; the mechanism and impact preview are
  fixture-tested and the panel states the missing step. Adding a second
  rights-cleared asset is the owner's data decision.
- No per-usage display metadata (role, order, crop/focal point, alt per
  use) in schema v7; a versioned contract proposal is the route if the
  owner wants it.
- Dashboard counts cover the eight editorial collections; relationship
  and geometry child rows remain reachable through their parents.

Suggested PR title: **UX-10 · Unified Studio workspace**. Rollback is a
plain revert; no data migration. Live publication remains a separate
owner decision. UX-11 is next under the same authorization.
