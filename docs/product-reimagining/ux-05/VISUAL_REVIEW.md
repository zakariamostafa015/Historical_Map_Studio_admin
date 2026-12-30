# Green Biographies 0.1

29 December 2026 · UX-05 T01 · Owner approved Green Biographies 0.1 for implementation.

The proposal adds an Arabic-first directory to Atlas discovery and gives biographies a larger reading area. A visitor can follow an alias to the person, open the source for one passage and continue reading at the exact trigger. Studio pairs the passage with its citation and previews the same passage across work, saved draft and published scopes.

[Interactive proposal](proposal.html) · [Desktop and phone evidence](../../evidence/product-reimagining/UX-05/INDEX.md) · [Starting behavior and source register](RESEARCH_BASELINE.md)

## Screens for approval

| Surface | At 1440 × 900 | At 390 × 844 |
| --- | --- | --- |
| Atlas discovery and directory | Keep the Atlas entry, then open the directory in its own reading area. Put query and filters beside the repeated row pattern. Show the exact matching alias and a plain-language summary beside the name. | One query, one filter disclosure and a single column of full-row targets. Name, date precision and the absence of map position can wrap. |
| Person profile | Forest identity strip, compact name medallion and short context. Put sourced prose in a bounded reading column. Use the side column for life dates, family, connected records and media. | Stack identity, section jumps, prose and context. Offer Arabic and English as separate reading states. The visitor can jump straight to milestones, family or sources. |
| Passage evidence | Open the source treatment at the end side of the reader, with the cited passage visible where viewport height permits. Show work, edition, exact locator, what the source supports and an independently opened safe link. | Open a bounded bottom sheet. Anchor it to the active passage and preserve the scroll position. Return, Escape and the sheet close action focus the exact trigger. |
| Studio biography and evidence | Open the active block in the existing record workspace. Pair its editing and locator fields with a distinct passage preview and scope information. Identity, date, related records, and artwork rights have their own disclosures. | Use one active pane with an explicit return to the active block. Validation and scope remain visible in the corresponding view. Touch and keyboard use the same controls. |
| Review and recovery | From the selected block, surface the missing locator, saved revision or stale-write condition. Compare the exact draft target before submission. | Present the same state in a bounded sheet, with a route back to the field. Keep entered text during review and on a conflict. |

At 768 × 1024 the proposal remains single-pane. The two-column layout starts at 951 px. At 320 px names, context rows and form fields wrap. The checked primary action height is 44 px. The proposed layout uses the existing IBM Plex Sans Arabic fonts, Green Atlas colors and a typographic name medallion.

## Reference decisions

| Arabic UX blueprint | Treatment in Green Biographies 0.1 |
| --- | --- |
| p. 8 · Profile and genealogy board | Uses the identity, concise biography and connected family and events hierarchy. Family remains a disclosure and the existing tree is a destination. The proposal uses typography for identity and keeps illustration out of biographical evidence. |
| p. 18 · Voice | Uses task verbs and short, descriptive Arabic. Source panels explain what the report establishes. Date and location gaps use distinct wording. |
| p. 24 · Person and biography | Gives long prose its own space and a section-level way back. Exact citations are opened from a passage. The name medallion handles missing artwork. |
| p. 29 · Guided Studio record | Applies the identity, biography, relations, evidence and review sequence inside the current Studio. Preview follows the active block. The design exposes the exact locator next to the paragraph. Implementation will open or stage the owning citation record through the existing draft workflow and inspect affected uses. |

## Demonstration and production handoffs

1. In **الشخصيات**, search **عتيق**, then open Abu Bakr. Inspect the Saqifa paragraph’s **مصدر ٢**. Return to the citation trigger, open the related event and return to the same section. Browser Back restores the directory query and the selected row.
2. Clear the query and open **تصفية النتائج**, then **بدون موضع على الخريطة**. Open Asmāʾ and follow the cited passage. The proposal models absence of a map position as list discovery and text links. In production the cue comes from published geometry and projected links rather than a persisted flag.
3. Open **الاستوديو**. Clear **الموضع المحدد في المصدر**, inspect the working passage and switch to the published scope. Re-enter the locator and save the private prototype draft. Return to the exact paragraph in the saved scope and inspect the revision in **مراجعة التغييرات**.
4. In the media disclosure choose **وسيط مقيّد بالرابط** and preview. See the name medallion and rights explanation. The scenario selector also exposes loading, empty, offline, retry and revision-conflict views.

The prototype header links its three review surfaces. In the app, use the existing Atlas discovery entry, stable public links and existing Studio route. Atlas, family and comparison handoffs use representative prototype destinations. T02 and T03 connect the real surfaces. Date and role filters are presentation over evidence. The proposed period filter intersects known linked records without re-dating the person. Keep unfixed and unknown dates visible in the default listing. Keep English names and locator values isolated for bidirectional reading.

## Contract and verification decisions

- Use existing person ID, aliases, legacy biography, structured block IDs, life dates and inline citations. Use the existing attribution and restrictions fields and a derived name medallion. Reuse the established discovery/typed snapshot and review flows. General character summaries can use a sourced biography excerpt. Role labels come from linked records and retain their owning event, route or place.
- Present aliases at identity level, following the existing contract. Per-alias citation, alias kind, persistent portrait-usage permissions, authored excerpt metadata and explicit life-era assignment would require a separate contract proposal if needed. The proposed design can proceed on v1–v7, with the existing schema gate for editing structured biographies in v1/v2. Structured Arabic remains required when a structured English document is present.
- T02/T03 apply AC01, AC02, AC03, AC04, AC05, AC06, AC09 and AC10 on both existing adapters, with deterministic ordering, stale result handling, valid link checks and typed separation. T04 pairs real before/after shots with identical historical inputs and reruns the full local gate. The v1 baseline and design specimen have different content.
- Positive sandbox publication, readback and independent restores for UX-05 V04 need a separate scoped grant. This handoff is for visual approval. For the sandbox decision, specify the disposable fixture, root, operations and revision sequence in the [approval record](../APPROVALS.md#disposable-editorial-rehearsal).

## Design input

Antigravity Gemini Helium reviewed the current reader, editor, Green design system and phase brief. The review informed the compact media fallback, explicit connected roles, contextual citation return, exact-block preview and separate scope controls. The proposal places the desktop directory query and result list side by side, with a separate full profile after selection. This gives the result rows and long passages room at the accepted desktop width while keeping one navigation path on phone. [Design review for UX-05 directory and biographies](t3-thread://v2/44674eaa-32f7-4f23-82d1-86ebf3b1eb38/thread:delegated-task:command%3Amcp%3A2fd05a48-e5cc-4be9-8ba5-6dad06837512%3Adelegate-task%3Af70ed176-1a04-4a09-8951-76f44392d119)
