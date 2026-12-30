# UX-09 · V04 sandbox release rehearsal

Run 30 December 2026 under the owner's direction to complete UX-08–UX-14
(including each phase's isolated sandbox rehearsal) without asking except
important yes/no decisions. Live publication remains a separate owner
decision and was not performed.

- Store: fresh disposable temporary JSON workspace seeded from the
  canonical dataset in `data/` (schema v7), in-process, no listener, no
  network. The owner's local `.studio-data` workspace was never read or
  written; the disposable dev-editor origin used in V02 never saved, so
  no local `.studio-data` directory was created in this tree.
- Script: [`verify-sandbox-release.mjs`](verify-sandbox-release.mjs) ·
  [Receipt](../../evidence/product-reimagining/UX-09/sandbox-release.json)
- Scenario: a cited explanation correction on the shared Hijrah leg
  `shared-hijrah-mecca-thawr` (used by both Hijrah journeys; geometry
  stayed undrawn, endpoints and citations untouched).
  - A stop-event link moved to an undocumented stop (Abyssinia) was
    rejected before persistence (`invalid_dataset`); the draft
    fingerprint was unchanged.
  - A missing-evidence shared-leg edit was submitted and rejected in
    review; the shared-leg impact confirmation named both using journeys.
  - The stale review target was refused (`stale_record`); the exact
    corrected revision was approved, with the home-curation closure
    reviewed alongside.
  - Denied release: publication before approval was refused
    (`unapproved_publication`) and the published fingerprint did not move.
  - Positive publish in the isolated store, readback with a one-record
    diff (`shared-route-legs:shared-hijrah-mecca-thawr`).
  - Publication restored to revision 0 content while the saved draft was
    retained; draft then restored independently while the restored
    publication was retained. Both restores match starting content.
- The temporary store was deleted by the script's cleanup.
