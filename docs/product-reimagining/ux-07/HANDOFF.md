# UX-07 · Comparison

Green Comparison 0.1 was approved on 30 December 2026. The local implementation uses the cumulative historical v7 catalog with the UX-05 biographies and the UX-07 siege contributors. [Owner decision](../APPROVALS.md#ux-07-scope-and-review-record) · [Research and stable IDs](RESEARCH_BASELINE.md)

## Review in the running app

1. Open the [Hijrah comparison](http://127.0.0.1:4233/#compare=prophet-muhammad,abu-bakr-al-siddiq,asma-bint-abi-bakr,ali-ibn-abi-talib). Manage the four-person roster and replace one person by name or alias. Scroll to another section, then return to Events. The roster remains visible and missing roles are named per person.
2. Open the [Abyssinia comparison](http://127.0.0.1:4233/#compare=uthman-ibn-affan,ruqayya-bint-muhammad) and select **القرابة والنسب**. Open the spouse claim’s evidence and use Escape or **إغلاق** to return to that control. For the [Saqīfa comparison](http://127.0.0.1:4233/#compare=abu-bakr-al-siddiq,umar-ibn-al-khattab,saad-ibn-ubada), expand the event’s locations to inspect its unlocated site.
3. Open the [siege comparison](http://127.0.0.1:4233/#compare=uthman-ibn-affan,ali-ibn-abi-talib,hasan-ibn-ali) and choose **استشهادات الدور**. In [Studio](http://127.0.0.1:4233/admin), open **السجلات** → **الأحداث** → **حصار عثمان** → **معاينة مقارنة الشخصيات**. Switch between Working, Saved Draft and Published with the same roster. **فتح السجل المساهم** opens the owning relationship row. The evidence dialog links to the citation and its source.

The comparison reuses the existing Atlas shell and its return path. Its reading view covers the map while it is open. The event location list is collapsible to keep the per-person roles near the top of the card. Media remains textual in the comparison, with a link to the owning Studio media record when available. [Matched visual evidence](../../evidence/product-reimagining/UX-07/INDEX.md#implemented-review)

## Verification

| Check | Result |
| --- | --- |
| V01 · behavior and contracts | 123 unit/integration tests and the v1–v7 validation passed. The new projection test separates event sites from personal place associations, retains exact direct evidence and rejects unevidenced claims. Existing tests cover ties and malformed IDs. The packaged read-only v1 build passed header, profile and family entry, snapshot retry and reopening a warmed comparison offline. [Packaged receipt](../../evidence/product-reimagining/UX-07/packaged.json) |
| V02 · visitor and editor | Six viewport widths passed the real-data browser run. It checked the four-person limit, replacement, RTL, event return, evidence focus and 200% text on the smallest viewport. The desktop and mobile Studio runs checked removal of the existing ʿAlī citation in unsaved Working, retention in Saved and Published, the citation editor jump and return to the same control. The published snapshot was unchanged. [Browser receipt](../../evidence/product-reimagining/UX-07/implementation.json) |
| V03 · visuals | App captures are paired against the prior app and approved proposal at 1440×900 and 390×844. Other after captures cover 320×640, 375×812, 430×932 and 768×1024. The PDF comparison remains in the approved design packet. Physical phones and assistive technology remain unverified. [Evidence index](../../evidence/product-reimagining/UX-07/INDEX.md#implemented-review) |
| V04 · editorial isolation | A fresh isolated v7 workspace saved the missing-evidence edit, submitted and rejected it, saved a cited correction, refused the stale target and approved the exact corrected record. The published fingerprint stayed unchanged and the ordinary demo release guards denied publication and publication rollback. Positive publication, readback and both restores require a separate scoped grant. [Private review receipt](../../evidence/product-reimagining/UX-07/private-review.json) |

Node 26.13.1, Chromium 159.0.8154.113 and the existing Playwright harness ran on Windows. `npm run typecheck` and `npm run build` passed, including the build’s prebuild and postbuild scripts. Scoped ESLint passed for the implementation and verification scripts. Repository-wide lint still reports the two previously recorded unused variables in the UX-01 prototype and recovery harness. The verification applies to the packaged and local JSON adapters. An independently deployed backend was outside this milestone.

## Manual PR notes

Suggested title **UX-07 · Green Comparison**. Include the shared roster, evidence and comparison components, Atlas navigation and view styles, the Studio scope and editor-session changes, the derived comparison projection and regression, the two sourced contributors, and the review and verification evidence. Code rollback follows the normal owner-managed workflow. The catalog additions are four individually identified records in the local review seed and can be reviewed independently of the screen implementation. No contract migration is needed.

The implementation is available for local review. Positive sandbox release and independent restores remain the V04 checkpoint before phase readiness. The owner controls the PR and UX-07 acceptance.
