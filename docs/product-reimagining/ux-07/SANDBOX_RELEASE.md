# UX-07 V04 · Disposable publication and restore rehearsal

The owner authorized completing every remaining Product Reimagining phase
(UX-07 through UX-14), committing and pushing each finished phase, on
30 December 2026, and explicitly approved running, building and testing the
cloned repository code the same day. That authorization covers this isolated
sandbox rehearsal. It is not a live publication decision: nothing here touches
the owner's workspace, the deployed site, or any live storage.

| Control | Rehearsal scope |
| --- | --- |
| Destination | Fresh `hms-ux07-v04-*` temporary directory per run, removed when the run ends. The normal development and production launchers retain their existing release controls. |
| Transport | In-process workspace calls only. No listener, browser, worker, network request or shared cache. |
| Inputs | At run time, the archived v7 Atlas fixture; since the 30 December 2026 consolidation the script seeds from the canonical dataset in `data/` instead. Its SHA-256 is pinned in the receipt. Both heads start at revision 0. |
| Intended change | Remove the citation from the `ux07-uthman-siege-ali` participant link to exercise rejection, then save the cited correction (role `associated`, original citation restored), approve the exact record revision, publish, and read back. No historical wording changes are submitted for publication. |
| Permitted operations | The ordered edit, review, rejection, corrected save, stale-target refusal, exact approval, release, readback and two restores in `verify-sandbox-release.mjs`. The runner refuses any operation outside its allowlist before it reaches the workspace. Publication before approval is attempted once and must be refused. Import and all other targets are outside this scope. |
| Recovery | Restore publication from revision 0 while retaining the saved draft. Restore draft from revision 0 while retaining the restored publication. Content equality is checked with the dataset content diff; serialized hashes are compared only where no restore intervened. |

## Result

The rehearsal passed on Node 26.13.1 (Linux). Publication before approval was
refused with `unapproved_publication`. The published content diff contained
only `event-participants:ux07-uthman-siege-ali`, the readback comparison
showed the corrected cited role, and both restores returned their head to the
starting content while retaining the other head. The ordinary demo adapter
still denies publication and publication rollback outside this rehearsal.
[Receipt](../../evidence/product-reimagining/UX-07/sandbox-release.json)

Unlike the UX-05 rehearsal, this run did not use a Windows AppContainer; the
isolation here is a disposable temporary store, an in-process transport and
the operation allowlist. That difference is recorded rather than hidden.

## Reproduction

`node node_modules/typescript/bin/tsc -p tsconfig.test.json` compiles the
existing adapters, then:

```text
node docs/product-reimagining/ux-07/verify-sandbox-release.mjs docs/evidence/product-reimagining/UX-07/sandbox-release.json
```
