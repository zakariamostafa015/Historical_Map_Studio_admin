# UX-11 · Research and baseline

Captured 30 December 2026 on the canonical dataset in `data/` (schema
v7) before implementation. [Receipt](../../evidence/product-reimagining/UX-11/baseline.json)

## Current task, as found

The mixed draft was seeded into a disposable local editor from `data/`:
the disputed Yarmuk event (15 AH) retitled with its summary citations
removed, the Badr event (2 AH) with its media removed, the Uthman
siege (35 AH) retitled, and the cited GeoNames source marked last
checked in 2019. That produced four changed records, five pending
reviews (the home curation closure joins them) and one publication
blocker, while the visitor kept showing published revision 0.

- Field comparison already worked: changed fields with published vs
  saved values, claim citations with exact locators, and exact record
  values on request. What a review card did **not** show was which
  other records depend on the reviewed record (only deletions showed
  impact), nor the scope, consequence and recovery path of the
  decision itself. Approval reasons existed only as optional notes;
  rejection already required a written reason.
- Blocked release was a disabled publish button plus a blockers list.
  Nothing beside the button counted pending reviews, missing evidence
  and out-of-scope records together, or stated that the visitor still
  sees the published revision and nothing publishes partially.
- Recovery controls were scattered and conditional: discard and
  publication rollback appeared in the changes pane only while dirty
  or rollback-eligible, while draft restore lived in the export pane
  with bare revision numbers. With a clean saved draft there was no
  recovery section at all, and no statement that the three restores
  are independent.
- Import preview showed the diff and an apply hint, but no summary of
  how many records of which collections would be added, no base
  revision or fingerprint, and no explicit "preview changed nothing"
  guarantee. A refused import surfaced as a transient notice away
  from the file control; the file name was never validated or shown.
  Export buttons did not name their scope or revision.
- Visitor: a failed publication read showed one generic message. It
  did not distinguish "nothing loaded yet" from "update failed, last
  publication still shown", and the second state was unreachable —
  the reader ran only on mount and on the error retry. There was no
  loading status for the published records either.
- Protected imports already held: a conflicting ID (409) and
  malformed geometry (422) were refused during preview and both
  snapshots stayed byte-identical. Decisions already could not follow
  a changed revision (`stale_record`), and approval already required
  the evidence checklist. No contract change was needed.

## Design decision

Per-phase visual approval is superseded by the owner's UX-08–UX-14
direction; the approved Green/manuscript direction applies. Review
cards gain a dependency list and a decision-effect statement naming
the exact record revision, the published revision the visitor still
sees, and the correction path. The publish section gains a blocked
release summary with counts. One recovery section in the changes pane
holds discard, draft restore (with history metadata) and publication
rollback, each labelled independent; the export pane points to it.
Import preview gains an additions summary, fingerprint on request,
inline refusal issues and a safe-filename check; exports name their
scope and revision. The visitor distinguishes unavailable, loading
and failed-update states, re-reading the publication when the browser
comes back online and keeping the last publication on failure.
