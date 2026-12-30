# UX-11 · V04 sandbox release rehearsal

Run 30 December 2026 under the owner's direction to complete UX-08–UX-14
(including each phase's isolated sandbox rehearsal) without asking except
important yes/no decisions. Live publication remains a separate owner
decision and was not performed.

- Store: fresh disposable temporary JSON workspace seeded from the
  canonical dataset in `data/` (schema v7), in-process, no listener, no
  network. The owner's local `.studio-data` workspace was never read or
  written; the disposable dev-editor origin used in V02 was deleted
  after the demonstration.
- Script: [`verify-sandbox-release.mjs`](verify-sandbox-release.mjs) ·
  [Receipt](../../evidence/product-reimagining/UX-11/sandbox-release.json)
- Scenario: mixed-period draft — disputed Yarmuk retitled with summary
  citations removed, Badr media removed, Uthman siege retitled, cited
  GeoNames source last checked in 2019.
  - Approval without the required summary evidence was refused
    (`invalid_review_evidence`); rejection recorded its written reason;
    publication was denied (`missing_workbench_evidence`, then
    `unapproved_publication` after correction) and the published
    fingerprint never moved.
  - Correction restored the citations; the rejected review target was
    refused as stale (`stale_record`) — decisions cannot follow a
    changed revision.
  - Protected imports: conflicting ID and malformed geometry refused
    with both snapshots unchanged; a safe preview added one source on
    paper only, changed no public record, and a wrong fingerprint
    could not apply it (`stale_preview`).
  - All five exact targets (four records plus the home curation
    closure) were submitted and approved with checklist and reason,
    published in the isolated store and read back: four-record diff,
    citations restored, media removed from the event while the home
    artwork survived.
  - Publication restored to revision 0 content while the saved draft
    was retained; draft then restored independently while the restored
    publication was retained. Both restores match starting content.
- The temporary store was deleted by the script's cleanup.
