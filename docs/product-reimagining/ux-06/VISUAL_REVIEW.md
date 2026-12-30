# Green Genealogy 0.1

30 December 2026 · UX-06 T01 · **Pending explicit visual approval.**

[Interactive desktop and phone proposal](proposal.html) · [Screenshots and verification](../../evidence/product-reimagining/UX-06/INDEX.md) · [Current app and historical research](RESEARCH_BASELINE.md)

## Screens for approval

| Surface | Desktop · 1440 × 900 | Phone · 390 × 844 |
| --- | --- | --- |
| Full genealogy from the person profile | Open on a top-to-bottom graph focused on one person. Put parents above, children below and the spouse claim in its own action below the graph. Keep search, center and fit near the view switch. Expand a single branch and put its newly available evidence beside that relation. | Open on immediate relationships in a single readable list. Open **الشجرة** on demand. The actions remain visible and the graph can be used without a drag or pinch. Keep Arabic labels readable when they wrap. |
| Equivalent list and evidence | Tree and list use the same directions and exact locators. The evidence column puts disputed claims in reach. The evidence dialog shows separate claims, locators and what the named source says. | Open a bounded bottom sheet from the exact row. Back, Escape and **العودة** restore the trigger and preserve the query and expanded branch. A person without a supported parent still has an explicit path back to the profile. |
| Studio claim editor and validation | One relation owner, both endpoints, role, confidence, source date and citation. Show the current direction as Arabic prose. Block a fictional cycle before save and connect the warning to the invalid endpoint fields. Explain historical dispute separately from a stale editor revision. | Keep the endpoints and blocker in the same pane. Preserve input when moving between form and preview or inspecting a stale revision. Evidence and date stay in the relation workflow. |
| Studio impact and review | Show both affected person medallions and reported relationship in the scope selected. Compare source locators at the same stable claim. Confirm removal impact before it reaches the working view. | Preview is a separate pane with a direct **العودة إلى الحقل** action. Working, Saved Draft and Published scopes retain their labels and exact revision where available. Review preserves the edited fields. |

The tablet switches to one pane at 950 px and keeps the graph available. At 320 px the list remains the main reading surface, and the Studio form uses a single column. Letter medallions reuse the Green identity treatment without requesting an image. The preview explicitly shows restricted inherited media on the affected person. In production media assignment, rights correction, replacement and removal remain with the owning person/media editors.

## Board comparison

| Owner PDF | Translation to the proposal |
| --- | --- |
| p. 8 · Profile, family and comparison board | Carry over the identity medallion, compact connected family and profile entry. Give the full family a separate reading area. Keep the mini lineage in the profile and preserve the established comparison path for T02. |
| p. 25 · Public genealogy | Start with the immediate family and progressively add generations. The list is the mobile start. Both views explain disputed and derived relations. Keep comparison and shared-ancestor paths accessible from existing entry points, with all tied results and each underlying claim. This specimen illustrates the two-link derived path to one grandparent. |
| p. 29 · Guided character record | Keep relationships within the character task and show exact source locations beside the record. Put blockers at the fields and expose the claim ID to editors who need it. |
| p. 30 · Studio family editing | Identify direction and both people. Demonstrate the cycle blocker, removal impact and the three preview scopes before review. In production show an existing directed path only when validation returns it from the candidate snapshot. |

## Try the proposal

1. Open **المستكشف**. Expand **فرع الخطاب**, inspect the evidence for Nafayl and switch between tree and list. In the search box type **نُفَيل** and select the exact match. **توسيط** returns to the focused root. **ملاءمة العرض** changes density in this compact design specimen.
2. Open **قولان حول والد حنتمة**. Read the two reports and their separate locators, then close the sheet. The selected row retains focus. **المسار إلى نفيل** shows two underlying claims. Use **تغيير الشخصية** to see the gap in Saʿd’s example.
3. Open **الاستوديو**. Select **عاصم بن راشد** as the second endpoint to trigger the fictional cycle. Restore **سالم بن زيد**, edit the locator and open **معاينة الأثر**. Compare the two endpoints in all three scopes. Try **إزالة الادعاء** to inspect its affected branch, then cancel or restore from the saved form.
4. Use **حالة المعاينة** to inspect loading, retry, cached offline, restricted media and stale revision. All Studio controls simulate the workflow in memory. External evidence links open only on request.

## Implementation and test decisions

- Use current v4–v7 claim and authoring types. Keep branch settings, derived paths and removal diffs in presentation or application state. The proposal requests no contract change, renderer dependency, stored relationship summary or per-edge media.
- Production T02/T03 should share one typed projection for tree, list and endpoint previews. Defer automatic layout for extensive graphs until bounded width, label wrapping, repeated-node and large-branch checks confirm a usable budget. Reuse the existing graph/domain functions and preserve the profile, comparison, direct-link, keyboard and reduced-motion behaviors.
- The workspace sample uses a fixed branch and a simplified source-date control. Production will exercise the full dates, original wording, citation ownership, relationship role and competing-claim rules and both adapter boundaries. The proposal does not exercise pan/zoom or multiple relationship roots. T02 must preserve the existing reachable-root and ancestor/descendant browsing options. Tree/list evidence parity for every visible claim, including repeated ancestors, belongs to integration verification.
- Post-approval checks cover AC01 scoped decoding, AC02 pending/retry, AC06 invalid claims/locators, AC07 stale edits, AC09 older reads and AC10 dependencies on both adapters. Final V03 requires real matched-data before/after comparisons. The current baseline uses Asmāʾ for a populated v7 view and the proposal uses Umar. UX-06 V04 needs a separate sandbox grant and live release has a separate decision.

## Design input

The requested `antigravity/gemini-helium` ran as `gemini-helium-high`. Its read-only review informed the single projection, visible disputed-claim cue, directional Arabic sentence, exact focus return, two-endpoint scope preview and removal impact. The delegate also identified the evidence eligibility mismatch documented in the baseline. I used an evidence column after the main desktop canvas in RTL reading order, and used the owner’s original p. 25 to choose list-first on phones. [UX-06 Genealogy design input](t3-thread://v2/44674eaa-32f7-4f23-82d1-86ebf3b1eb38/thread:delegated-task:command%3Amcp%3Af0054b89-ee61-4f70-9279-80e82936c168%3Adelegate-task%3A288dbdcf-873e-4a26-bb87-3b13bdc781d2)
