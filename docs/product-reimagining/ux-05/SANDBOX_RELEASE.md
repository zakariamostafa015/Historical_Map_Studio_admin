# UX-05 V04 · Disposable publication and restore rehearsal

The owner authorized the remaining UX-05 sandbox verification on 30 December 2026, including fresh reruns required to complete the task. The grant ends at the local owner handoff. Codex is the operator.

| Control | Rehearsal scope |
| --- | --- |
| Destination | Fresh `hms-ux05-v04-*` temporary directory per attempt. A Windows AppContainer gets read-only access to the staged runner and write access to its single empty demo store. The normal development and production launchers retain their existing release controls. |
| Transport | In-process Request and Response with origin `http://127.0.0.1:4235`. Actual Studio HTTP, editor client and published-reader modules. The runner uses zero AppContainer capabilities and starts no listener, browser, worker or shared cache. |
| Inputs | The archived [v7 Atlas fixture](../ux-04/data/atlas-demo-v7.json) and approved [UX-05 additions](data/biography-additions.json). SHA‑256 digests are pinned by the runner. Both demo heads start at revision 0. |
| Intended change | Submit the Saqifa biography passage without its linked citation to exercise rejection. Reattach the exact existing citation and apply bold formatting to that passage. Approve the corrected `characters:abu-bakr-al-siddiq` record revision 51, publish, and read back the same stable block and locator. No historical wording changes are submitted for publication. |
| Permitted operations | The ordered edit, review, rejection, corrected save, approval, release, readback and two restores in `verify-sandbox-release.mjs`. The two expected denials may run at their recorded stages. Import and all other targets are outside this grant. No Git or GitHub operations. |
| Recovery | Restore publication from 0 while retaining the saved draft. Restore draft from 0 while retaining the restored publication. Compare content and serialized hashes separately. Abort on an isolation, fixture, evidence or revision mismatch. Retain the sanitized receipt and remove the dedicated temporary copies after verification. |

## Result

Run `ux05v044e724601` passed on Node 26.13.1. The real filesystem adapter completed nine durable generations and released its write lock. The regular demo’s publish-disabled check remains part of the earlier Studio evidence. [Operation history and full hashes](../../evidence/product-reimagining/UX-05/integrated/sandbox-release.json)

| Check | Workspace | Draft | Published reader | Result |
| --- | ---: | ---: | ---: | --- |
| Starting fixture | 0 | 0 | 0 | Both heads contained the original cited passage. |
| Save and submit incomplete passage | 2 | 1 | 0 | Approval returned `invalid_review_evidence`. Editor rejected record revision 50 at workspace revision 3. |
| Correct evidence and save | 4 | 4 | 0 | Original locator was restored. Publication before approval returned `unapproved_publication`. |
| Approve exact record revision 51 | 6 | 4 | 0 | The public reader still returned the starting snapshot hash. |
| Publish and read back | 7 | 4 | 7 | The v7 published reader returned the approved formatting, stable block and citation. The content diff contained only the target person. |
| Restore publication from 0 | 8 | 4 | 8 | Published content matched the starting content hash. The saved draft’s serialized hash matched its pre-restore hash. |
| Restore draft from 0 | 9 | 9 | 8 | Draft content matched the starting content hash. The published reader’s serialized hash matched its pre-restore hash. |

The Windows token was verified as an AppContainer before the worker resumed. Its only inherited handle was a diagnostics pipe. Both the test write outside the store and the test read from a private sibling were denied. The runner rejected a mismatched destination and an operation outside the sequence. The worker had no repository or production storage paths in its inputs. It sent no network requests. After the final checks the launcher removed its AppContainer profile. The four setup attempts stopped before their first generation. Their empty stores and the successful attempt’s disposable copies were removed after retaining the receipt.

## Reproduction

`node node_modules/typescript/bin/tsc -p tsconfig.test.json` compiles the existing adapters. On Windows with the project’s pinned Node runtime, run `docs/product-reimagining/ux-05/run-sandbox-release.ps1` within a fresh authorization. The launcher stages the compiled code and verified fixture, starts the restricted worker and prints the sanitized receipt. The fixture preparation and worker scripts passed scoped ESLint. PowerShell’s parser accepted the launcher. The positive test exercises the production persistence and HTTP modules through a virtual transport. The phase browser evidence covers the Atlas and Studio screens separately.
