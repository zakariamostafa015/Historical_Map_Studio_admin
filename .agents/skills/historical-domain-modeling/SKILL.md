---
name: historical-domain-modeling
description: Design or review Studio historical identities, source dates, narratives, GIS uncertainty and provenance-aware typed contracts.
---

# Historical Domain Modeling

Distinguish derived presentation from persisted evidence. If the old contract loses meaning, propose separate dataset and API versions as needed. Specify absence, defaults, legacy reads and writes, rejection of unsupported inputs, migration repeatability and recovery. Secure separate owner approval before implementation. See [UX approvals](../../../docs/product-reimagining/APPROVALS.md) and [adapter tests](../../../docs/product-reimagining/FRONTEND_ARCHITECTURE.md).

Use for changes to canonical fields or interpretation, including partial dates, unlocated places, original wording and source-specific evidence. Begin with the current collection definitions and the archived input shape.

Consult the [current contracts](../../../docs/data-contracts.md), [proposed invariants](../../../docs/platform-integration/DATA_MODEL.md) and [mapping rules](../../../docs/platform-integration/ID_MAPPING.md). Preserve scoped stable IDs, date precision/calendar, unknowns, uncertainty, geometry provenance and a specific locator for each material claim.

Test old snapshots, signed years around the era boundary, disputed or partial ranges, missing geometry, aliases and an unresolved same-name candidate. Check export/parse round trips without reordering meaningful arrays.

Avoid assigning a precise date from a year, treating a modern centroid as historical geometry or inventing an identity based on transliteration. Manage genealogy traversal and actual migration through their dedicated rules.
