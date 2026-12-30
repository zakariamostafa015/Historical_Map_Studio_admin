# UX-06 · Green Genealogy 0.1 evidence

30 December 2026 · [Visual decision packet](../../../product-reimagining/ux-06/VISUAL_REVIEW.md) · [Research and starting behavior](../../../product-reimagining/ux-06/RESEARCH_BASELINE.md) · [Browser receipt](proposal-receipt.json)

The browser baseline is the existing app with Asmāʾ’s populated relationship from the static UX-04 fixture. The proposal shows Umar’s researched branch and a fictional Studio claim. These are baseline/proposal comparisons of the task and layout. Final V03 needs the same approved input before and after in the app.

| State | Desktop · 1440 × 900 | Phone · 390 × 844 |
| --- | --- | --- |
| Existing visitor family | [Family](baseline-family-1440x900.png) | [Family](baseline-family-390x844.png) · [List and claim disclosure](baseline-list-390x844.png) |
| Proposed immediate family | [Focused tree](proposal-family-1440x900.png) | [List first](proposal-family-390x844.png) |
| Expanded branch | [Expanded tree](proposal-expanded-1440x900.png) | [Tree on demand](proposal-expanded-390x844.png) |
| Dispute and restricted media | [Two source cards](proposal-dispute-1440x900.png) · [Restricted media](proposal-restricted-1440x900.png) | [Evidence sheet](proposal-dispute-390x844.png) · [Restricted media](proposal-restricted-390x844.png) |
| Existing Studio family claim | [Relationship editor](baseline-editor-1440x900.png) | [Relationship editor](baseline-editor-390x844.png) |
| Proposed Studio relation and cycle | [Editor](proposal-editor-1440x900.png) · [Cycle blocker](proposal-cycle-1440x900.png) | [Editor](proposal-editor-390x844.png) · [Cycle blocker](proposal-cycle-390x844.png) |
| Impact, removal and conflict | [Scoped preview](proposal-preview-1440x900.png) · [Removal impact](proposal-removal-1440x900.png) · [Stale revision](proposal-conflict-1440x900.png) | [Scoped preview](proposal-preview-390x844.png) · [Removal impact](proposal-removal-390x844.png) · [Stale revision](proposal-conflict-390x844.png) |

Additional widths: [320 × 640](proposal-family-320x640.png) · [375 × 812](proposal-family-375x812.png) · [430 × 932](proposal-family-430x932.png) · [768 × 1024](proposal-family-768x1024.png).

## Commands and observed results

| Check | Result |
| --- | --- |
| Browser proposal and baseline | Node 26.13.1, Playwright 1.63.0 and Chrome 159.0.8154.113. Started the existing Next.js 16.4.6 production build on loopback using `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4236`. Then ran `node docs/product-reimagining/ux-06/verify-proposal.mjs http://127.0.0.1:4236` with `STUDIO_CHROMIUM` set to Chrome. Four baseline and six proposal runs passed. RTL, reduced-motion media preference, no horizontal page overflow, 44 px evidence target, touch emulation, keyboard search, focus return with Escape and Back, conflict retention and the three in-memory scopes passed the declared assertions. |
| Retest | Exact search for `نُفَيل` originally focused the first partial match with the keyboard. Ranked exact normalized names first and reran all six widths. Corrected the expanded branch connector so it aligns with al-Khaṭṭāb only, and removed the touch highlight artifact from captures. Reviewed the phone list, dispute and cycle and the wide expanded branch and preview captures. |
| Existing domain regressions | `node node_modules/typescript/bin/tsc -p tsconfig.test.json` then `node --test .tools/tests/tests/genealogy.test.js` passed 5 tests under pinned Node. The last test uses a temporary workspace for a fictional genealogy claim and exercises the existing workspace publish and restore methods. It is separate from the UX-06 V04 rehearsal. |
| Proposal lint and input integrity | ESLint passed for `proposal.js` and `verify-proposal.mjs` with zero warnings. All 22 packaged JSON hashes matched the earlier [UX-04 fingerprint](../UX-04/seed-fingerprint.json). The production baseline denied draft access; the browser enforced GET-only loopback access during app captures. |
| Owner references and gaps | PDFium 5.16.1 rendered pp. 8, 25, 29 and 30 after the owner PDF hash matched the reference index. No new production build was needed for the standalone prototype. Physical touch and assistive-technology tests, full app gesture and history integration, real offline refresh, both adapter scenarios, matched-data V03 and the scoped V04 rehearsal remain pending. |
