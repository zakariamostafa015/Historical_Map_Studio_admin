# Test and verification strategy

## Fixtures and isolation

Use the packaged seed for public read-only checks, existing Valley and review/publication fixtures for workflow checks, and synthetic families for malformed, ambiguous or disputed cases. Use the Asmāʾ pilot only after source review and the authorized phase gate. Every write, merge, import, review, publish, delete, restore or destructive rehearsal uses a disposable loopback workspace with a known starting digest. Keep the live .studio-data directory outside the harness. [Valley scenario](../../QA_HISTORICAL_SCENARIO.md) · [editorial fixtures](../../tests/fixtures/review-publication.ts)

| Suite | Scenarios and observable result | Phase |
| --- | --- | --- |
| Architecture | Parse static/dynamic/type imports and re-exports, classify transitive closure and bundles, and inject forbidden test edges. Verify isolated Admin and published-only mounts. | 01, all domain changes, 10 |
| Contracts and identity | v1 blank/missing optional streams, proposed version round trip, unsupported version failure, namesake with same text, a lexical collision, multiple outputs per input. | 02, 09 |
| Evidence integrity | Original wording/locator survive, claims with no supporting citation cannot publish, inline source anchors survive a round trip, role evidence differs from event evidence. | 02–09 |
| Genealogy | Self-parent/spouse, cycles in disconnected graph, missing endpoints, disputed parentage, symmetric spouse duplicates, multiple roots, tied nearest ancestors, shared branch collapse and documented full/half siblings. | 04–05 |
| Performance | Repeat the Explorer 4,000-person lineage fixture as an algorithmic regression, independently measure rendering/layout and first interactive controls on a representative tree. Compare actual bundle bytes and atlas cold-load metrics against UI-08 on the same profile. | 04, 08, 10–11 |
| Migration accounting | Unique input keys/hashes, all five outcomes plus pending, one-to-many, cross-collection references, edition/rights blockers, deterministic dry run, zero material changes on repeat, active revision after rollback. | 02, 04, 09, 11 |
| Timeline and shared events | Before/after era transitions, empty year, original precision, source/estimated overlap, undated list, both modes, shared role deduplication, return to previous year and calendar. | 05–08 |
| Routes and GIS | Two independent travelers on a shared leg, reverse direction, fork, alternative, unknown gap, stable stops, WGS 84 order, illustrative disclosure, follow interruption and keyboard stepping. | 06–08 |
| Admin and visibility | Working/saved/published preview, reject/correct/resubmit, stale approval and stale base, protected imports, exact revision approval, successful publish and independent public/draft rollback. | Every new domain slice |
| Navigation and accessibility | Traverse all ten public flows with keyboard, Arabic RTL, reduced motion, 200% text, four baseline widths, unlocated data, screen-reader list alternative and focus return. Record manual physical device coverage explicitly. | 03–08, 11 |
| Export and recovery | Export preserves ordered route/narrative arrays and old-version semantics. Repeat import on fresh disposable workspace, interrupt activation, restore from verified backup and reconcile every active decision. | 02, 09–11 |

Run existing pinned lint, typecheck, tests, data validation and production build during applicable implementation phases. Check prebuild/predev worker staging and keep disposable outputs away from protected roots. Follow the [UI verification gate](../ui-redesign/MASTER_PLAN.md#verification-gate). A successful unit run does not assert browser, accessibility or source authenticity. Capture exact command, environment, expected/observed result, screenshot/trace or report, remaining failure and owner disposition. [Current preparation results](VERIFICATION.md)
