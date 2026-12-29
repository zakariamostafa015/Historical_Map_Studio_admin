# UX-03 · Disposable v7 release rehearsal

The owner authorized run `ux03-v7-01` on 29 December 2026 in this conversation. The grant covers one execution by Codex that local day. The phase evidence is UX-03-V04 and AC11.

| Control | Approved value |
| --- | --- |
| Destination | Fresh `C:/Users/TUF/AppData/Local/Temp/hms-ux03-v7-release-20261229-01`, with `workspace/` as the only writable test store and an isolated compiled runner. |
| Transport | In-process requests with exact origin `http://127.0.0.1:4414`. No browser profile, worker cache, network listener or inherited credentials are used. Production browser checks run separately in a read-only application copy. |
| Input | Synthetic curation scenario plus the packaged map-only baseline, constructed by `curationFixture(6)` in [the fixture](../../../tests/fixtures/ux03-curation.ts). Canonical SHA-256 `dc00b5e1b487308092ba39939ba58075662ce784bdb77db2cf341e85b636a242`. Keep both generation-zero seed heads as the recorded restore targets. |
| Commands | `tsc -p tsconfig.test.json` compiles `scripts/verify-ux03-release.ts` and its imports. Run the compiled script with pinned Node 26.13.1 permission checks, filesystem writes restricted to the disposable workspace and network/child-process permissions withheld. Capture the pre-v7 client and writer from `.tools/ux-03/legacy-v6`. |
| Operations | Check fixture digest and destination, preview and apply additive empty v6 → v7 activation, check old writer and activation-race denials, add a synthetic unlocated place and Home placements with two guided steps, submit/reject/correct/approve, deny appearance-only release and a stale review, publish the approved mixed candidate, read it through modern and legacy published readers, independently restore the publication then the draft, and record both restored fingerprints. |
| Stop conditions | Stop on an existing or redirected destination, missing fixture or legacy adapter, fingerprint mismatch, permission escape, unexpected revision, incorrect response or failed restore. Preserve only sanitized evidence. Stop write operations and leave the isolated fixture available for inspection if a check fails. |

The run records every revision transition and the generation-level writer floor, confirms draft and publication independence, and checks a fake sibling path without visiting or probing any live storage. Any rerun or live operation requires a separate owner decision.

## Observed result

**The single authorized execution aborted before activation.** The runner passed the canonical-path, packaged-input digest, filesystem scope, empty store, legacy module loading, and network and child-process permission preflight. The baseline v6 reader and the additive import preview succeeded. At the first candidate generation write, Node v26.13.1 returned `ERR_ACCESS_DENIED` because its permission model disables the `fsync` API. The workspace adapter cleaned up the unactivated file and its write lock. A separate inspection of the named disposable workspace found zero entries.

| Check | Observed result |
| --- | --- |
| Sandbox path | `C:/Users/TUF/AppData/Local/Temp/hms-ux03-v7-release-20261229-01/workspace`, a regular directory outside both repositories |
| Input fingerprint | `dc00b5e1b487308092ba39939ba58075662ce784bdb77db2cf341e85b636a242` |
| Before and after | Before, empty file inventory with synthetic draft and publication at revision 0. After, empty file inventory with zero committed generations and no active pointer. |
| Activation and publication revisions | No v7 activation and no sandbox publication revision were created. |
| v7 readback and both restores | The executable aborted before these steps. |
| Live isolation | The explicit runner allowlist covered the copied code, packaged inputs and named workspace. Network and child-process permissions were disabled. The runner checked permission for a fake outside path and performed no live reads or writes. |
| Disposition | The one run has been used. The disposable directory remains available for inspection. Rehearsal evidence stays blocked until a separately authorized environment can preserve the adapter’s durable writes. |
