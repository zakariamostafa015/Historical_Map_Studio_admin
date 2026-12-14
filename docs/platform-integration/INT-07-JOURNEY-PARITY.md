# INT-07 Hijrah journey parity audit

Compared Explorer `src/data/routes.json` (SHA-256 `ef3ba9e4ffcbc51e15090f5c4b192a1309607a5e3d3fd6ac7f2589c760689a1b`) with the packaged Studio v1 snapshot. Both legacy rows give 1 AH at year precision, reference the event `hijrah`, and carry the same 13 ordered WGS 84 positions from `thawr` to `quba`.

| Legacy row and traveler | Studio candidate and traveler | Ordered Studio legs and linked event | Disposition |
| --- | --- | --- | --- |
| `muhammad-hijrah` · `muhammad` · row `7156dec08481a25729474e0c984cda2a83b66712f74bf0336991f30b04c5286c` | `journey-prophet-hijrah` · `prophet-muhammad` | Mecca → Thawr → Quba → Medina. `link-journey-prophet-hijrah` links `event-hijrah-to-medina` with `evidence-prophet-migration-permission`. | Pending Wave 3. Review traveler identity, evidence for individual stops, and the difference in itinerary extent. |
| `abu-bakr-hijrah` · `abu-bakr` · row `f6286767d4c117cf13ab914362fe51e2512126168cc9260c1a29d402fa44b0bb` | `journey-abu-bakr-hijrah` · `abu-bakr-al-siddiq` | Mecca → Thawr → Quba. `link-journey-abu-bakr-hijrah` links `event-hijrah-to-medina` with `evidence-hijrah-quba-arrival`. | Pending Wave 3. Review traveler identity, the added Mecca leg, and sources for participation and the route itself. |

Both Studio journeys reference `shared-hijrah-mecca-thawr` (4 positions) and `shared-hijrah-thawr-quba` (11 positions), in forward order. The Prophet’s itinerary has a separate Quba → Medina leg (4 positions). The corresponding stop IDs are `location-thawr-cave` and `location-quba`. Comparing the first and last legacy positions with the first and last ordered coordinates of the shared Thawr → Quba leg using the Studio haversine calculation gives 374.4 m at Thawr and 13.4 m at Quba. These measurements describe two different traces.

The legacy rows describe an approximate survey-based reconstruction and cite `alkadi-hijrah-survey`, `bukhari-3905`, `bukhari-3906` and `dorar-hijrah`. The intake rows have no route-specific exact locator. Studio attributes its shared traces to the Phase 09 illustrative QA source via `evidence-phase09-qa-mecca-thawr` and `evidence-phase09-qa-thawr-quba`. Its journey use cites `evidence-hijrah-thawr`, `evidence-prophet-migration-permission`, `evidence-hijrah-guide` and `evidence-hijrah-quba-arrival` separately. The Quba → Medina geometry uses `evidence-phase09-qa-quba-medina`. Wave 3 must verify source locators and each constituent mapping before proposing reuse or replacement.

[Legacy intake](evidence/legacy-records.jsonl) · [Source fingerprints](evidence/source-manifest.json) · [Illustrative route provenance](../phase-09-route-acceptance.md) · [Wave 3 gate](MIGRATION_STRATEGY.md)
