# UX-03 · Mini genealogy visual supplement

**Visual review requested.** The owner added this compact detail after Green 0.1 approval. Review the disclosure in the existing Atlas detail sheet. This supplement uses the current genealogy model and is independently reviewable from v7.

[Character detail](http://127.0.0.1:4193/?mini=1#person=ali-person) · [Expanded ancestry](http://127.0.0.1:4193/?mini=1&expanded=1#person=ali-person)

[390 × 844 capture](../../evidence/product-reimagining/UX-03/current-contract/mini-genealogy-review-390x844.png) · [1440 × 900 capture](../../evidence/product-reimagining/UX-03/current-contract/mini-genealogy-review-1440x900.png)

Show a native disclosure after the character’s summary. It fits the same detail sheet on a phone and is closed by default. Opening shows a vertical list with the oldest supported ancestor at the top and the focused person at the bottom. Labels identify father, grandfather and great-grandfather relative to that person. Each parentage link has its own evidence. The action **افتح شجرة الأنساب الكاملة** opens the existing full tree in the Atlas. In the prototype it shows the cited sample and the intended destination. Browser Back returns to the detail and its disclosure focus. Keep the current Atlas history frame and camera in the production integration.

## Evidence and projection

| Link shown | Checked locator |
| --- | --- |
| Abū Ṭālib → ʿAlī | Ismail K. Poonawala, *Encyclopaedia Iranica*, “ʿAlī b. Abī Ṭāleb i. Life,” vol. I, fasc. 8, first paragraph of “i. Life.” [Entry](https://www.iranicaonline.org/articles/ali-b-abi-taleb/ali-b-abi-taleb-i-life/) |
| ʿAbd al-Muṭṭalib → Abū Ṭālib | Ethem Ruhi Fığlalı, TDV *İslâm Ansiklopedisi*, “Ebû Tâlib,” 1994 print year and corrected 2025 digital edition, heading and second body paragraph. [Entry](https://islamansiklopedisi.org.tr/ebu-talib) |
| Hāshim → ʿAbd al-Muṭṭalib | H. Ahmet Sezikli, TDV *İslâm Ansiklopedisi*, “Abdülmuttalib,” 1988, digital presentation, first body paragraph. [Entry](https://islamansiklopedisi.org.tr/abdulmuttalib) |

The visual example has its own local IDs and source links. Those examples are not added to any Studio snapshot or to the six-anchor counts. In production, derive the chain from the focused person through existing parent→child claims in the supplied snapshot. Follow documented, undisputed father claims whose endpoints, citations and locators are present. If duplicate citations support one father, show one node with that evidence. If two candidates compete, a link is missing, or an ID repeats, stop there. Leave the full-family action available when a family view exists. Show the text fallback when there is no eligible ancestry. The existing Admin family claim fields and exact preview scopes own the evidence.

The approval applies to the inserted character and family detail disclosure. It does not change the full genealogy workflow, the canonical family records, or future phase scope.
