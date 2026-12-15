# INT-09 · Catalog wave preparation

The owner accepted the catalog-wave preparation PR on 2026-12-15 and authorized preparation of the Asmāʾ pilot batch. The [six-row pilot handoff](INT-09-PILOT-RELEASE.md) holds the identity, citation and source-use recommendations awaiting sign-off. The exact disposable rehearsal batch requires separate approval. INT-10 planning follows full INT-09 acceptance.

## Review packets

The frozen catalog consists of 11 source files and 787 source keys. The Studio freeze records workspace `58`, saved draft `55`, and publication `58`, with matching v1 dataset content. All 787 historical and configuration outcomes are pending. The full report and individual packets are in `.tools/int-09-catalog-waves`. Open `packet-index.md` to browse them, or load `coverage.json` through **المراجعة → التصدير والاستيراد → معاينة الاستيراد** in Admin.

| Review sequence | Rows | Packets | Grouping |
| --- | ---: | ---: | --- |
| Asmāʾ pilot | 6 | 1 | Identities, two parentage claims, edition and locators. |
| Wave 1 | 403 | 17 | Source works and locators before people, biographies and relationships. |
| Wave 2 | 369 | 17 | Places and events before participant roles and stays. Media remains in the source manifest with zero rows. |
| Wave 3 | 2 | 1 | Both journey inputs, each with its own traveler, event and route evidence. |
| Configuration | 7 | 2 | Six genealogy view configurations and the product settings object in their own packets. |

Each packet contains up to 25 original input rows, fingerprints, suggested canonical IDs, existing publication bindings, locators, findings, and legacy references. References support review across packets. For example, a participant row points to the person, event and sources. The reviewer selects the dependencies needed for the proposed release. A review packet can produce one or more release batches under the existing publication scopes. [Migration strategy](MIGRATION_STRATEGY.md) · [Identity mapping](ID_MAPPING.md) · [Journey parity evidence](INT-07-JOURNEY-PARITY.md)

Two runs produced identical coverage, pilot and packet artifacts. The 38 packets cover each source key exactly once and reproduce its original content fingerprint. All 2,031 recorded source references resolve within the intake. The existing catalog and pilot reports match the accepted handoff. These checks establish input integrity. Editorial review still establishes identity, historical eligibility and source use.

## Prepare and check a release batch

1. Obtain the editorial decisions and the names of the reviewers. For a proposed release, prepare a private `studio-catalog-batch-review` JSON file with `sourceFingerprint`, `ledgerFingerprint`, and `target` copied from the refreshed coverage report. In `rows`, give each reviewed item's `collection`, `id`, `sha256`, `reviewer`, `reason`, `evidence`, `expectedDisposition` (`migrated` or `merged`), `targets` (one `primary` and any `dependent` typed targets), exact `citations` (`id` and `locator`), and `dependsOn` (required legacy `collection` and `id` pairs). A prerequisite may be in the same batch or have a verified active publication receipt. Record proposed holds, rejects and exclusions separately in the coverage workflow.
2. Prepare the complete candidate dataset for that published baseline through the existing editor or supported snapshot export. Keep candidate and review files in the ignored evidence folder. Run the private preflight against the matching frozen draft and publication. It binds the proposed row mappings and complete draft and publication diffs to a fingerprint, checks citation locators and target IDs, and rejects unrelated draft changes, out-of-scope removals and incompatible publication groupings. Review the actual import and edit requests against the existing 4 MiB limit.
3. Obtain approval of the exact manifest and disposable backup before rehearsing historical records. Use import preview for additions and the owning editors for changes to existing records. Compare the saved candidate's targets and content to the reviewed manifest, check the public baseline revision, and complete exact-revision review before disposable publication. Rehearse publication restore and draft rollback independently. Keep disposable receipts in a separate journal from live receipts.
4. Present the verified batch for separate live draft authorization. If approved, re-freeze and confirm the exact input, manifest and backup before applying. Obtain separate permission to publish the exact reviewed draft. Only actual publication receipts can support active migrated or merged outcomes. Resolve every released target and exact locator against the recorded publication.

The packet and preflight commands read files and write JSON to stdout. Compile with the pinned Node 26.13.1 and npm 11.20.0 toolchain. Run from the Studio root, with the validated draft and published response snapshots from the same workspace revision.

```text
npm test
node .tools/tests/scripts/catalog-coverage.js <Explorer-root> <draft.json> <published.json> coverage [journal.json]
node .tools/tests/scripts/catalog-coverage.js <Explorer-root> <draft.json> <published.json> packets [journal.json]
node .tools/tests/scripts/catalog-batch.js <coverage.json> <draft.json> <published.json> <review.json> <candidate-dataset.json>
```

## Verification

- **Engineering.** All 108 application tests passed, including packet sizing and rejection of stale snapshots, unresolved prerequisites, incorrect locators, and unrelated draft or publication changes. `npm run lint`, `npm run typecheck`, `npm run validate:data`, and `npm run build` passed. Strict dependency analysis across 161 modules, eight boundary fixtures, and the package audit passed. The integrity check matched all 97 protected paths and digests.
- **Disposable browser rehearsal.** Chromium `159.0.8154.58` ran the existing `verify-catalog-coverage.mjs` fixture on loopback port `62566`. A stale preview and stale approval returned `409`. An invalid reference and unapproved publication returned `422`. Repeat import produced zero changes. Corrected record `5` reached synthetic publication `19`. Public restore `20` matched the starting content fingerprint and retained saved draft `4`. Draft restore `21` recovered the earlier draft while public revision `20` remained active. Coverage returned to the previous counts and retained the decision history.
- **Browser evidence.** The `synthetic-browser` folder contains the three coverage reports, screenshots at 1440, 768, 390 and 320 px, a 200% text capture at 320 px and the published family evidence. The fixture verified Arabic RTL, keyboard controls and reduced motion, and reported zero page errors. Physical devices and spoken Arabic assistive technology were outside this run. Historical release and rollback evidence still depends on the approved pilot batch.
- **Read-only production preview.** `verify-integration-boundaries.mjs production` passed against the disposable build on port `62568`. Published reads returned `200`, draft, history and writes returned `403`, and the Atlas assets passed the editor command scan.

## Manual checkpoint

Suggested PR title **INT-09 · Prepare catalog review packets and check batch scope**.

The six pilot editorial decisions and approval of the exact historical batch still gate the historical rehearsal. Review packets for the later waves are available for evidence and identity work. Each live draft apply and publication remains separately authorized. Final acceptance requires all 787 rows reconciled with zero pending, verified release and rollback evidence, and owner sign-off on any outstanding deferrals. [Coverage rules](MIGRATION_COVERAGE.md) · [Phase brief](phases/phase-09.md)
