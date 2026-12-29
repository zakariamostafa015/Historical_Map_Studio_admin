# UX-03 · Current-contract implementation review

**Local owner checkpoint.** Green 0.1 has visual approval. Review the [final Home curation contract](CONTRACT_V7.md) and the [mini genealogy visual supplement](MINI_GENEALOGY_REVIEW.md) separately. The current-contract slice can be reviewed and exercised locally. UX-03 phase acceptance and the final manual PR package depend on the remaining gates.

[Local application](http://127.0.0.1:4194/) · [Current implementation evidence](../../evidence/product-reimagining/UX-03/current-contract/INDEX.md)

## What is in the current build

- Atlas Home opens with the existing MapLibre canvas and a compact discovery overlay. Search, quick record types and map access remain reachable while the terrain settles. Direct Atlas and citation links bypass the Home overlay. The discovery or guided overlay replaces the transport dock until the visitor opens the map or a journey.
- The initial guided option is derived from cited event, participant, place and journey relationships already in the published reader. It focuses eligible known locations and uses existing map and journey controls. The visitor can open a linked record, then return to the same step, map view and focus. The story labels the editorial sequence and preserves the existing warning for illustrative route data. Atlas playback starts only with an explicit play action.
- Search accepts Arabic aliases, supports kind and six period filters, and offers keyboard access to results. Periods reflect overlapping recorded year windows and the labels keep source dates as recorded; an unknown date stays unclassified. The existing Studio discovery preview uses the same search and projection in its available scopes. [Chronology reference](https://assets.cambridge.org/97811074/56945/frontmatter/9781107456945_frontmatter.pdf#page=22)
- Optional device continuation records a validated public fragment or path step, filter values, query, year and camera. It requires explicit save and resume. An ineligible target offers a recovery message or can be cleared.
- The owner’s Hira-to-Hijrah story and the four caliphate examples remain available in the [isolated six-period demonstration](HISTORICAL_EVIDENCE.md). The current installed catalog supplies a linked Hijrah example for the running app. The production Home does not select editorial placement or pull in private demonstration fixtures. Authored placement, ordering, copy, media rights and their release closure depend on v7.

## Review checklist and rollback

| Check | Current disposition |
| --- | --- |
| Visual direction Green 0.1 | Approved and recorded. Character detail mini genealogy is a new disclosure with a versioned review example. |
| Existing public and Admin search | Implementation is limited to the shared typed read projection. No API or schema changes. |
| Curation authoring, publication closure and runtime v7 compatibility | [Final contract 1.0](CONTRACT_V7.md) is ready for separate approval. The decision-model cases are preliminary proof. Existing production adapters remain at v1–v6. |
| Historical and release isolation | Canonical data remains in the existing catalogs. The six-period demonstration is served from a separate read-only runner. Positive sandbox publication and its independent restores require a scoped grant. Any live operation is a separate decision. |
| Accessibility and devices | RTL, focus, keyboard and touch-emulated browser checks are recorded separately. Physical-device keyboards, manual screen readers and enlarged-text conformance remain open. |
| Performance and offline | The production build and browser map readiness are recorded. The offline Hejaz citation error reproduced again on this build. Formal network, CPU and terrain budgets remain open for integrated review. |

For manual review, inspect the changes to `src/public`, shared search and current discovery/timeline projections, the map viewport integration, shell/CSS, and the focused discovery tests, then the UX-03 documentation and evidence. A code rollback restores the previous editor/search presentation and Atlas Home. The optional browser preference is a versioned local key and can be cleared from Home. No dataset conversion or release rollback is involved in reverting this slice.
