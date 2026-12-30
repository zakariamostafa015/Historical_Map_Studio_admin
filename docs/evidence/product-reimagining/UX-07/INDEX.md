# UX-07 · T01 baseline and design evidence

The historical application and the review-only prototype have separate evidence. Each uses existing Studio records. The prototype also projects the new siege citations through the typed comparison service. [Research](../../../product-reimagining/ux-07/RESEARCH_BASELINE.md) · [Visual decision](../../../product-reimagining/ux-07/VISUAL_REVIEW.md)

| Task | Running historical app | Green Comparison 0.1 proposal |
| --- | --- | --- |
| Two people at the Hijrah | [Desktop](baseline-two-1440x900.png) · [Phone](baseline-two-390x844.png) | [Desktop](proposed-two-1440x900.png) · [Phone](proposed-two-390x844.png) |
| Four people and a missing role | [Desktop](baseline-four-1440x900.png) · [Phone](baseline-four-390x844.png) | [Desktop](proposed-four-1440x900.png) · [Phone](proposed-four-390x844.png) |
| Exact report and direct kinship | [Siege role desktop](historical-siege-1440x900.png) · [Siege role phone](historical-siege-390x844.png) | [Abyssinia spouse evidence desktop](proposed-relationship-1440x900.png) · [Phone](proposed-relationship-390x844.png) |
| Studio contributor and evidence gap | [Desktop](studio-current-1440x900.png) · [Phone](studio-current-390x844.png) | [Desktop](proposed-studio-1440x900.png) · [Phone](proposed-studio-390x844.png) |

The four-person [baseline](baseline.json) and [proposal](proposal.json) cover 1440×900, 768×1024, 430×932, 390×844, 375×812 and 320×640 using Playwright 1.63.0 and Chrome 159.0.8154.113 on Windows. The baseline exercised the four-person limit and Arabic alias عتيق, and reproduced an English role key in Saqīfa. The proposal checked in-place replacement, roster visibility during scrolling, exact source disclosure, focus return and simulated missing-citation correction and retry. The historical app loaded both new contributors at revision 0 and across Working, Saved Draft and Published on desktop and phone. Both browser runs allowed only same-origin GET, with reduced motion and touch emulation on phones.

To inspect the source additions in the [running historical catalog](http://127.0.0.1:4231/#compare=uthman-ibn-affan,ali-ibn-abi-talib,hasan-ibn-ali), find **حصار عثمان** and open **استشهادات الدور** for ʿAlī or al-Ḥasan. In [Studio](http://127.0.0.1:4231/admin), open the same event in **السجلات** and expand **معاينة مقارنة الشخصيات**.

```powershell
npm.cmd run validate:data
node --test .tools/tests/tests/character-comparison.test.js .tools/tests/tests/atlas-demo.test.js
node docs/product-reimagining/ux-07/serve-proposal.mjs 4232
# In a separate shell with the pinned Node and STUDIO_CHROMIUM set:
node docs/product-reimagining/ux-07/capture-baseline.mjs http://127.0.0.1:4199 http://127.0.0.1:4231 docs/evidence/product-reimagining/UX-07
node docs/product-reimagining/ux-07/capture-proposal.mjs http://127.0.0.1:4232 docs/evidence/product-reimagining/UX-07
```

The baseline origins are two isolated development copies before and after the data additions. The regular Atlas demo launcher with `--biographies` uses the updated catalog. See the [prior fixture fingerprint](../../../product-reimagining/ux-07/RESEARCH_BASELINE.md#scope-and-verification) for recreating a matched prior run.

Dataset validation, six focused tests and lint for the review scripts passed. PDFium 5.16.1 rendered the supplied PDF pages 8, 25, 26 and 30 after its SHA-256 matched the project index. This milestone has no production screen build, real offline run, physical-device test, assistive-technology run or release rehearsal. Those remain later verification.

## Implemented review

| Approved screen | Running app after implementation |
| --- | --- |
| Two and four people | Two [desktop](implemented-two-1440x900.png) and [phone](implemented-two-390x844.png). Four [desktop](implemented-four-1440x900.png) and [phone](implemented-four-390x844.png). See the T01 pairs above for the previous app and approved proposal. |
| Extra widths | [Tablet](implemented-four-768x1024.png) · [430 px](implemented-four-430x932.png) · [375 px](implemented-four-375x812.png) · [320 px](implemented-four-320x640.png) · [320 px enlarged text](implemented-reflow-320x640.png) |
| Direct kinship and source locator | [Desktop](implemented-evidence-1440x900.png) · [Phone](implemented-evidence-390x844.png) |
| Working copy of the siege contributor | [Desktop](implemented-studio-working-1440x900.png) · [Phone](implemented-studio-working-390x844.png) |

```powershell
npm.cmd test
npm.cmd run validate:data
npm.cmd run typecheck
npm.cmd run build
node docs/product-reimagining/ux-07/verify-implementation.mjs http://127.0.0.1:4233 docs/evidence/product-reimagining/UX-07
node docs/product-reimagining/ux-07/verify-private-review.mjs docs/evidence/product-reimagining/UX-07/private-review.json
node docs/product-reimagining/ux-07/verify-packaged.mjs http://127.0.0.1:4235 docs/evidence/product-reimagining/UX-07
```

The [browser receipt](implementation.json) reports the historical v7 app checks. The [read-only build receipt](packaged.json) covers packaged v1, retry and [warm offline reopen](implemented-packaged-offline-390x844.png). The [private review receipt](private-review.json) records the bounded JSON adapter workflow in a clean temporary root. It used only edit and review operations and removed that root when done. See the [owner handoff](../../../product-reimagining/ux-07/HANDOFF.md) for the review routes. The [sandbox release receipt](sandbox-release.json) records the positive V04 rehearsal: publication before approval refused, approved cited correction published and read back with a one-record diff, and both independent restores, in a disposable isolated store. Reproduce with `node docs/product-reimagining/ux-07/verify-sandbox-release.mjs docs/evidence/product-reimagining/UX-07/sandbox-release.json` after compiling the test adapters.
