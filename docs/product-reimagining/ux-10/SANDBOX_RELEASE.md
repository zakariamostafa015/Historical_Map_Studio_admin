# UX-10 · V04 sandbox release rehearsal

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
  [Receipt](../../evidence/product-reimagining/UX-10/sandbox-release.json)
- Scenario: the canonical Badr media asset `media-badr-modern` and its
  three dependent uses (`events:event-battle-of-badr`,
  `locations:location-badr`, home artwork `badr-view`).
  - Withdrawing public-link permission denied home embedding — the
    illustrated fallback shows instead — and the edit was submitted and
    rejected in review. The schema itself refuses an empty rights-proof
    citation list (`homeUse.citationIds` requires at least one).
  - The correction restored the published permission and clarified the
    home artwork alt text (a contemporary view, not the battle scene);
    rights, URL, source, attribution and every dependent use stayed as
    published. The stale review target was refused (`stale_record`).
  - Denied release: publication before approval was refused
    (`unapproved_publication`) and the published fingerprint did not move.
  - Positive publish in the isolated store, readback with a one-record
    diff (`home-curations:atlas-home`) and the artwork attribution
    intact.
  - Publication restored to revision 0 content while the saved draft was
    retained; draft then restored independently while the restored
    publication was retained. Both restores match starting content. The
    rollback guard now compares rights content only, so a revision bump
    from restoring the published rights is not read as a revocation.
- The temporary store was deleted by the script's cleanup.
