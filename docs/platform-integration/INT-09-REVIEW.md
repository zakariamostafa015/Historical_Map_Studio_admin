# INT-09 · Catalog review checkpoint

Suggested local PR title **INT-09 · Reconcile Explorer catalog coverage and rehearse editorial recovery**.

The catalog accounts for 787 inputs from 11 frozen files. It includes 780 historical candidates and seven configuration inputs. All 787 await editorial disposition. The refreshed report identifies 89 rows with candidate mappings and 99 rows with findings for review. No candidate mapping is an editorial approval. [Six historical pilot decisions](INT-09-PILOT.md) · [Coverage rules](MIGRATION_COVERAGE.md)

The private queue is in **المراجعة → التصدير والاستيراد**. Load the catalog report through **ملف JSON → معاينة الاستيراد**. The report records the frozen draft and published revisions, original source keys, candidate mappings, evidence, and active dispositions. Editors open canonical records from the queue and use the existing record review workflow. A changed workspace requires a new coverage report. Publication restore retains the decision history and recomputes the active disposition.

## Verification and recovery

| Check | Observed result |
| --- | --- |
| Engineering | All 105 application tests passed. Pinned lint, typecheck, v1–v6 contract and v1 seed validation, and production build passed. The strict dependency probe found zero violations in 161 modules. All eight boundary fixtures and the integration package audit passed. |
| Historical intake | Workspace 58, v1 draft 55 and v1 publication 58 were frozen. Catalog and pilot report pairs matched byte for byte. The earlier INT-04 pilot proposal fingerprint also matched. Matched all 97 protected paths and SHA-256 hashes across the live workspace, packaged data, Explorer inputs and pins. |
| Admin queue | Chromium 159.0.8154.58 exercised the four filters, source-key search, owning record navigation, return to Review, stale report detection and restored decision history. Verified Arabic RTL and keyboard operation at 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640 with reduced motion. No page errors. |
| Import and validation | Two previews agreed on seven new synthetic records. A broken endpoint and unsupported publication returned 422. The stale import and stale approval returned 409. Repeating the import proposed zero changes and created no new workspace revision. |
| Management, evidence and preview | The normal Characters editor attached the exact parentage locator and showed the documented parent in Working before the saved or published snapshots included it. A separate locator distinguished the two same-name candidate people. The backed-up published dataset contained none of the synthetic records before release. |
| Review and publication | Rejected unsupported claim revision 1 and approved corrected record revision 5. Saved draft 4 reached publication 19 under v6. The Atlas showed the selected parent and the exact locator. One work resolved to the work and both separately cited passages. Three source rows became migrated and one claim stayed deferred for missing evidence. |
| Independent recovery | Public restore 20 recovered the original v1 fingerprint `0bbb4be2006d00d06182bdab3b742931e46bd9fc073677ab32f00e318d95ccfd` and retained v6 draft 4. Draft restore 21 independently recovered the earlier imported draft content while public revision 20 remained visible. Coverage returned to three pending rows and one deferred row and retained the former release decisions. |
| Production | Published reads returned 200. Draft, history and write requests returned 403. The Atlas asset scan found no editor commands. The Admin positive control contained the expected commands. |

The reports and snapshots are in `.tools/int-09-evidence`. In `browser-complete`, the queue screenshots include 200% text at 320 px. The directory also contains rejection and Working preview, the stale report, the published family, the restored coverage, and coverage JSON from all three release stages. `rehearsal-results.json` records exact revisions, response statuses, disposition totals and both public fingerprints. Two disposable runs produced the same results. Browser checks used emulated viewports. Physical devices and spoken Arabic assistive technology were unavailable.

## Local reproduction

Use Node 26.13.1 and npm 11.20.0. Run the commands from the Studio root. Save the local editor's matching draft and published API responses as private `frozen-draft.json` and `frozen-published.json`. Each response carries its snapshot kind, workspace revision, snapshot revision and dataset. The source catalog is read from the sibling Explorer checkout. The report command writes JSON to stdout.

```text
npm run lint
npm run typecheck
npm test
npm run validate:data
npm run build
node docs/platform-integration/verification/check-boundaries.cjs --strict
node --test docs/platform-integration/verification/check-boundaries.test.cjs
node docs/platform-integration/verification/check-package.cjs
node .tools/tests/scripts/catalog-coverage.js <Explorer root> <frozen-draft.json> <frozen-published.json> coverage
node .tools/tests/scripts/catalog-coverage.js <Explorer root> <frozen-draft.json> <frozen-published.json> pilot
```

Follow the [disposable-copy procedure](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows) using a folder named `studio-int09-<32 lowercase hex digits>` under the system temp directory. Copy the full packaged `data` directory and stage the map workers. Set `STUDIO_CHROMIUM` and `STUDIO_PLAYWRIGHT` as needed. The rehearsal script starts its own loopback editor in this copy and requires an empty workspace. Use a new evidence subdirectory for each run.

```text
node scripts/verify-catalog-coverage.mjs <disposable copy> .tools/int-09-evidence/browser-complete 62552
npm start -- --hostname 127.0.0.1 --port 62554
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62554 .tools/int-09-evidence/production
```

## Review gate

The owner reviews the catalog, pilot decisions, queue and verification together. Historical apply and publication require separate approval of the exact batch, source and target fingerprints, verified backup and editorial owners. Wave 1 starts with approved work, locator, identity and parentage dependencies. Places, events and stays follow in Wave 2. Journeys follow in Wave 3, with product defaults assessed separately. [Phase brief](phases/phase-09.md) · [Migration order](MIGRATION_STRATEGY.md)
