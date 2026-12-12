# INT-00 verification and local handoff

This audit covers planning documentation, evidence, six local skills and two Studio instruction files. The source audit used filesystem reads. Commands that compiled or exercised the applications ran in disposable copies. All Git/GitHub operations remain with the owner.

## Application baseline in disposable copies

| Check | Historical Map Studio | Islamic History Explorer |
| --- | --- | --- |
| Compile current test and validation programs | Passed with the project-local Node 26.13.1 and pinned TypeScript compiler | Passed with the same pinned runtime |
| Run compiled tests | **68 passed, 0 failed** | **84 passed, 0 failed** |
| Run compiled read-only data validator | **Schema v1 and 21 canonical collections verified** | **11 JSON files and references valid** |
| Production application build and new application browser walkthrough | Outside the planning-only change. UI-08 records its prior successful build and browser checks. | Outside the planning-only change. Phase 10 records its prior successful build and browser checks. |

The disposable Studio copy contained source, tests, scripts, manifests/configs, packaged data and its schema. The Explorer copy included source, tests, scripts, configs and map test assets. Each copy referenced its checkout's installed dependency directory and pinned Node executable. Compiler output stayed in the disposable copy. Workspace tests used their own temporary roots. [Studio prior browser/build evidence](../ui-redesign/UI-08-REVIEW.md) · [Explorer prior evidence](<../../../Islamic History/PROJECT_PROGRESS.md>)

Equivalent commands from the respective disposable roots, using their pinned Node runtime:

```text
node node_modules/typescript/bin/tsc -p tsconfig.test.json
node --test --test-reporter=spec .tools/tests/tests/*.test.js
node .tools/tests/scripts/validate-data.js
```

For Explorer use the same compiler command and substitute .tools/phase02-tests for .tools/tests in the two runtime commands. These were fresh compilations of current source. The historical citations themselves were not independently authenticated.

## Planning checks

The package check passed for 340 local links across the program and agent instructions, 34 program Markdown files, 12 phase briefs, 99 unique task IDs, 22 traced feature decisions and 11 registered skills. All 787 source inputs reconciled to exactly one intake row, including 85 rows with provisional candidate targets. Eight Mermaid diagrams rendered successfully. [Machine-readable check results](evidence/planning-checks.json)

- [Planning-package verifier](verification/check-package.cjs) checks Markdown destinations and anchors, phase IDs and Admin coverage, feature rows and their evidence, skill discovery, the source manifest, every source key and row hash, evidence IDs and candidate target existence. It compares the frozen INT-00 intake against the sibling Explorer checkout. A future migration outcome belongs in a separately versioned report.
- [Import probe](verification/check-boundaries.cjs) scanned 124 modules and 19 Admin→map imports. Baseline mode passed with zero new findings and eight documented edges. Strict mode exited 1 on those same eight edges, providing the INT-01 remediation target. A separate disposable negative fixture failed as expected on an Admin dynamic import, a map re-export of Admin UI, a domain type-only import of map UI and an unclassified computed import. [Exact findings](evidence/admin-imports.json)
- The bundled skill-creator quick_validate.py validated all eleven project skills, including the six new entries. The host Python lacked PyYAML. The validator read PyYAML 6.0.3 directly from a downloaded temporary wheel. Nothing was installed into either repository or host Python. Discovery was checked by folder name, matching frontmatter name and index entry. Runtime selection in a newly opened Codex session was not exercised.
- Diagrams were parsed and rendered locally to SVG in headless Chrome using Mermaid 11.12.0 from a temporary standalone bundle. Browser network loads were blocked. The check asserted nonempty nodes and edges for each figure. Current-state diagrams were cross-checked against the implementation; proposed diagrams use labelled sections. No new application UI was introduced.
- Re-run the documentation checks from the Studio root:

```text
node docs/platform-integration/verification/check-package.cjs
node docs/platform-integration/verification/check-boundaries.cjs
node docs/platform-integration/verification/check-boundaries.cjs --strict
```

## Protected content

SHA-256 before/after comparisons matched **350 Studio** and **188 Explorer** paths, including path-set equality. Studio coverage includes all 131 source files, 22 data files, 59 live workspace files, the schema, tests, scripts, package pins and five original skills. Explorer coverage includes its entire source tree, eleven source datasets, instruction files, blueprints, tests, package pins, docs and public assets within the declared boundaries. [Counts, exclusions and aggregate fingerprints](evidence/protected-files.json)

The manifest excluded Git metadata, installed packages, build/tool caches, raw/processed terrain and the generated public tile tree. The only Studio output exceptions were the integration documentation directory, six named skill directories and the two authorized instruction files. No Git tracking status was queried. No approval, publication, schema command or historical migration was performed.

Open environments are inherited from UI-08: live Arabic screen-reader output, physical Android and iPhone and disposition of the throttled 7 s terrain target. Master blueprint acceptance and INT-01 authorization remain with the owner. [Handoff and approval checklist](ACCEPTANCE.md)
