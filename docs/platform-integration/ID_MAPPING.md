# Identity mapping specification

Use a compound source key (Explorer, collection, original ID) and a typed target (Studio collection, stable ID). Maintain many-source-to-one-target merges and one-source-to-many-target decompositions explicitly. A repeated bare ID in two collections can refer to different things. Keep a permanent source-side key for every disposition. The [intake ledger](evidence/legacy-records.jsonl) lists original keys and candidate links. Its empty canonical target lists mean identity has yet to be approved.

| Source identity | Studio target and matching evidence |
| --- | --- |
| Person | Character; check an existing explorerId binding first, then name variants, kinship, dated activity and cited identity. A matching transliteration or identical ID only nominates a candidate. |
| Event, participation and stay | Event + its own cited role/stay IDs. Compare event identity, date bounds, participant, place and evidence. Many people can share one event. |
| Place, region and period | Location, dated region version or period reference. Compare named feature, scope, source era and modern/historical reference. Coordinates alone may coincide. Explorer has no standalone historical region or period collection. |
| Route, journey, leg and waypoint | A route may decompose into multiple Studio records. Validate traveler, stops, route variant, citations, ordering and shared direction. Carry mappings to all parts; reuse an existing shared leg only with evidence for the same trace. |
| Relationship and genealogy configuration | Preserve each relationship source key through the new claim or existing assertion and its citations. Root selections map to reviewed view configuration. Alias/branch labels do not create persons. |
| Source, citation and media | Match bibliographic identity by edition and work, keep locator distinct. Attach all resulting claim citations. For media, verify identity, rights and attribution. The current source media collection is empty. |
| Settings | Reserve the ledger-only key @singleton. Review the four-person limit, initial year, calendar and timeline mode as product defaults. No historical record ID is allocated. |

## Pilot candidates drawn from both repositories

| Legacy key | Candidate target | Evidence still needed before binding |
| --- | --- | --- |
| persons/asma-bint-abi-bakr | characters/asma-bint-abi-bakr | Same ID and name in the seed. Confirm identity and distinguish other Asmāʾ records by cited context. |
| persons/abu-bakr | characters/abu-bakr-al-siddiq | Different IDs. Check names and cited family/event context independently of the proposed edge. |
| persons/qutayla-bint-abd-al-uzza | Unresolved | Search other canonical records including the authorized target snapshot; approve a new ID only after review. |
| Two parentage rows for Asmāʾ | Proposed father and mother claims | Both reference siyar-asma-abi-bakr. The legacy locator is “ج2، ص287 وما بعدها، أسماء بنت أبي بكر”. Inspect the edition and passage for each proposition separately. |
| sources/siyar-asma-abi-bakr | Bibliographic source plus separate claim citations | Verify edition, locator and claim support. Preserve its original citation wording and access metadata. |

The four packaged Studio characters have zero populated explorerId fields. No negative conclusion about the owner's private workspace follows. The intake nominates 85 source rows for further identity review: 6 event-participants, 3 events, 6 locations, 4 persons, 2 routes, 64 sources. Joint endpoint matches nominate participation and stay records; editors must still verify the role or dated stay. Matching book title and author nominate the bibliographic work only; individual locators and editions remain open. More candidates may be discovered under review. Use the target draft and published revisions at the time of any authorized rehearsal. Preserve old IDs for references and audit even when an outcome is deferred, rejected or excluded.
