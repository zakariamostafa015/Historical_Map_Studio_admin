# UX-07 · Historical baseline and new evidence

30 December 2026. The comparison uses the Studio Atlas catalog with the UX-05 biography additions. The baseline uses its previous catalog revision. The updated local demo includes the four draft records below. [Catalog history](../ux-04/CATALOG.md#ux-07-comparison-additions)

## Claims read in context

The catalog already identifies al-Ṭabarī’s *Tārīkh al-rusul wa-l-mulūk*, ed. Muḥammad Abū al-Faḍl Ibrāhīm, 2nd edition, Dār al-Maʿārif, 1387 AH / 1967 CE, through `tabari-ibrahim-1967`. The Arabic draft citations paraphrase the checked passages.

| Stable citation and contributor | Reading and boundary |
| --- | --- |
| `ux07-tabari-ali-prayer-during-siege` · `ux07-uthman-siege-ali` | Vol. 4, p. 423, on prayer during the siege. Multiple accounts name ʿAlī leading prayers. Their reports about who led prayers before him vary. The link records ʿAlī’s presence in this source context and assigns no day or precise site. [Al-Ṭabarī, vol. 4, p. 423](https://hadits.net/ar/sirah/books/al-tabari/2312) |
| `ux07-tabari-hasan-in-siege-report` · `ux07-uthman-siege-hasan` | Vol. 4, p. 353, report transmitted by Sayf. The passage names al-Ḥasan among those who rallied in support of ʿUthmān and reports that they dispersed at his request. The citation attributes the account. It leaves the length, exact dates and details of his involvement open. A second digital transcription of al-Ṭabarī confirms the page locator. [Al-Ṭabarī, vol. 4, p. 353](https://hadits.net/ar/sirah/books/al-tabari/2234) · [Parallel transcription](https://qurangallery.com/maktabah/book/9783/p/2238) |

Both links point to the existing `event-uthman-siege` and use the existing participant field. The event retains its approximate 35 AH year and current location association. The existing `ali-hasan` family claim supports its own father–son row and has a separate locator. The two siege links derive one shared event with three existing people. The fourth person in the Hijrah scenario intentionally has no role in that event. The Abyssinia scenario uses the existing `uthman-ruqayya` relationship claim.

## Scope and verification

- P5 adds two located role claims in draft review. The historical seed moves from 26 to 28 role links and from 43 to 45 citation records. The 20 event records and eight sources are identical. The optional UX-05 biography layer supplies another five locators in both runs.
- Kept the exact day, independently witnessed details for al-Ḥasan, any inferred meeting between roster members, and new route or point geometry out of the addition. The historical seed has no tied nearest-ancestor specimen. The existing technical test exercises tied ancestors and competing-edge exclusion.
- The earlier seed is backed up at `.tools/ux-07/atlas-demo-before-ux07.json` with SHA-256 `eba1950b9880115150705b79d6f5a17b05ece4cbb39f8f802f074bc23ca317e1`. The current SHA-256 is `29ff8b9c0c054fcdc5200a74fe83f4587de2af6623af28cb816cad36f2b0162f`. Excluding the four new records restores semantic equality with the backup. Packaged v1 and dataset/API versions stay at their prior values.
- The GET-only browser run found the two roles in the isolated historical seed through Atlas and all three Studio preview scopes. The workspace starts at revision 0. The added records are draft research, with publication approval and production data outside this task. [App evidence](../../evidence/product-reimagining/UX-07/INDEX.md)
