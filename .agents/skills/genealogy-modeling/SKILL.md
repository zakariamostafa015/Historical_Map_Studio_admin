---
name: genealogy-modeling
description: Design or verify evidenced Studio family claims, directed lineage graphs, competing parentage, and tree/editor projections.
---

# Genealogy Modeling

Use for family edits, ancestry queries and kinship labels. Review the proposed [claim model](../../../docs/platform-integration/DATA_MODEL.md) and [genealogy phase](../../../docs/platform-integration/phases/phase-04.md). Trace parent→child once and provide reverse browsing by index.

Keep parentage and symmetric spouse assertions independently cited. Derive relatives from admissible paths and return the edge IDs and exact evidence. Use a claim-specific decision for conflicting parentage. Keep root selections, collapse and focus outside canonical ancestry.

Test self-links, disconnected cycles, duplicate and inverse spouse assertions, tied common ancestors, missing evidence, branch collapse with multiple paths, keyboard alternative and working/saved/published previews of both endpoints.

Avoid materializing an inferred sibling or spouse, assigning full/half from incomplete parent sets or converting a legacy confidence flag into publication approval. A schema or renderer dependency needs the relevant approval.
