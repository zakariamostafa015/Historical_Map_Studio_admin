# Canonical data and historical claims

Studio schema v1 stores 21 collection arrays. IDs are stable within a collection. Each canonical record carries a revision and timestamps. Citations identify a specific claim, source and locator. A relationship can need different evidence from either endpoint. Proposed contract changes below require approval before schema work. [Current contracts](../data-contracts.md) · [current schema](../studio-data.schema.json)

| Domain | Mapping and invariants for a future version |
| --- | --- |
| People and biographies | Retain the character ID, distinct names, aliases, titles and source wording. Preserve Arabic text and source-reference positions. Distinguish date of birth/death from a biographical event claim. Record unrepresentable narrative nodes for editorial review before any conversion. |
| Dates and eras | Keep the source Hijri or Gregorian calendar, inclusive bounds, precision and unknown/approximate/disputed status. Preserve original wording when available. Explorer approximate flag describes its date; record confidence applies separately. Leave absent original wording null. Cross-calendar projections have an explicit method. No year zero or invented month/day. |
| Events and stays | Model one event, participant roles, place associations and dated region links independently. A stay does not imply participation or residence during other events. Related-event links need a typed target, evidence and review. |
| Geography and routes | Keep historical geometry separate from modern reference coordinates. Preserve longitude/latitude, precision, ordered waypoints, alternative variants, shared direction, evidence of route participation and gaps. A narrative place may have no geometry. A route's two endpoints do not establish its path. |
| Sources, citations and media | A bibliographic work may have many citations. Preserve locator verbatim, attribution, source wording/URL, access date and rights status. One Explorer source may yield a reused Studio work and multiple claim citations. Distinguish verification of existence from historical proof. |
| Catalog provenance | Keep the source key, hash and decision history in the migration ledger. Store only approved, versioned external bindings in canonical contracts. Separate product settings and tree display defaults from historical records. |

## Genealogy model

A relationship claim has its own stable ID and revision, two canonical person references, kind and direction, optional dated validity, confidence, exact citation references, and historical wording or notes. Parentage runs parent → child and can preserve the source's father/mother role. Spouse is symmetric; normalize the unordered pair for duplicate checks. A dispute groups alternative assertions with separate evidence and editorial decisions. View-root choices describe a presentation preference and must reference reachable, recorded ancestors.

```mermaid
flowchart LR
  PP[Parent person] --> CL[Directed parentage claim]
  CL --> CP[Child person]
  CL --> CE[Claim evidence and locator]
  CL -. alternative in .-> DS[Dispute group]
  CA[Competing claim] -. alternative in .-> DS
  CA --> CE2[Independent evidence]
  CL --> G[Admissible graph projection]
  G --> S[Siblings and common ancestors with paths]
```

| Condition | Save, review and display behavior proposed |
| --- | --- |
| Missing endpoint, self-parent or self-spouse, impossible direction | Reject the invalid structural edit with endpoint-specific issues. Preserve unsaved editor input for correction. |
| Cycle, including a disconnected component | Reject a cycle in any lineage selected for traversal. Keep contradictory documentary material as a cited disputed assertion outside the traversable graph. A symmetric spouse edge never enters the lineage traversal. |
| Duplicate or independent sources for same proposition | Normalize endpoints, role and period for candidate detection. Add independent evidence to the existing assertion when appropriate. Retain evidence differences and reviewer rationale. |
| Conflicting parentage | Present competing claims side by side. Require explicit scope and uncertainty before approval. Never silently select a winner by source order, confidence label or number of citations. |
| Missing locator or unsupported inference | Hold the claim in editorial review. Publishing a documented dispute requires evidence for the competing statements. Never promote a missing historical relationship to a negative claim. |
| Inferred family | Traverse in both directions. Derive siblings from documented common parents and shared ancestors from cited directed paths; expose the supporting edges and competing interpretations. Only label full/half when the necessary parent sets are documented. Do not infer marriage from co-parentage. |

INT-04 uses the v4 `relationship-claims` collection. Existing v1–v3 snapshots load without genealogy fields. The v4 validator requires the collection and rejects malformed records. Disputed and other uncertain claims can appear with evidence after review. Lineage uses cited documented parentage. [Current v4 contract](../data-contracts.md#version-4-relationship-claims) · [Migration design](MIGRATION_STRATEGY.md)
