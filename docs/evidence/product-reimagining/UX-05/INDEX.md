# UX-05 · Baseline and Green Biographies 0.1 evidence

29 December 2026. See the [design decision packet](../../../product-reimagining/ux-05/VISUAL_REVIEW.md) and [starting data and research](../../../product-reimagining/ux-05/RESEARCH_BASELINE.md). The baseline uses the read-only packaged v1 snapshot. The proposal illustrates v7-compatible biography content. These pairs document the current task and the proposed experience.

| Surface | Current desktop | Proposal desktop | Current phone | Proposal phone |
| --- | --- | --- | --- | --- |
| Directory | [1440 × 900](baseline-directory-1440x900.png) | [1440 × 900](proposal-directory-1440x900.png) | [390 × 844](baseline-directory-390x844.png) | [390 × 844](proposal-directory-390x844.png) |
| Profile | [1440 × 900](baseline-profile-1440x900.png) | [1440 × 900](proposal-profile-1440x900.png) | [390 × 844](baseline-profile-390x844.png) | [390 × 844](proposal-profile-390x844.png) |
| Studio editor | [1440 × 900](baseline-editor-1440x900.png) | [1440 × 900](proposal-editor-1440x900.png) | [390 × 844](baseline-editor-390x844.png) | [390 × 844](proposal-editor-390x844.png) |

| Interaction or state | Desktop | Phone |
| --- | --- | --- |
| Exact evidence in a long passage | [Evidence](proposal-evidence-1440x900.png) | [Evidence](proposal-evidence-390x844.png) |
| Find a person without a mapped position | [Profile](proposal-unmapped-1440x900.png) | [Profile](proposal-unmapped-390x844.png) |
| Missing locator and working preview | [Blocker](proposal-blocker-1440x900.png) | [Blocker](proposal-blocker-390x844.png) |
| Corrected locator and saved preview | [Saved](proposal-passage-preview-1440x900.png) | [Saved](proposal-passage-preview-390x844.png) |
| Restricted image treatment | [Fallback](proposal-restricted-1440x900.png) | [Fallback](proposal-restricted-390x844.png) |
| Stale revision | [Conflict](proposal-conflict-1440x900.png) | [Conflict](proposal-conflict-390x844.png) |
| Directory feedback | [Loading](proposal-directory-loading-1440x900.png) · [Offline](proposal-directory-offline-1440x900.png) · [Retry](proposal-directory-error-1440x900.png) | [Loading](proposal-directory-loading-390x844.png) · [Offline](proposal-directory-offline-390x844.png) · [Retry](proposal-directory-error-390x844.png) |

| Narrow and transitional sizes | Directory | Profile |
| --- | --- | --- |
| 320 × 640 | [Directory](proposal-directory-320x640.png) | [Profile](proposal-profile-320x640.png) |
| 375 × 812 | [Directory](proposal-directory-375x812.png) | [Profile](proposal-profile-375x812.png) |
| 430 × 932 | [Directory](proposal-directory-430x932.png) | [Profile](proposal-profile-430x932.png) |
| 768 × 1024 | [Directory](proposal-directory-768x1024.png) | [Profile](proposal-profile-768x1024.png) |

## Verification

[Browser receipt](browser.json) records six Chromium sizes, Arabic RTL, reduced motion, horizontal fit, alias matching, citation focus return, related-event Back, unmapped discovery, missing locator, scope selection and save/cancel in the prototype. At desktop and phone widths the prototype also exercised restricted artwork, simulated conflict and loading, empty, offline and retry outcomes. The checked browser used Node 26.13.1, Playwright 1.63.0 and Chromium 151.0.7922.34 on Windows. The v1 offline check used the real local service worker and a warmed browser at 390 × 844. [Screenshot](offline-profile.png)

The first browser pass found a moving citation target on focus. Reserving the rule space removed the shift. A second pass found a 35 px overflow in the 320 px editor. The single-column grid now uses a zero minimum track and the fields can shrink to its width. The final receipt covers both corrections. [Citation before correction](failure-1440x900.png) · [Editor before correction](failure-320x640.png)

The production server used the UX-04 Next.js 16.4.6 build. The baseline compared all 22 packaged hashes to the accepted UX-04 fingerprint. External requests and non-GET methods were blocked for the baseline/proposal program. Proposal saves and review are in memory. Physical touch, on-screen keyboard and screen-reader testing remain pending. Exact offline passage evidence requires the integrated structured biography. [Packaged input fingerprint](../UX-04/seed-fingerprint.json)

Scoped ESLint and the test TypeScript build passed. All 12 existing discovery and history-workbench tests passed, including synthetic snapshot isolation and claim replacement. The full application build belongs to the implementation handoff.

```powershell
$env:PATH = (Resolve-Path -LiteralPath '.tools/node-v26.13.1-win-x64').Path + ';' + $env:PATH
$env:STUDIO_CHROMIUM = (Resolve-Path -LiteralPath "$env:LOCALAPPDATA/ms-playwright/chromium-1234/chrome-win64/chrome.exe").Path
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4215
# Run the next commands in another terminal with the same environment.
node docs/product-reimagining/ux-05/verify-proposal.mjs http://127.0.0.1:4215
node scripts/verify-character-profiles.mjs offline http://127.0.0.1:4215 docs/evidence/product-reimagining/UX-05
node node_modules/eslint/bin/eslint.js docs/product-reimagining/ux-05/proposal.js docs/product-reimagining/ux-05/verify-proposal.mjs
node node_modules/typescript/bin/tsc -p tsconfig.test.json
node --test .tools/tests/tests/history-workbench.test.js .tools/tests/tests/discovery.test.js
```

Use the existing offline verifier’s `offline` mode for this check. Its `verify` mode exercises publication and restoration and requires a separate scoped grant.
