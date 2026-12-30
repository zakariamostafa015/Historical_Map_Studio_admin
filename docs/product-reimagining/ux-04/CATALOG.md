# UX-04 · Historical Atlas demonstration catalog

> **Superseded data location (30 December 2026).** The separate demonstration catalog and biography-additions files named below were merged into the single canonical dataset in `data/` and removed. See the [consolidation record](../DEMO_DATA_CATALOG.md). Historical counts and receipts below describe the runs as they happened.


The [v7 demonstration snapshot](data/atlas-demo-v7.json) connects 19 places, 20 events, 11 people, four family claims, four journeys, two regions and one modern photograph. The UX-04 handoff contained 43 individual locators for historical, geographic, cartographic and image-rights evidence. Later additions are recorded below. This is local development content pending editorial review. A citation records what its source says. Spatial precision, dating certainty, and historical interpretation are tracked separately.

## Recovery and reconciliation

| Checkpoint | SHA-256 and disposition |
| --- | --- |
| Packaged v1 inputs | `cf43d6c136ae51848d149981541d47deb41c3e61ca5b83f504383e1112f9c439` · 22 files copied and verified. [Per-file receipt](../../evidence/product-reimagining/UX-04/seed-fingerprint.json) |
| Initial isolated v7 conversion | `7bc5b7b46f45c0d6dc78f2e402d13145d0fb338b12c12dd5bc66d61ac01f1d11` · recoverable unchanged records plus empty v2–v7 collections. Local backup at `.tools/ux-04/atlas-initial-v7.json`. |
| Before the final geography pass | `8561963e9c9de17340242f79535f58ef34cbec5110fdeda6a863b98d688941ba` · local backup at `.tools/ux-04/atlas-pre-geography-v7.json`. |
| Final demo | `c9f61d9f112117986a689310d4ec34fb49c5184eea07591e3fc47bb9c6198703` · added Alexandria, expanded Kufa, and removed duplicate catalog entries for Abyssinia and al-Yamama. The unique named records for both remain discoverable. |

All six existing place IDs, the three event IDs, four person IDs, two Hijrah route IDs, five corresponding segment IDs and both shared-leg IDs were retained in the demo. The published-reader seed in `data/` is byte-for-byte unchanged. Its old source evidence is in the backup and the packaged reference. In the demo, the selected library supplies new historical locators. Geographic source records remain only for their separate map or modern placement claims. The inherited Uthman–Uhud participant link was held out of the demo because its exact assertion needs a checked passage from the selected library. The 19 inherited illustrative QA vertices and associated notices remain traceable through the initial v7 backup and packaged dataset. Demo legs retain cited stops and undrawn gaps. Browser playback regressions continue to use the existing seed and technical fixtures.

The local launcher creates a new temporary draft root for each run. Leave a run’s root in place if its private drafts need to be retained. Stop that loopback process and start the normal read-only Studio to exit the demo. Its snapshot and media permissions are versioned through the current v7 contract.

## Places and map treatment

