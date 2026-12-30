# UX-05 · Integrated evidence

30 December 2026. The baseline and production-after captures use the packaged v1 data at revision 0. The sourced reader uses the isolated v7 demo at revision 0. The approved design is [Green Biographies 0.1](../../../../product-reimagining/ux-05/VISUAL_REVIEW.md).

| Surface | Desktop before and after | Phone before and after |
| --- | --- | --- |
| Directory | [Before](../baseline-directory-1440x900.png) · [After](read-directory-1440x900.png) | [Before](../baseline-directory-390x844.png) · [After](read-directory-390x844.png) |
| Profile | [Before](../baseline-profile-1440x900.png) · [After](read-profile-1440x900.png) | [Before](../baseline-profile-390x844.png) · [After](read-profile-390x844.png) |
| Studio legacy version gate | [Before](../baseline-editor-1440x900.png) · [After](read-editor-1440x900.png) | [Before](../baseline-editor-390x844.png) · [After](read-editor-390x844.png) |

| Sourced v7 task | Desktop | Phone |
| --- | --- | --- |
| Alias search | [Directory](draft-directory-1440x900.png) | [Directory](draft-directory-390x844.png) |
| Biography and identity | [Profile](draft-profile-1440x900.png) | [Profile](draft-profile-390x844.png) |
| Exact passage evidence | [Evidence](draft-evidence-1440x900.png) | [Evidence](draft-evidence-390x844.png) |
| Person without a mapped association | [Profile](draft-unmapped-1440x900.png) | [Profile](draft-unmapped-390x844.png) |
| Edit a sourced passage | [Editor](studio-editor-1440x900.png) | [Editor](studio-editor-390x844.png) |
| Detect a detached citation | [Editor](studio-missing-evidence-1440x900.png) | [Editor](studio-missing-evidence-390x844.png) |
| Read the same passage in preview | [Working](studio-working-passage-1440x900.png) · [Saved](studio-saved-passage-1440x900.png) · [Published](studio-published-passage-1440x900.png) | [Working](studio-working-passage-390x844.png) |
| Private review | [Approved revision and disabled release](studio-approved-review-1440x900.png) | Scope selector and passage return exercised on phone |

| Width | Directory | Profile | Evidence |
| --- | --- | --- | --- |
| 320 × 640 | [Capture](draft-directory-320x640.png) | [Capture](draft-profile-320x640.png) | [Capture](draft-evidence-320x640.png) |
| 375 × 812 | [Capture](draft-directory-375x812.png) | [Capture](draft-profile-375x812.png) | [Capture](draft-evidence-375x812.png) |
| 430 × 932 | [Capture](draft-directory-430x932.png) | [Capture](draft-profile-430x932.png) | [Capture](draft-evidence-430x932.png) |
| 768 × 1024 | [Capture](draft-directory-768x1024.png) | [Capture](draft-profile-768x1024.png) | [Capture](draft-evidence-768x1024.png) |

## Observations and checks

- PDF pp. 8 and 24 informed the identity strip, short summary, milestones and separate passage evidence. Page 18 informed action and source language. Page 29 informed the existing Studio record form plus exact-passage preview. The directory and profile live inside the Atlas so closing them preserves map state. Studio keeps its existing claim editor and uses a link from the selected citation to reach it. The profile also keeps the existing comparison and genealogy destinations.
- The narrower first pass left most of the biography below the phone fold. The integrated reader now expands the directory and profile panels and leaves room for Natural Earth credit. The Studio preview keeps its scope controls in view as the selected passage scrolls into position. [Read-only browser receipt](browser-read.json) · [Demo browser receipt](browser-draft.json)
- The browser checked the ordinal passage marker, exact source and locator, focus restoration, typed event Back and both biography languages. At six widths it checked that the displayed basemap credit receives pointer input. The production recovery check held the first publication read pending, returned a controlled error, retried once, and cleared an empty query result. [Failure and retry](read-retry-390x844.png) · [Empty results](read-no-results-390x844.png)
- The browser blocked off-origin traffic in the integrated walkthrough. The packaged v1 warm offline check separately exercised the production service worker. Family and comparison also passed their production offline regressions. [Offline profile](offline-profile.png)
- The private browser route allowed only same-origin edit and review requests. Removing the selected citation produced a passage warning. Reattaching it restored the evidence. The saved change altered formatting only. The exact character revision was approved and Studio kept release disabled. Re-reading the demo visitor snapshot at revision 0 produced the original content fingerprint. [Private operation receipt](browser-draft.json)
- Node 26.13.1, Next.js 16.4.6, Playwright 1.63.0 and Chromium 151.0.7922.34 on Windows. Six visitor viewport sizes and phone/desktop Studio were exercised with reduced motion and keyboard or emulated touch. Physical touch, screen reader and warm offline evidence for a structured v7 passage remain unverified.
- The separately authorized V04 AppContainer run passed draft save, incomplete-evidence rejection, exact revision approval, publication, reader readback and both independent restores. See the recorded revisions and full hashes. [Scope and results](../../../../product-reimagining/ux-05/SANDBOX_RELEASE.md) · [Receipt](sandbox-release.json)
