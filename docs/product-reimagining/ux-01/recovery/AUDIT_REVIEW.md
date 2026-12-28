# UX-01 functional recovery audit review

**27 December 2026 · awaiting owner review before the two design directions.**

- [Functional Parity Matrix](FUNCTIONAL_PARITY_MATRIX.md) records legacy workflows, current Studio capabilities, regressions in v1, recovery tasks, Admin ownership, and mobile acceptance checks.
- [Reuse and dependency assessment](FEASIBILITY.md) compares graph options, proposes the isolated architecture, and specifies the requested prototype-only dependency pins.
- [Browser evidence](../../../evidence/product-reimagining/UX-01/recovery-audit/INDEX.md) covers the running old app, a fresh read-only Studio build, the rejected prototype, and the external map reference.

## Findings for the decision

1. **Restore the connected graph and keep comparison at two to four people.** The legacy 390 and 320 px runs opened a 33-node, 32-edge graph, changed roots, panned, zoomed, opened a claim source, and switched between shared paths and the full tree. Studio already computes documented ancestry paths and shares comparison data, but its family experience currently renders nested branch lists. The rejected demo displays two simple lists and a two-slot comparison. Preserve the legacy graph interactions on both directions and reuse Studio’s typed claims.
2. **Use Studio’s MapLibre and playback inside one Atlas.** The fresh build mounted real terrain at all three sizes. At 390 px, initial visible map height was 633 px. Paused progress stayed fixed and Resume advanced it. The current phone story and evidence panels cover most of the map when opened. The next directions need distinct controls and disclosure while preserving the renderer, attribution, current camera and cursor. The v1 schematic and separate journey example cannot establish parity.
3. **Improve cross-record return behavior.** Legacy event search and category filtering worked and its deep link selected Badr on the map. Browser Back cleared the dedicated directory’s filters. Studio has in-tab selection, time, search and focus restoration. Both directions should prove prior query, filters, timeline position and an explicitly paused Atlas cursor survive the round trip.
4. **Distinguish implementation from packaged coverage.** Studio’s read-only seed can demonstrate the real Atlas and transport, rich data projections and a search/preview Admin scope. It has no populated genealogy fixture. The same isolated, validated graph and journey fixtures will drive both directions. Real editorial writes, live catalogue changes, release, and migration are outside the review.

## Approval requested before design work

Approve the shared architecture with Studio MapLibre and one typed interaction engine, and the isolated graph renderer dependencies **`@xyflow/react@12.12.1` and `elkjs@0.12.1`** for prototype use. The alternative is an explicitly scoped native graph effort with the same capabilities and a separate schedule decision. The proposal reuses the graph and map behavior and tests the distinct layouts separately.

After your review, the authorized next work is the bounded feasibility check and the two interactive directions. Each direction will be run against the same scenarios and fixtures on phone, tablet and desktop. A cost or dependency blocker comes back to you before scope is reduced. The audit is not visual approval or phase acceptance. UX-01 Checkpoint A remains pending, and the owner retains all Git and PR operations.
