# UX-05 T01 · Biography baseline and research

29 December 2026. The visitor baseline is the UX-04 production build served on loopback with the packaged v1 snapshot, revision 0, and the editor API read-only. This snapshot supplies four stable person IDs. The browser uses GET requests. The UX-04 historical v7 demo supplied existing relationships and the starting evidence register. Prototype wording lives in the isolated proposal.

## Starting behavior

| Task | Current route and observation | Proposal target |
| --- | --- | --- |
| Find a person | Atlas search opens a people scope and a searchable list. A row provides a name. Same-name rows can include a secondary identifier. Atlas search and the scoped list have separate query controls. | A directory within Atlas discovery with one query, clear alias matches, concise context and a readable unmapped path. |
| Read a profile | The packaged Abu Bakr record opens inside the Atlas inspector and shows an empty biography. The typed renderer supports two languages, legacy text, exact citations, life-date precision, family and related records. Each inline trigger currently opens its evidence at the end of its block. | A wider reading layout with the short answer first and evidence anchored to the clicked passage. Keep family, comparison, locations, event roles and journeys reachable. |
| Edit and inspect | Studio finds the Abu Bakr record. The packaged v1 inspector shows the existing v3 upgrade message next to the structured editor. Current supported snapshots provide a three-scope preview beneath the form. | Keep the version gate. Match the visitor rendering, locate the same stable block in preview and show the selected scope explicitly. |
| Return offline | Chromium reopened a published profile from the warmed production cache in a new page at 390 × 844. This snapshot has no structured biography for an offline passage check. | Measure warmed profile and cold failure separately. Check exact offline citation and profile return after implementation. |

See [browser evidence](../../evidence/product-reimagining/UX-05/INDEX.md), the [shared reader](../../../src/shared/character-profile.tsx), [record form](../../../src/admin/history-fields.tsx), [scoped preview](../../../src/admin/workbench-editor.tsx) and [Atlas link handling](../../../src/public/atlas-links.ts).

## Source checks for the proposal and isolated content queue

The editions follow the [UX-04 library](../ux-04/RESEARCH_BASELINE.md#historical-reference-library). Reopened the identified Arabic passages on 29 December 2026. The proposal paraphrases each report and links to the page range within the edition. These checks evaluate what the reports say. Catalog adoption, claim review and publication have their own workflow.

| Stable subject or link | Passage checked | Use and working disposition |
| --- | --- | --- |
| `abu-bakr-al-siddiq` · identity | Al-Ṭabarī, v. 3, pp. 424–425, section on Abu Bakr’s identity. It records the forms ʿAbd Allāh and ʿAtīq and differing explanations. [Passage](https://hadits.net/ar/sirah/books/al-tabari/1697-1) | Test Arabic alias discovery with **عتيق**. Present it neutrally as a variant. Keep the origin of the name and priority of the descriptions open. |
| `abu-bakr-al-siddiq` · migration | Ibn Hishām, v. 1, pp. 485–486, the report from ʿĀʾisha and the next passage about the cave. Qur’an 9:40 mentions a cave and companion without naming either. [Ibn Hishām](https://hadits.net/ar/sirah/books/ibn-hisham/503) · [Qur’an](https://quran.com/9/40) | Cite Ibn Hishām for the stated companion and preparation. Keep the verse as separate context. Retain existing journey stops and undrawn gaps. |
| `asma-bint-abi-bakr` · unmapped discovery | Ibn Hishām, v. 1, p. 486 through the beginning of p. 487. The account names Asmāʾ, her role in bringing provisions and two transmitted forms of the epithet. [Passage](https://hadits.net/ar/sirah/books/ibn-hisham/503) | Offer a readable profile, related event and claim. The design cue describes the absence of a map position for the example. The related migration has its own geography. |
| `abu-bakr-al-siddiq` · Saqifa participation | Al-Ṭabarī, v. 3, pp. 219–220, the annal of 11 AH and report through Hishām and Abū Mikhnaf. [Passage](https://hadits.net/ar/sirah/books/al-tabari/1492) | A second linked role for the stable person. Cite participation and speech at the meeting as a report. Keep the exact meeting position and day open. |
| `abu-bakr-al-siddiq` · al-Yamama | Al-Ṭabarī, v. 3, pp. 314–315, orders to ʿIkrima and Shuraḥbīl. The beginning of the chapter, pp. 313–314, transmits differing dates for campaigns. [Passage](https://hadits.net/ar/sirah/books/al-tabari/1586) | Add biography context for executive direction and a disagreement cue. Hold map participation, independent travel, exact chronology and battlefield placement pending evidence. |
| `abu-bakr-al-siddiq` · partial life date | Al-Ṭabarī, v. 3, p. 420, reports the death in 13 AH. [Passage](https://hadits.net/ar/sirah/books/al-tabari/1692) | Use year precision for this specimen. The birth date stays unknown in the proposal. Compare more reports before sending a more precise date to the review queue. |

Six candidate assignments were checked, including two identity/chronology candidates with newly pinpointed locators. The same stable person crosses the Medinan and Abu Bakr period projections. Related roles remain separate records and carry their own citations. The six-period catalog gains zero completed slots at this checkpoint. Hold per-alias source qualifiers, birth chronology and portrait permission where current evidence or data shape cannot support their meaning.

## Implementation specimen

The validated [v7 additions](data/biography-additions.json) supply three structured profiles and five exact citation records in the temporary demo. Existing locations, route records, role rows, IDs and v7 baseline bytes are retained. Asmāʾ has a mapped association in the underlying dataset. For the unmapped task, use Saʿd ibn ʿUbāda. The report in al-Ṭabarī, v. 3, pp. 218–219 describes his presence and the proposed leadership at the Saqifa gathering. The demo retains his existing ID, cites the report and offers the related event as a text destination. [Saqifa passage](https://hadits.net/ar/sirah/books/al-tabari/1492)

## Media treatment

The prototype uses the app’s local IBM Plex Sans Arabic font and a name medallion drawn with HTML and CSS. Studio shows restricted artwork as a labelled text fallback with no image request. Keep credits and any allowed external link in the media/evidence panel. Current general media fields can store attribution and restrictions. Portrait-specific alt text, crop or embedding permission per usage would need a separate versioned decision. [Existing media rules](../MEDIA_AND_ICONOGRAPHY.md)
