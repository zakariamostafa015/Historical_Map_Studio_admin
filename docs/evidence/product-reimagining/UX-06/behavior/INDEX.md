# Full family tree · behavior verification

30 December 2026 · Historical Map Studio · [Revised design direction](../../../../product-reimagining/ux-06/OVERVIEW_REVIEW.md) · [Run receipt](receipt.json)

These captures record the pre-redesign renderer. The current harness now verifies the [approved fitted canvas](../visual-fit/INDEX.md).

| Behavior | Desktop keyboard · 1440 × 900 | Phone touch emulation · 390 × 844 |
| --- | --- | --- |
| All 40 people initially available in the existing tree renderer | [Default](default-1440x900.png) | [Default](default-390x844.png) |
| One person selected, other rows dimmed | [Selection](one-selected-1440x900.png) | [Selection](one-selected-390x844.png) |
| Closest ancestor at 7 and 9 generations · 6th cousin, twice removed | [Comparison](shared-ancestor-1440x900.png) | [Comparison](shared-ancestor-390x844.png) |
| No common ancestor · separate branches, display depth raised from 8 to 10 | [Separate branches](separate-ancestries-1440x900.png) | [Separate branches](separate-ancestries-390x844.png) |

The production build ran on Node 26.13.1 and npm 11.20.0. Use `npm.cmd run build`, then `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4238` and `node docs/product-reimagining/ux-06/verify-tree-behavior.mjs http://127.0.0.1:4238` with `STUDIO_CHROMIUM` pointing to Chrome. Playwright 1.63.0 and Chrome 159.0.8154.113 verified the two sizes with zero page errors or horizontal page overflow. The harness used the real public route, browser-only fictional branches appended to the checked static v7 fixture, GET-only access and a read-only server that denied draft access. The 40 people belong to this test fixture. The production reader still shows whichever records the selected snapshot contains.

Scoped ESLint, `tsc --noEmit --incremental false`, and the production build passed. Six focused genealogy checks passed after compiling with `tsc -p tsconfig.test.json`. They cover 7th-, 8th- and 9th-generation common ancestors, separate lineages, ties, edge case kinship categories, rejected evidence, legacy snapshots and a 4,000-person lineage. The focus run excludes the workspace publish/restore test. No live storage or authoring commands were accessed.

The shared preview uses the same component and stays scoped to the selected Studio person. This verification covers the public production route. Physical touch, a screen reader, cross-adapter preview, matched-data final visual acceptance and V04 remain phase work. The existing row-based tree requires scrolling when it is taller than the inspector. The [proposed canvas](../../../../product-reimagining/ux-06/overview-design.html) is a visual study for fitting an overview into more space.
