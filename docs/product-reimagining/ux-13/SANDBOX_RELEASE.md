# UX-13 · V04 sandbox release rehearsal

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
  [Receipt](../../evidence/product-reimagining/UX-13/sandbox-release.json)
- Scenario: the disputed Yarmuk claim loses its summary evidence in the
  draft. The published snapshot — the only content the offline worker
  may cache — never moves until the positive publish.
  - Publication before correction/approval was denied; approval
    without summary evidence was refused (`invalid_review_evidence`);
    rejection recorded its written reason.
  - The correction restored exactly the removed evidence and the draft
    diff returned to empty.
  - A further cited title correction approved, published and read back
    exactly, with its summary citations intact.
  - Publication restore retained the draft; draft restore retained the
    restored publication; both contents match the seed exactly.
