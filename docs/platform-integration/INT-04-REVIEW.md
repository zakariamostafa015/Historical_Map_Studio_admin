# INT-04 local verification and handoff

Suggested PR title **INT-04 · Add cited genealogy to Studio**

Studio supports versioned parentage and spouse claims, revision-bound editing from either character, and cited public family views with a stable address. The tree and list run in Arabic RTL and share the Admin preview renderer. The release keeps disputed alternatives outside lineage traversal. [Phase specification](phases/phase-04.md) · [User guide](../phase-guide.md#int-04--edit-and-explore-family-claims)

## Engineering verification

| Check | Observed result |
| --- | --- |
| Application gates | Pinned Node 26.13.1 and npm 11.20.0. Strict install in a disposable copy, lint, typecheck, 85 tests, data validation and production build passed. |
| Contract and graph | Strict v1–v4 reads and exports, no-change upgrade repeat, citation and character references, duplicate spouses, disconnected cycles, shared branches, tied nearest ancestors and iterative traversal of 4,000 people passed. |
| Boundaries | The strict probe found zero violations across 145 modules. Eight probe cases passed. The documentation package accounted for all 11 Explorer inputs and 787 intake keys. |
| Production | Published access returned 200. Draft, history and write attempts returned 403. The inspected atlas assets contained zero editorial command signatures, and Admin supplied the positive control. A new offline tab reopened the family address against the cached packaged v1 snapshot. |
| Data isolation | All 97 protected paths and SHA-256 hashes matched, including the live workspace, packaged data, Explorer inputs, dependency pins and v1–v3 schemas. Historical rehearsal read frozen draft 55 and publication 58. |
| Browser | Chromium 159.0.8154.58 passed the 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640 RTL workflows. Public tree and list, root switch, branch collapse, linked-profile return focus, touch and keyboard activation, 200% text at 320 px, reduced motion and the dispute view without WebGL passed. No page errors were recorded. |

## Admin capability receipts

| Capability | Verified receipt |
| --- | --- |
| Management | Created a synthetic parentage claim in Characters, reopened the same stable claim from the other endpoint and checked the form at all four widths. The workspace test also exercises pending retirement review. |
| Validation | The v4 preview showed zero record changes. The browser rejected a stale approval with 409. Automated checks cover missing endpoints and evidence, duplicates, self-links and cycles. |
| Evidence | Attached the exact synthetic locator, reopened it in the public family list and retained separate citations for the two disputed alternatives. |
| Review | Submitted and rejected the first saved claim with a reason. Approved correction revision 6 and both synthetic alternatives through the editorial queue. |
| Preview | The working preview displayed the corrected evidence while saved and published still showed the prior state. The saved inverse preview resolved the same claim from the parent endpoint. |
| Publication and recovery | Publication 13 exposed three synthetic claims. Restore 14 returned the public snapshot to v1 and retained saved draft 6 on v4. The fixture used a disposable loopback workspace. |

## Historical release and coverage limits

The two read-only rehearsal runs matched byte for byte. All six pilot inputs remain pending and the reports contain zero material changes. The cited edition gives distinct locators for the two propositions. The owner still needs to confirm the identity and citation decisions before authorizing historical apply. [Pilot evidence and dispositions](INT-04-PILOT.md)

The responsive checks used Chromium emulation and accessibility snapshots. Physical phones and spoken Arabic screen-reader output remain unverified.

Synthetic family opening took 469–671 ms across the four browser widths after the profile was ready. In the production atlas matrix, the unthrottled 390 px median was 1,349 ms. The throttled 390 px medians were 8,255 ms and 7,514 ms, compared with 7,070–7,774 ms across the recorded UI-08 runs. The existing 7,000 ms terrain target remains open. The throttled payload stayed at eight tiles and 464,870 bytes. Initial JavaScript transfer measured 676,849 bytes, up 5,060 bytes from the recorded UI-08 phone repeat.

## Reproduce locally

Use the pinned runtime and create a fresh disposable copy named `studio-int04-<hex>` through the [copy setup](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows). Copy the normal packaged seed files into its data directory. Run the setup command from the Studio root, then start the loopback editor in that copy. Start the production server from the normal packaged-seed build.

```text
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm run lint
npm run typecheck
npm test
npm run validate:data
npm run build
node docs/platform-integration/verification/check-boundaries.cjs --strict
node --test docs/platform-integration/verification/check-boundaries.test.cjs
node docs/platform-integration/verification/check-package.cjs
node scripts/verify-family-explorer.mjs prepare <disposable-copy>
npm run dev:edit -- --port 62505
npm start -- --hostname 127.0.0.1 --port 62507
```

With `STUDIO_PLAYWRIGHT` and `STUDIO_CHROMIUM` set when needed, run the browser verifiers from the Studio root. The rehearsal accepts paired snapshot JSON with kind, revision, workspace revision and dataset. Use the private `--genealogy-proposal` mode to emit the review proposal.

```text
node scripts/verify-family-explorer.mjs verify http://127.0.0.1:62505 .tools/int-04-evidence/browser-final
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62507 .tools/int-04-evidence/production-final
node scripts/verify-family-explorer.mjs production http://127.0.0.1:62507 .tools/int-04-evidence/offline
node scripts/measure-phase-13.mjs http://127.0.0.1:62507
node .tools/tests/scripts/rehearse-integration.js "../Islamic History" <draft.json> <published.json> --genealogy
```

Local evidence under `.tools/int-04-evidence` includes `browser-final/family-390.png`, `browser-final/family-320-enlarged.png`, `browser-final/editor-320-fields.png`, `browser-final/disputes-no-webgl.png` and `offline/offline-family.png`. Include the v4 schema, genealogy implementation, verification scripts, tests and phase documentation in the owner-managed PR. The owner checkpoint covers the engineering handoff and disposition of the historical pilot.
