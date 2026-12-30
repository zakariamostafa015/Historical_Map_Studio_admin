# UX-03 · Fidelity follow-up

30 December 2026. The owner asked to revisit Green 0.1 and use the Studio historical development data for the walkthrough. The comparison uses the later Green Atlas approval for the shared map controls and shell. [UX-03 visual review](../../../../product-reimagining/ux-03/VISUAL_REVIEW.md) · [UX-04 visual review](../../../../product-reimagining/ux-04/VISUAL_REVIEW.md)

## Matched review

| Surface | Approved reference | Before and after in the app |
| --- | --- | --- |
| Atlas Home | [Desktop](../proposed-home-1440x900.png) · [Phone](../proposed-home-390x844.png) | Desktop [before](before-home-1440x900.png) and [after](after-home-1440x900.png). Phone [before](before-home-390x844.png) and [after](after-home-390x844.png). The lead uses a terrain-backed card and displays the real step count. The four shortcuts appear before the other placements. |
| Guided path | [Desktop](../proposed-path-1440x900.png) · [Phone](../proposed-path-390x844.png) | Desktop [before](before-guide-1440x900.png) and [after](after-guide-1440x900.png). Phone [before](before-guide-390x844.png) and [after](after-guide-390x844.png). The numbered controls use the saved step IDs. The running app uses the existing record and evidence actions. |
| Search | [Desktop](../proposed-search-1440x900.png) · [Phone](../proposed-search-390x844.png) | Desktop [before](before-search-1440x900.png) and [after](after-search-1440x900.png). Phone [before](before-search-390x844.png) and [after](after-search-390x844.png). Results open near the toolbar on phones. The field has a prompt and a clear action that returns focus. |
| Studio curation | [Desktop](../proposed-studio-1440x900.png) · [Phone](../proposed-studio-390x844.png) | Desktop [before](before-studio-1440x900.png) and [after](after-studio-1440x900.png). Phone [before](before-studio-390x844.png) and [after](after-studio-390x844.png). The previews share the lead card and report the same four linked steps. |
| Mini Genealogy | [Desktop](../current-contract/mini-genealogy-review-1440x900.png) · [Phone](../current-contract/mini-genealogy-review-390x844.png) | Live historical example for Asmāʾ and Abu Bakr on [desktop](after-mini-1440x900.png) and [phone](after-mini-390x844.png). The example contains two documented nodes and an evidence link. |

The UX-04 dark header, period control, clustered map overlays and attribution treatment guide the running Atlas. The prototype’s continuously editable toolbar search, bottom period rail and default Hejaz framing remain visible differences, as does the Studio prototype’s embedded terrain preview. In the current app the toolbar opens the search field, the period control opens all six choices, the map uses its configured camera and Studio renders the scoped card preview. Mini Genealogy received the approved pale surface and outlined nodes. Its cited projection and full-tree destination are unchanged.

## Open the app with the historical catalog

From the repository root, run the isolated development launcher.

```powershell
& '.tools/node-v26.13.1-win-x64/node.exe' scripts/dev-atlas-demo.mjs --biographies --port 4199
```

Open [Atlas Home](http://127.0.0.1:4199/), then start **من حراء إلى المدينة**. The [first revelation](http://127.0.0.1:4199/#path=hira-to-medina&step=revelation), [Khadīja](http://127.0.0.1:4199/#path=hira-to-medina&step=khadija), [Thawr](http://127.0.0.1:4199/#path=hira-to-medina&step=thawr) and [Hijrah](http://127.0.0.1:4199/#path=hira-to-medina&step=hijrah) have stable links. In [Studio](http://127.0.0.1:4199/admin), select **الخريطة** → **مختارات الأطلس** → **معاينة الزائر**. Switch to **النسخة المنشورة** to inspect the same local demo revision. The development catalog also includes the earlier biography additions. If the review server is already listening on port 4199, use the links directly.

## Verification

- Node 26.13.1, Next.js 16.4.6 and Chrome 159.0.8154.113 on Windows. The [before](before.json) and [after](after.json) receipts identify public revision 0 in both isolated runs. Browser requests were limited to same-origin GET. The after run covered RTL, horizontal overflow, attribution visibility, four shortcuts, entry into the guide, the direct Khadīja step, browser Back and an evidence disclosure at 1440×900, 768×1024, 430×932, 390×844, 375×812 and 320×640. Phone contexts emulated touch. Search clear and the matching Studio preview were checked at desktop and phone widths. Physical phones and assistive technology remain unverified.
- `npm test` passed 122 tests. `npm run validate:data` verified packaged v1 and the v1–v7 contracts. The historical demo passed runtime validation and the v7 projection resolved all four targets with zero curation issues. The fixture comparison found changes only in `home-curations`. [Catalog revision](../../../../product-reimagining/ux-04/CATALOG.md#ux-03-fidelity-follow-up)
- A [focused browser retest](focused.json) checked the direct Khadīja link, return focus after opening a secondary placement, and Asmāʾ’s cited Mini Genealogy at desktop and phone widths.
- Scoped ESLint passed. Repository-wide lint reported the two existing unused variables in the UX-01 prototype and recovery harness. `node node_modules/next/dist/bin/next build` and `node node_modules/typescript/bin/tsc --noEmit` passed in an isolated code copy. The [packaged v1 regression](legacy.json) passed all six widths and the desktop and phone retry, stale continuation, denied storage and held-terrain search cases. The approved Mini Genealogy reference walkthrough also passed at desktop and phone widths. This follow-up exercised the published preview of the isolated seed. It has no new sandbox release receipt.

`public-explorer-ux` informed primary placement, shortcuts, search focus and Back. `ui-design-system`, `map-ux` and `ux-testing` informed the matched RTL layout, map credit and viewport checks. `admin-ux`, `editorial-integrity` and `integration-testing` informed the shared preview, validated references and GET-only walkthrough. Gemini Helium ran as `gemini-helium-high` and identified the Home hierarchy, guide step controls, Mini Genealogy styling and UX-07 data scenarios.

**Manual PR notes.** Suggested title **Restore UX-03 Home and guided discovery**. Review the Home/search presentation and preview changes, the single local curation revision and the new per-phase data evidence requirement. The UX-07 scenarios are ready for T01 after UX-06 acceptance.
