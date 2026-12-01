# Phase 12 verification

Phase 12 adds revision-specific local editorial review, dataset maintenance previews and a completeness dashboard. The public map continues to read the published snapshot.

## Verification environment

- Node 26.13.1 and npm 11.20.0. A clean `npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit` preserved the lockfile. The pinned ESLint release emitted its existing support notice during installation.
- A disposable local editor ran at `http://127.0.0.1:3313`. The disposable production build ran at `http://127.0.0.1:3412`. Browser verification used Playwright 1.63.0 and Chromium 157.0.8103.80 because the Browser plugin was unavailable.
- Chromium viewports were 1440 × 900, 390 × 844 and 320 × 640. The two smaller admin checks used touch and reduced motion. The production journey check exercised both motion preferences at all three widths.

## Checks

| Area | Result |
| --- | --- |
| Automated checks | `npm test` passed all 68 tests. `npm run validate:data` verified version 1 and its 21 collections. Lint, type check and production build passed. |
| Editorial workflow | All three admin viewports opened the completeness dashboard and followed a record link. The browser exercised keyboard submission, required checklist confirmation, rejection with a saved reason, resubmission and approval. Publication was disabled until approval. |
| Release and recovery | The public map displayed the approved change after publication. Rolling it back restored the previous public label and retained the saved draft. Restoring an earlier draft produced a new saved revision. Tests covered concurrent approvals, edits that invalidate approvals, invalid evidence, orphan references and publication rollback. |
| Maintenance | Chromium verified a malformed-file rejection, import preview and apply, a saved-draft download, duplicate-location merge and bulk route visibility preview and discard. Unit tests verified preservation of linked event claims, conflicting merge rejection and independent geographic provenance. |
| Production | `node scripts/verify-journeys.mjs http://127.0.0.1:3412 --seed` replayed the two Hijrah journeys at all three widths. Both Medina associations and their narration links appeared in the public character panels. Production draft access returned HTTP 403. |
| Data preservation | Hashes matched for all 55 live workspace files and the lockfile. Only `data/citations.json` and `data/person-locations.json` changed among the 22 bundled files. The legacy atlas opened at draft revision 53 and published revision 54. |

The bundled sample adds two existing Medina person-location associations and the missing Ṣaḥīḥ al-Bukhārī 3926 locator. Abu Bakr’s association retains an unknown date. The sample keeps the two Hijrah journeys and the three existing events. [Sahih al-Bukhari 3926](https://sunnah.com/bukhari:3926)

For manual acceptance, follow the [Phase 12 guide](phase-guide.md#phase-12--review-changes-and-maintain-the-dataset). Test any writes in a disposable loopback workspace.
