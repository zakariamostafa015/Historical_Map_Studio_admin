# INT-02 local verification and handoff

Suggested PR title **Add v2 snapshot compatibility and a deterministic migration rehearsal**.

Studio reads v1 and v2 snapshots through the same contract. An editor can preview a format-only upgrade and apply it to a saved draft, then publish separately. V2 adds reviewed external identity bindings. The existing generation history supports draft and publication restores across both formats. The private rehearsal report joins the frozen Explorer inputs to the intake ledger and exposes candidates, conflicts, citations and inline anchor positions in Admin. [Phase decisions](phases/phase-02.md) · [Admin workflow](../phase-guide.md#int-02--rehearse-a-snapshot-upgrade-and-review-a-binding)

## Verification evidence

| Check | Result |
| --- | --- |
| Intake reconciliation | All 11 file hashes and 787 row keys and hashes matched. The report includes the empty media input, 6 genealogy configurations, 1 settings object and 201 inline anchor positions. All 787 real inputs remain pending. Two equivalent runs produced identical report bytes and identical upgrade proposal bytes. |
| Compatibility and recovery | Tests exercised v1 missing `shared-route-legs`, a saved v1 generation alongside v2 history, v2 import/export round trips, envelope-only publication, an idempotent retry with no new generation, fingerprint and revision rejection, interrupted activation, and independent draft and publication restores. The legacy generation's bytes matched after the mixed-version rehearsal. |
| Binding integrity | Tests exercised same-name candidates, collection-scoped source identity, source/citation splits, duplicate bindings, missing targets and citations, unsupported versions, and lossy Explorer input. An amended binding required a fresh review of its exact revision. |
| Admin and public | Chromium 159.0.8154.58 exercised the report at 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640 with Arabic RTL, keyboard controls, reduced motion and touch emulation at the two phone widths. The synthetic walkthrough covered all six Admin capabilities. The first candidate was rejected with a reason. The corrected binding was approved at record revision 6, visible in local publication 8 and absent after publication restore 10. The saved draft remained on v2 at revision 9. No browser page errors were recorded. |
| Production and boundaries | The public bundle check found no editorial commands in the loaded atlas assets. The production adapter returned 200 for the published snapshot and 403 for draft reads, history and writes. The strict import probe and its fixtures passed. |
| Application gates | Node 26.13.1 and npm 11.20.0. A fresh pinned install, lint, typecheck, all 76 application tests, v1/v2 data contract validation and the production build passed. |
| Isolation | All 96 protected file digests matched, covering the live workspace, bundled data, Explorer inputs and both projects' dependency manifests. |

The browser evidence uses a synthetic namesake pair and one synthetic locator. Actual historical eligibility, the INT-04 pilot and its claim evidence await the relevant owner approvals. Physical phone and manual Arabic screen-reader verification were outside this run.

## Reproduce locally

Use the pinned runtime from the Studio root. The tests create their own disposable workspaces. Prepare a separate temporary checkout for the writable browser rehearsal and use the packaged v1 seed for the production check. [Disposable workspace setup](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows)

```text
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm run lint
npm test
npm run validate:data
npm run typecheck
npm run build
node docs/platform-integration/verification/check-boundaries.cjs --strict
node --test docs/platform-integration/verification/check-boundaries.test.cjs
node docs/platform-integration/verification/check-package.cjs
```

Use a fresh copy under the system temporary directory named `studio-int02-<hex>`. Run `node scripts/verify-integration-migration.mjs prepare <disposable-copy>` from the Studio root to add the synthetic fixtures to the copy. Then start `npm run dev:edit -- --port 62403` inside the copy. Capture the initial `draft` and `published` API responses from that loopback origin as JSON files before any write. Run the compiled rehearsal from the Studio root after `npm test`.

```text
node .tools/tests/scripts/rehearse-integration.js "../Islamic History" draft.json published.json > report.json
node .tools/tests/scripts/rehearse-integration.js "../Islamic History" draft.json published.json --proposal > proposal.json
node scripts/verify-integration-migration.mjs verify http://127.0.0.1:62403 .tools/int-02-evidence/browser report.json
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62404 .tools/int-02-evidence/production
```

For the final command, serve the production build on loopback port 62404. Set `STUDIO_PLAYWRIGHT` and `STUDIO_CHROMIUM` to the installed Playwright package and Chromium executable for both browser commands. The local `.tools/int-02-evidence` directory holds the 11-file report, format upgrade proposal, logs, fingerprints, and screenshots of the report, binding evidence, rejection, retirement review and released v2 atlas.

The owner handles the manual PR and phase acceptance. INT-03 requires separate authorization. [Progress and approvals](PROGRESS.md)
