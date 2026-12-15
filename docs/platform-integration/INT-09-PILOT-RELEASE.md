# INT-09 · Asmāʾ pilot release review

The owner accepted the catalog checkpoint PR on 2026-12-15 and authorized pilot preparation and disposable rehearsal. This review records the recommendations for all six legacy inputs. Their editorial decisions are pending, so the approved release manifest contains zero historical records.

## Editorial decisions for sign-off

| Legacy input | Recommendation and evidence | Release dependency |
| --- | --- | --- |
| `persons/asma-bint-abi-bakr` | Confirm `characters/asma-bint-abi-bakr` and keep the Studio ID and record. Studio's existing `evidence-asma-provisions` points to the migration provisions episode. The same account identifies Asmāʾ by name and explains her epithet, Dhāt al-Niṭāqayn. [Al-Bukhārī 3905](https://sunnah.com/bukhari/63/130) | Confirm equivalence and approve the binding and its existing citation. |
| `persons/abu-bakr` | Confirm `characters/abu-bakr-al-siddiq` and keep the Studio ID and record. The full name in Asmāʾ's entry 52 identifies this Abū Bakr, and the migration report identifies him as the companion in the provisions episode. Studio's existing succession citation concerns a separate claim. [Al-Dhahabī, vol. 2, p. 287](https://ablibrary.net/book_content/b/4838/287) · [Al-Bukhārī 3905](https://sunnah.com/bukhari/63/130) | Confirm equivalence and approve the binding with the p. 287 citation. |
| `persons/qutayla-bint-abd-al-uzza` | Create a minimal `characters/qutayla-bint-abd-al-uzza` if approved. The frozen target has no candidate under that ID or the searched Arabic and Latin name variants. Al-Dhahabī names Qutayla al-ʿĀmiriyya. Ibn Saʿd names her in an account of a visit to her daughter. Limit the record to her attested identity and its evidence. [Al-Dhahabī, vol. 2, p. 288](https://ablibrary.net/book_content/b/4838/288?lang=en) · [Ibn Saʿd, vol. 8, p. 198](https://ablibrary.net/book_content/b/18893/198?lang=ar) | Confirm the identity, new stable ID and p. 288 citation. |
| `relationships/rel-asma-bint-abi-bakr-father-abu-bakr` | Approve a parent-to-child father claim from `abu-bakr-al-siddiq` to `asma-bint-abi-bakr`. Use vol. 2, p. 287, the heading of entry 52, which follows the end of Asmāʾ bint ʿUmays's entry. [Al-Dhahabī, vol. 2, p. 287](https://ablibrary.net/book_content/b/4838/287) | Confirm both identities and review the separate father claim and citation. |
| `relationships/rel-asma-bint-abi-bakr-mother-qutayla-bint-abd-al-uzza` | Approve a parent-to-child mother claim from `qutayla-bint-abd-al-uzza` to `asma-bint-abi-bakr`. Use vol. 2, p. 288, the opening paragraph of the page. [Al-Dhahabī, vol. 2, p. 288](https://ablibrary.net/book_content/b/4838/288?lang=en) | Confirm both identities and review the separate mother claim and citation. |
| `sources/siyar-asma-abi-bakr` | Create the bibliographic work for the third Muʾassasat al-Risāla edition, 1405 AH / 1985 CE, and the two separately addressed citations. The catalog and page evidence agree on the edition and pagination. Preserve `ج2، ص287 وما بعدها، أسماء بنت أبي بكر` verbatim in the private intake ledger. Use bibliographic metadata, original paraphrases, exact locators and reference links. [WorldCat edition record](https://search.worldcat.org/title/14763274) · [Numbered transcription](https://babelmadina.com/livre/s_siyar/473) | Owner confirms the edition, both locators and the permitted publication scope. |

The owner is the decision authority for all six rows and may name an editorial reviewer. If a row is deferred, record its rationale, evidence gap, responsible person and revisit condition. Each proposed claim stays out of the release until its endpoints and exact citation are approved. The private coverage journal can map each legacy relationship directly to `relationship-claims`. The existing external-binding target contract supports the three characters and source work. [Studio data contracts](../data-contracts.md) · [Coverage rules](MIGRATION_COVERAGE.md)

Babelmadina labels its numbered OpenITI transcription CC BY-NC-SA 4.0. Permissions for reusing the printed edition's annotations or the Ahlulbayt Library presentation were unverified. The proposed batch uses citation metadata, paraphrases and links. [Transcription and license notice](https://babelmadina.com/livre/s_siyar/473) · [OpenITI release documentation](https://openiti.org/documentation/)

## Manifest and coverage

| Item | Observed state |
| --- | --- |
| Studio freeze | Workspace `58`, saved draft `55`, publication `58`. Both v1 datasets have digest `8291900a73ef4b4b68d5fac44577cf0587c61771be7d70744225533025a75ae4` and zero content differences. |
| Source manifest | 11 Explorer files and 787 unique source keys. Source fingerprint `8c4d0871c623d8dbb837c3727e846b192c9cc7a4f2beecaf01a0346427b8c75f`. Intake ledger fingerprint `97d7044f7da07009a98ab261b6ff960fb4f529a0195f0d4507678756f1e7bf92`. |
| Coverage | 787 pending, zero migrated, merged, deferred, rejected or excluded. There are 403 rows in Wave 1, 369 in Wave 2, two in Wave 3, seven configuration rows and six pilot rows. Two independent runs produced identical coverage reports and identical pilot packets. |
| Approved release | Empty. The review-only manifest records the publication baseline for recovery and the evidence, candidate IDs and dependencies for the six decisions. |
| Private evidence | `.tools/int-09-pilot-release` contains the frozen snapshots, `coverage-1.json` and its replay, `pilot-1.json` and its replay, and `release-manifest.json`. Load the coverage report through **المراجعة → التصدير والاستيراد → معاينة الاستيراد** in Admin. |

## Verification

| Check | Result |
| --- | --- |
| Catalog | Both read-only executions of `catalog-coverage.js` matched every source key and row fingerprint. `manifest-verification.json` records the six unique pilot keys, checksums, dependency order and empty approved batch. |
| Engineering | Node 26.13.1 and npm 11.20.0. `npm test` passed all 105 tests. `npm run lint`, `npm run typecheck`, `npm run validate:data` and `npm run build` passed in the disposable copy. Data validation covered v1–v6 and the v1 seed. `check-boundaries.cjs --strict` reported zero violations over 161 modules, all eight `check-boundaries.test.cjs` fixtures passed and `check-package.cjs` passed. |
| Disposable synthetic rehearsal | `node scripts/verify-catalog-coverage.mjs <disposable copy> <evidence folder> 62562` returned `422` for an invalid reference and unapproved publication, `409` for stale import and approval, and zero changes on repeat. The unsupported claim at record revision `1` was rejected. The corrected record at revision `5` reached publication `19` from saved draft `4`. The Atlas exposed the selected parent and the exact locator. |
| Recovery | Public restore `20` matched the starting content fingerprint and kept saved draft `4`. Draft restore `21` recovered the imported draft while public revision `20` stayed active. Synthetic coverage went from three pending and one deferred to three migrated and one deferred, then returned to its earlier counts while retaining the publication and restore receipts. |
| Browser | Chromium `159.0.8154.58` passed Arabic RTL, keyboard controls and reduced-motion checks in the Admin queue at 1440, 768, 390 and 320 px, including 200% text at 320 px. The desktop Atlas passed the published family and evidence checks. Chromium reported zero page errors. The `synthetic-browser` evidence folder contains screenshots, recorded revisions and all three fixture coverage exports. Physical devices and spoken Arabic assistive technology were outside this run. |
| Production build | `node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62564 <evidence folder>` passed in the disposable copy. The Atlas loaded without editor commands in its assets, published reads returned `200`, and draft, history and writes returned `403`. See `production.log`. |
| Protected files | Matched 97 paths and SHA-256 digests, including live workspace generations, packaged data, Explorer inputs and dependency pins. |

The synthetic rehearsal verifies the workflow. The historical before, after and restore receipts require the approved Asmāʾ batch. The current historical coverage report reflects the frozen baseline.

## Provisional batch preflight

The owner accepted the catalog-wave preparation PR on 2026-12-15 and authorized the Asmāʾ pilot plan. All six editorial decisions still await sign-off. The private all-six candidate stages Qutayla, the source work and two page citations, four external bindings, and two parentage claims. The proposed merges preserve the existing Asmāʾ and Abū Bakr records. The candidate uses the v4 snapshot contract and preserves the six source keys and their full target sets.

| Check | Result |
| --- | --- |
| Refreshed freeze | Workspace `58`, saved draft `55`, publication `58`. Independent coverage and pilot runs matched the previously reviewed reports for all 11 source files and 787 rows. |
| Disposable backup | All 58 committed generations and the active pointer matched the source file digests. Studio read both current snapshots and reopened both revision-zero snapshots from the copy. Backup fingerprint `2de4c788161118278d6ff685bef084066ee3e7ff77b92cb45ec0964cb1cba845`. |
| Candidate diff | Ten additions across both the draft and publication diffs. Import preview validated the candidate, reported zero changes when repeated against the simulated candidate, and measured an apply request of 137,630 bytes. Read-only publication validation found no evidence blockers and identified ten revision review targets. |
| Provisional preflight | Both runs produced fingerprint `67e42cfd19983e467d757818e5c58fb054dc5973c572154a6ccd18000cac7a74`. The manifest uses an unassigned reviewer placeholder. Regenerate it with the owner-confirmed decisions and named reviewer before requesting exact batch authorization. |
| Isolation and tests | All 108 tests and eight boundary fixtures passed on Node 26.13.1 and npm 11.20.0. Lint, v1–v6 data validation and the package audit passed. Strict dependency analysis found zero violations. All 97 protected file digests matched the prior handoff. Historical Admin and Atlas verification, publication and rollback receipts await exact batch authorization. |

Private evidence is in `.tools/int-09-asma-pilot`. Open `pending-editorial-decisions.json`, `provisional-preflight.json`, `proposal-verification.json` and `backup-verification.json` from that directory. The commands use the pinned toolchain and preserve existing backups. Save the coverage and pilot output as UTF-8 `coverage.json` and `pilot.json` beside the preparation script before running it.

```text
npm test
npm run lint
npm run validate:data
node .tools/int-09-asma-pilot/freeze-baseline.cjs
node .tools/tests/scripts/catalog-coverage.js <Explorer-root> <frozen-draft.json> <frozen-published.json> coverage
node .tools/tests/scripts/catalog-coverage.js <Explorer-root> <frozen-draft.json> <frozen-published.json> pilot
node .tools/int-09-asma-pilot/prepare-proposal.cjs
node .tools/tests/scripts/catalog-batch.js <coverage.json> <frozen-draft.json> <frozen-published.json> <provisional-review.json> <proposed-dataset.json>
node docs/platform-integration/verification/check-boundaries.cjs --strict
node --test docs/platform-integration/verification/check-boundaries.test.cjs
node docs/platform-integration/verification/check-package.cjs
```

## Manual checkpoint

Suggested PR title **INT-09 · Review the Asmāʾ pilot evidence and release dependencies**.

Confirm or defer each of the six recommendations and record a reviewer. Authorize only the exact dependency-complete batch for the historical rehearsal. Refresh the baselines and verify a disposable backup prior to applying that batch. Reconcile and review its v4 draft through Admin before publication in the disposable workspace, then confirm the Atlas output and restore both snapshots independently. Live apply and live publication each require separate explicit owner authorization. [Phase brief](phases/phase-09.md) · [Migration strategy](MIGRATION_STRATEGY.md)

Suggested PR title for the preparation checkpoint **INT-09 · Verify the provisional Asmāʾ pilot batch and backup**. Include the refreshed tracker, catalog-wave acceptance and this handoff. Keep the candidate, private snapshot history, decision records and generated verification in the ignored evidence directory.
