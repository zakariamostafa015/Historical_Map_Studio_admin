# UX-02 T01 evidence · 28 December 2026

[Visual review v0.1](../../../product-reimagining/ux-02/VISUAL_REVIEW.md) · [Progress](../../../product-reimagining/PROGRESS.md)

## Browser and visual coverage

| Viewport | Current public Atlas | Current read-only Admin | Atlas proposal |
| --- | --- | --- | --- |
| 1440×900 | [Atlas](baseline-atlas-1440x900.png) | [Studio](baseline-studio-1440x900.png) | [Atlas](proposal-atlas-1440x900.png) |
| 768×1024 | [Atlas](baseline-atlas-768x1024.png) | [Studio](baseline-studio-768x1024.png) | [Atlas](proposal-atlas-768x1024.png) |
| 430×932 | [Atlas](baseline-atlas-430x932.png) | [Studio](baseline-studio-430x932.png) | [Atlas](proposal-atlas-430x932.png) |
| 390×844 | [Atlas](baseline-atlas-390x844.png) | [Studio](baseline-studio-390x844.png) | [Atlas](proposal-atlas-390x844.png) |
| 375×812 | [Atlas](baseline-atlas-375x812.png) | [Studio](baseline-studio-375x812.png) | [Atlas](proposal-atlas-375x812.png) |
| 320×640 | [Atlas](baseline-atlas-320x640.png) | [Studio](baseline-studio-320x640.png) | [Atlas](proposal-atlas-320x640.png) |

The current app ran in read-only production mode on loopback using the bundled v1 snapshot. Both routes were RTL with no page overflow at the six sizes. The current public canvas had 714 px visible at desktop, 633 px at 390 and 438 px at 320. The public Arabic search → evidence → return task retained the exact locator, query, focus and camera at desktop and 390 px. The separate production boundary harness verified both entry points, keyboard and reduced motion at four sizes, publication 200 and draft/history/write 403.

The UX-00 warm offline Hejaz region task again reached the error boundary when opening the exact locator in two fresh contexts. Missing chunk requests are recorded. Controls can briefly appear before the error boundary, so the revised probe waits for both a decisive result and a stability interval. [Baseline JSON](baseline.json) · [Offline error](baseline-offline-2.png)

The static proposal passed RTL and horizontal reflow checks for Atlas and Admin at all six sizes. At 1440 and 390, keyboard or touch exercised search pending, offline, empty, result and return, help focus return, and simulated Admin validation, retained input after conflict, media fallback and scope states. This is evidence of the HTML proposal only. [Proposal JSON](proposal.json) · [Paired frames and state links](../../../product-reimagining/ux-02/VISUAL_REVIEW.md)

## Commands and outcomes

| Check | Outcome |
| --- | --- |
| `node --version`, `npm --version`, `npm run build` | Node 26.13.1, npm 11.20.0, Next 16.4.6 optimized build and worker staging passed. |
| `npm run typecheck` | Route generation and TypeScript passed. |
| `npm run validate:data` | v1–v6 contracts and v1 seed, 21 collections, passed. |
| `node --test .tools/tests/tests/discovery.test.js .tools/tests/tests/snapshot-previews.test.js` | 7 of 7 passed. |
| `npm run lint` | Baseline failed on two pre-existing unused variables in UX-01 `prototype/main.mjs:81` and `recovery/audit-browser.mjs:125`. Targeted ESLint with `--max-warnings=0` passed for both UX-02 harness scripts. |
| `node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:4192 .tools/ux-02-boundary` | Production access and isolation passed. Editor mode was excluded because it publishes. [Production report](production-boundary.json) |
| `node docs/product-reimagining/ux-02/baseline.mjs http://127.0.0.1:4192 docs/evidence/product-reimagining/UX-02` | Read-only baseline captured, including the reproduced offline failure. |
| `node docs/product-reimagining/ux-02/verify-proposal.mjs docs/evidence/product-reimagining/UX-02` | Chromium proposal checks passed. |

The browser runs used Windows, Playwright from `.tools/phase-01-browser`, installed Chromium 158.0.8127.109 and device emulation. The production baseline was served with `node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 4192` with the editor enablement variable removed. App assets were local. Physical phones, Safari, Firefox, manual screen reader and a physical keyboard occlusion test remain unverified. Full application verification and final before/after captures happen after implementation.

## Private fixture preflight

Used a fresh system temporary directory with copies of the compiled validators, existing Studio services and bundled seed. The child process environment passed only system and temporary directory variables. Node permissions restricted reads to the copy and writes to its `store`. The process denied off-scope read/write against a synthetic outside path, no network or child processes were granted, and no live path was inspected. The local HTTP contract was tested in-process without binding a server. Output includes only the sanitized receipt.

The real JSON-backed store rejected file synchronization in this restricted process. It stayed at revision zero. A validated private working preview was written and read back in the same allowlisted store. Production published reader and fixture publication both returned the unchanged bundled dataset. The independent draft request and scoped publication request returned 403. The receipt establishes fixture isolation, one approximate year with two claim locators and missing media. It does not establish Admin save, review, restore or visual implementation readiness. [Isolation receipt](private-isolation.json) · [Sources and rights](../../../product-reimagining/ux-02/CONTENT_DELIVERY.md#one-private-source-and-rights-check)
