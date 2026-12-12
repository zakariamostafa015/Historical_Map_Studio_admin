# Full eligible catalog migration strategy

**Planning only.** Eligibility is decided per input after identity, relationship, citation, rights and compatibility review. Inventory covers every source record including rejected, deferred and out-of-scope inputs. [Coverage report](MIGRATION_COVERAGE.md) · [mapping specification](ID_MAPPING.md)

```mermaid
flowchart TB
  F[Freeze inputs and source hashes] --> I[Enumerate and reconcile]
  I --> M[Map identities and dependencies]
  M --> E[Editor verifies evidence and eligibility]
  E --> D[Dry run against frozen target revision]
  D --> R[Review conflicts and coverage]
  R --> A[Approved draft apply in disposable workspace]
  A --> P[Review preview publish and verify]
  P --> L[Link coverage to actual public revision]
  P --> B[Rehearse draft and publication restores]
```

## Future wave sequence

| Wave | Contents and gate | Admin and release evidence |
| --- | --- | --- |
| Pilot · INT-04 | Asmāʾ, the two proposed parents, the two claims and only their necessary evidence dependencies. Resolve the two known seed candidates and the third identity independently. | Use the actual family editor. Demonstrate finding an ambiguous match, resolving or withholding it, two endpoint previews, review and publication restore. Hold the pilot if a cited passage cannot support a required claim. |
| 1 · INT-09 | Remaining source works/locators, identity matches, biographies, parentage and reviewed display roots after profiles and genealogy are accepted. | Editors sign off claim evidence, replacements and ambiguous identities. Publish dependency-closed batches and record held source keys. |
| 2 · INT-09 | Places, events, roles, stays, dated connections and any eligible media. Establish referenced places and people before dependent joins. | Compare calendar precision, 28 unlocated places and narrative references. Review the impact through existing place and event editors. |
| 3 · INT-09 | Two source journeys with route-event links, ordered geometry and shared-leg candidates. Product defaults are reviewed separately. | Verify traveler, cited geometry, reuse/fork decisions, gaps, map preview, shared impact and coverage links to every constituent target. |

## Adapter and rollback design for later approval

1. A future read-only legacy adapter validates the eleven files, permitted names, original shape, IDs, all references and input fingerprints. The proposal generator consumes an explicit mapping ledger and supported contract version. Malformed/unsupported fragments produce a source-keyed issue. Read source content as data; reject unsafe text, path or URL inputs.
2. Freeze the target snapshot kind and revision. Use source-scoped IDs, evidence and candidate targets to build a dependency graph. A physical import group must be internally valid and fit the existing request limit. Issue structured conflict reports for ambiguous identities, date disagreement, missing citations, unrepresentable rich text, direction conflicts and uncertain geometry. Preserve each conflicting reading.
3. Dry-run twice with identical inputs. Compare normalized proposal bytes, sorted mappings, per-record reasons, counts, changed fields and incoming-reference effects. Preserve the order of route legs, waypoints and narrative fragments. Legacy IDs alone cannot overwrite canonical content.
4. After separate wave approval, rehearse in a disposable workspace with known backup. Bind preview fingerprint, decision ledger and target revision. A stale base or changed input invalidates the proposal. Preserve editor changes, obtain a new preview and record a new decision revision. Repeating an accepted import must propose zero material changes.
5. Apply to the draft, run structural and semantic checks and inspect working/saved/published previews. Require exact revision approvals and publication blockers from the existing workflow. Assign migrated or merged only when the public revision and target set can be verified. Track drafted and approved as workflow stages.
6. Rehearse interrupted apply, draft rollback and publication restore independently. Compare the public snapshot digest and confirm the saved draft after publication restore. Keep immutable decision history, including a reverted release, and recompute active outcomes against the restored revision. Use a backup and explicit approval for any eventual destructive or bulk overwrite.

Forward compatibility and lossy mappings are blockers for the affected records. Never silently backfill a coordinate, translate an approximate source date to an exact one, flatten a source reference or invent a citation. Broader publication is allowed only when its eligible dependencies have been accepted. [Existing import semantics](../data-contracts.md) · [operational limits](SECURITY_AND_DEPLOYMENT.md)
