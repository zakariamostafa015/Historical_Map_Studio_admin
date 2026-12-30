# UX-11 · Review and recovery

Implemented 30 December 2026 under the owner's direction to work through
UX-08–UX-14 without asking except important yes/no decisions, in the
approved Green/manuscript direction (per-phase visual gate superseded;
design decision recorded in [APPROVALS](../APPROVALS.md#ux-11-scope-and-review-record)).
One canonical dataset in `data/`; no records were added or changed —
the mixed-period draft exists only inside disposable verification
stores. [Research baseline](RESEARCH_BASELINE.md)

## Review in the running app

1. Open Studio (`/admin`) → **المراجعة**. With saved changes pending,
   **النشر المحلي** now leads with a blocked-release summary: how many
   await approval, how many evidence items are missing, how many sit
   outside the publication scope, and that the visitor still sees the
   published revision. Open any review card: field comparison and
   claim locators as before, then **السجلات المعتمدة على هذا السجل**
   and a decision-effect statement naming the exact record revision,
   the published revision the visitor still sees, and the correction
   path after rejection. Editing an approved record needs a new
   decision; approval never publishes by itself.
2. Scroll to **استعادة النسخ أو تجاهل التعديلات**: discard, draft
   restore (with each revision's date and changed-record count) and
   publication rollback now live together, each labelled independent
   of the others. Draft restore moved here from the export pane,
   which now points to it.
3. In **التصدير والاستيراد**, downloads name their scope and revision
   and state they are read-only. Choosing an import file validates a
   plain `.json` name and shows name and size; the preview summarizes
   additions by collection, states that nothing changed yet and the
   visitor still sees the published revision, and keeps the exact
   base revision and fingerprint on request. A refused import lists
   its issues beside the file control with the unchanged-data
   guarantee.
4. Visitor: the atlas shows a loading status, an unavailable state
   with retry when no publication has loaded, and — when a reconnect
   refresh fails — keeps the last publication on screen and says which
   revision it is, with a retry. Private draft states never reach it.

Caveat: the owner's local `.studio-data` workspace keeps its own
revision history and is not overwritten by repository changes; the
deployed app serves `data/` read-only with proposal downloads.

## What changed

- Domain (`src/domain/review-recovery.ts`): derived projections only —
  dependent records for a reviewed record, import-preview additions
  summary, safe import filename, draft-restore options with history
  metadata, release-blocker counts, and visitor publication status
  (current / update-failed / unavailable).
- Studio: review cards show dependencies and decision scope,
  consequence and recovery path for every status; the publish section
  summarizes blockers with counts and the next step; conflict recovery
  states its scope and paths; one unified independent recovery
  section holds discard, draft restore and publication rollback;
  import preview summarizes additions, fingerprint and the
  nothing-changed guarantee, refused imports render their issues
  inline (`previewImport` now returns typed issues), unsafe filenames
  are refused before reading, and exports name scope and revision.
- Visitor: loading, unavailable-with-retry and failed-update states
  are distinct; reconnecting re-reads the publication and a failed
  refresh retains the last publication with its revision named. The
  status banner no longer clips under the map controls on phones.
- No schema, API, dependency, backend, auth or data change. Revision
  tokens, error shapes, import compatibility and lossless export were
  checked as found and preserved.

## Verification

| Check | Result |
| --- | --- |
| V01 · behavior | 142 tests pass (138 prior + 4 new in `tests/review-recovery.test.ts`): dependency/import/restore/blocker projections, unsafe filenames, read-only lossless export round-trip, malformed geometry and invalid locators refused unchanged, approval without evidence refused, reject with reason, stale target, wrong fingerprint, denied release, independent restores. Adapter cases: AC01 by visitor unavailable/failed-update states in V02; AC06 by protected-import tests; AC07 by stale target and stale-edit recovery in V01/V02; AC08 by single-flight decisions and read-only export; AC09 by lossless round-trip; AC10 by unchanged typed boundaries (no UI JSON imports added); AC11 by the V04 rehearsal. Loading/empty/error/offline/reduced-motion outcomes covered in V02. |
| V02 · demonstration | [implementation.json](../../evidence/product-reimagining/UX-11/implementation.json): six viewports, touch on phones, keyboard on desktop, reduced motion, blocked-release counts, comparison dependencies/effect, unified recovery, safe import preview with no public change, reject unsupported change with reason, approval blocked by evidence, correction and resubmission, stale target refused, stale-edit recovery path, visitor unchanged plus unavailable and failed-update states. |
| V03 · visuals | Before/after 1440×900 and 390×844 plus 320×640, 375×812, 430×932, 768×1024 in the [evidence index](../../evidence/product-reimagining/UX-11/INDEX.md). PNGs local; JSON/MD receipts pushed. Physical phones and assistive technology unverified. |
| V04 · editorial boundary | [Sandbox release](SANDBOX_RELEASE.md): approval without evidence refused, rejection reason recorded, stale target, conflicting/malformed imports refused unchanged, wrong fingerprint refused, denied release, positive publish/readback of the mixed draft, independent publication and draft restores in a disposable store seeded from `data/`. Never live storage. |

Gates on Linux, Node 26.13.1: `npm test` (142 pass), `npm run
validate:data`, `npm run lint`, `npm run typecheck`, `npm run build`,
and the V02 browser script all pass.

Skills applied: `ui-design-system` and `admin-ux` (one-thing phone
review, scope/effect before action, exact values on request),
`ux-testing` (six widths, before/after, touch/keyboard),
`historical-research-and-citations` and `historical-domain-modeling`
(disputed claim, exact locators and uncertainty preserved; no record
invented), `editorial-integrity` and
`integration-architecture`/`integration-testing` (evidence before
acceptance, revision-bound decisions, denied release, isolated
rehearsal, adapter cases). Tools: Playwright with Chromium headless
shell via the existing harness pattern; no new dependency.

## Gaps

- The correction step in V02 used the same workspace edit operation
  the record editor saves with, rather than re-entering citations
  through the editor form; the reject/resubmit/approve decisions
  themselves were driven in the UI by keyboard and touch.
- Conflict comparison (unsaved edits overlapping a newer saved draft)
  keeps its existing surface, now with a scope/effect statement; the
  demonstrated stale path is the stale-workspace recovery, and the
  merge logic remains covered by its existing tests.
- Draft-restore options name date and changed-record count from
  workspace history; there is still no per-revision record diff
  preview before restoring, and adding one is a presentation choice
  for a later phase, not a contract need.

Suggested PR title: **UX-11 · Review and recovery**. Rollback is a
plain revert; no data migration. Live publication remains a separate
owner decision. UX-12 is next under the same authorization.