| Place | Treatment and source relationship |
| --- | --- |
| Mecca, Medina, Badr, Uhud, Quba and Thawr | Six existing approximate overlay positions retained. Historical links were checked against the Qur’an and Ibn Hishām where relevant. The inherited modern geographic citations and coordinates remain separate from the historical claims. |
| Hira | Ibn Hishām’s named place, linked to the first revelation report and the visitor’s guided path. No historical marker. The modern mountain association and exact coordinate treatment need reconciliation with geographic evidence. |
| Abyssinia | Named destination in Ibn Hishām linked to the migrations of Uthman and Ruqayya. No pin or route line for an unspecified landing or settlement. |
| Trench and Hudaybiyyah | Ibn Hishām’s named sites and associated events. The Trench is also linked to Medina. Neither has a fabricated event footprint or representative point in this fixture. |
| Khaybar | Ibn Hishām’s journey report linked to an approximate modern settlement reference. [GeoNames 104979](https://www.geonames.org/104979/khaybar.html) |
| Saqifa and al-Yamama | Al-Ṭabarī’s records support the named gathering and the regional context of the orders. Both stay in search and text views pending supported positioning. |
| Jerusalem | Approximate city reference for the Īliyāʾ account. The alias carries a date window and a citation. The account gives no atlas pin for a particular agreement site. [GeoNames 281184](https://www.geonames.org/281184/jerusalem.html) |
| Yarmuk and al-Qadisiyyah | Named places in the chronicle. Yarmuk’s date remains disputed in the demo. The sources cited here support no battlefield point or boundary. |
| Kufa | Approximate modern city reference. Al-Ṭabarī links Kufa to period-specific founding and later accounts. Ali’s death remains a city-level association. [GeoNames 99135](https://www.geonames.org/99135/kufa.html) |
| Early Basra | Al-Ṭabarī’s account supports the named destination. The location of early Basra remains separate from a modern city centroid. |
| Alexandria | Approximate modern city reference, linked to divergent reports in the annal of 25 AH. [GeoNames 361058](https://www.geonames.org/361058/alexandria.html) |
| Hejaz and Bilad al-Sham | Label anchors illustrate regional context. No polygon boundaries or territorial claims were added. |

## Claim locator register

The [research baseline](RESEARCH_BASELINE.md#historical-reference-library) identifies the three work editions. Each citation in the JSON records a locator and its own claim, and owners and link records refer to the citation IDs.

| Work | Checked passages represented in the catalog |
| --- | --- |
| Qur’an · Arabic digital text at Quran.com | Badr by name, [3:123](https://quran.com/3/123). Cave and companion in the verse, without naming either, [9:40](https://quran.com/9/40). Yathrib by name, [33:13](https://quran.com/33/13). |
| Ibn Hishām · ed. al-Saqqā, al-Abyārī and Shalabī, 2nd ed., 1955 | [Commencement of revelation](https://khzanah.com/books/23833?pageIndex=105) · [Abyssinia, v. 1 pp. 321–322](https://hadits.net/ar/sirah/books/ibn-hisham/344-1) · [Thawr, Asmāʾ, Quba and Medina, v. 1 pp. 485–495](https://hadits.net/ar/sirah/books/ibn-hisham/503) · [Badr, v. 1 pp. 606–607](https://hadits.net/ar/sirah/books/ibn-hisham/629-1) · [Uhud, v. 2 pp. 60–66](https://hadits.net/ar/sirah/books/ibn-hisham/797) · [Trench, v. 2 pp. 214 and 216](https://hadits.net/ar/sirah/books/ibn-hisham/951) · [Hudaybiyyah, v. 2 pp. 308–315](https://hadits.net/ar/sirah/books/ibn-hisham/1045) · [Khaybar, v. 2 pp. 328–336](https://hadits.net/ar/sirah/books/ibn-hisham/1065) · [Hejaz context, v. 2 p. 608](https://hadits.net/ar/sirah/books/ibn-hisham/1345-1). |
| Al-Ṭabarī · ed. Muḥammad Abū al-Faḍl Ibrāhīm, Dār al-Maʿārif, 2nd ed., 1967 | [Saqifa, v. 3 pp. 218–219](https://hadits.net/ar/sirah/books/al-tabari/1492) · [Al-Yamama, v. 3 p. 315](https://hadits.net/ar/sirah/books/al-tabari/1586) · [Yarmuk, v. 3 p. 394 onwards](https://hadits.net/ar/sirah/books/al-tabari/1667) · [Qadisiyyah context, v. 3 pp. 477–479](https://hadits.net/ar/sirah/books/al-tabari/1750) · [Al-Sham context, v. 3 pp. 605–607](https://hadits.net/ar/sirah/books/al-tabari/1877) · [Īliyāʾ, v. 3 pp. 607–609](https://hadits.net/ar/sirah/books/al-tabari/1879) · [Kufa founding report, v. 4 pp. 40–41](https://hadits.net/ar/sirah/books/al-tabari/1931-1) · [Alexandria, v. 4 p. 250](https://hadits.net/ar/sirah/books/al-tabari/2141) · [Uthman’s death, v. 4 pp. 415–417](https://hadits.net/ar/sirah/books/al-tabari/2304) · [Uthman’s siege, v. 4 p. 423](https://hadits.net/ar/sirah/books/al-tabari/2312) · [Ali’s approach to Basra, v. 4 pp. 477–487](https://hadits.net/ar/sirah/books/al-tabari/2366) · [Al-Hasan’s mission to Kufa, v. 4 pp. 499–500](https://hadits.net/ar/sirah/books/al-tabari/2388) · [Ali’s death, v. 5 p. 143](https://usul.ai/ar/t/tarikh-al-tabari/2604). |

## Media and icons

| Use | Credit, rights and behavior |
| --- | --- |
| Badr featured place and event link | The 9 June 2021 photo by Prof. Mortel is a contemporary view. The existing v7 Home image permission allows the Atlas feature to fetch it online with fresh bytes. The integrated artwork is uncropped and has Arabic alt text. The linked event offers a credited source link. Restricted, unavailable or offline images use the appropriate symbol. [Commons file and license review](https://commons.wikimedia.org/w/index.php?title=File:General_view_of_the_battlefield_and_burial_ground_of_Badr,_Saudi_Arabia,_site_of_the_historic_battle_between_the_Prophet_Muhammad_and_the_Quraysh_in_624_(4).jpg&oldid=962450860) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Human, place, event, and journey symbols | The curation uses the existing project icons for people, places, the Hira-to-Medina guide and individual stops. No human likeness is claimed. Canvas category glyphs and cluster numerals are original small bitmap designs. UI icons use the pinned Lucide package, which includes its notices. |
| Map context | Preserve the project's Natural Earth II and OpenStreetMap modes, source policies, and in-view credit. Geographic reference citations carry their respective GeoNames or Wikidata provenance. |

## Open research

Review chronology and report variants for Yarmuk, al-Qadisiyyah, Hira, the siege and death of Uthman, and the Kufa founding account. Fustat remains a candidate for the next content pass. Trench and Hudaybiyyah footprint research, the location of early Basra, the Saqifa placement, the landing in Abyssinia, and detailed journey geometry remain open. Ali’s annal uses 40 AH. The 661 CE endpoint serves as presentation context, with the original source date preserved. Expand licensed location imagery and phase assignments as additional assets are reviewed. [Coverage and future phase assignments](../DEMO_DATA_CATALOG.md#ux-04-t01-coverage-and-delivery)

## UX-03 fidelity follow-up

30 December 2026. The historical development catalog now projects the approved four-step Hira-to-Medina lineup. The `revelation` step points at the existing `event-first-revelation` record, and `khadija` points at the existing `khadija-bint-khuwaylid` record. Both use `sira-hira`, the checked Ibn Hishām locator. The `thawr` and `hijrah` steps retain their IDs, targets and evidence. The path uses a route symbol. The missing Hira geometry and journey gaps remain as recorded in the historical records.

Only the `atlas-home` curation changed, from record revision 1 to 2. The prior demo SHA-256 in the recovery table is the baseline. The updated file is `eba1950b9880115150705b79d6f5a17b05ece4cbb39f8f802f074bc23ca317e1`. For the cumulative historical view, launch the demo with `--biographies` to include the UX-05 profiles. [Local walkthrough and evidence](../../evidence/product-reimagining/UX-03/fidelity/INDEX.md)

## UX-07 comparison additions

The local historical catalog now includes two source-linked roles for ʿAlī and al-Ḥasan at the existing siege of ʿUthmān, bringing it to 45 citations and 28 participant links. The two new citations reuse the existing al-Ṭabarī edition. The 35 AH date and its approximate precision remain on the existing event. The catalog keeps both roles in draft status. [Pages, stable IDs, fingerprint and local review](../ux-07/RESEARCH_BASELINE.md)
