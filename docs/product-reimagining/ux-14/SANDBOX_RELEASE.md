# UX-14 · Sandbox release rehearsal (V04)

Run 31 December 2026 under the owner's completion authorization for
UX-08–UX-14. Disposable temporary JSON workspace seeded from the
canonical dataset in `data/`, in-process: no listener, no network, no
live storage, never the owner's `.studio-data`.

Script: [verify-sandbox-release.mjs](verify-sandbox-release.mjs) ·
Receipt: [sandbox-release.json](../../evidence/product-reimagining/UX-14/sandbox-release.json)

Sequence and outcome:

1. A draft edit strips Yarmuk's summary citations. The published
   snapshot — the only offline-cacheable content — is untouched.
2. Release before approval is denied (`missing_workbench_evidence`);
   approval without evidence is refused (`invalid_review_evidence`);
   rejection records its reason.
3. The correction restores exactly the removed evidence; the draft
   returns to the published content and publication never moved.
4. A further cited title correction is submitted, approved against
   the exact target `events:event-yarmuk@6`, published at revision 8
   and read back with its citations intact. Published diff is exactly
   `events:event-yarmuk`.
5. Independent restores: publication rollback to revision 0 keeps the
   draft; draft rollback to revision 0 keeps the restored
   publication. Both contents match their baselines exactly.

The same boundary is also exercised through both adapters in
`tests/adapter-handoff.test.ts` (HTTP wiring and a direct in-memory
adapter): denied release, stale edit and malformed edit return the
same typed codes, and publish/readback/restores match.

Live publication remains a separate explicit owner decision. This
rehearsal is sandbox integration evidence only.
