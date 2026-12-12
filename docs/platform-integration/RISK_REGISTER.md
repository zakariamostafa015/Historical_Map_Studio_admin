# Integration risks and deliberate deferrals

| Risk | Signal and impact | Mitigation, owner and checkpoint |
| --- | --- | --- |
| Duplicate identities or events | Same name or similar wording points to multiple people/events. Merging corrupts all downstream joins. | Data editor reviews source key, independent evidence and impacted links. Hold ambiguous matches at INT-02/09. |
| Unsupported genealogy | Cycle, self-edge, overconfident sibling label, conflicting parents or implied spouse. | Domain owner validates graph and reviewer evaluates each citation. Rehearse competing and disconnected cases in INT-04. |
| Evidence or formatting loss | Inline source anchor disappears or a bibliographic URL is treated as proof for every field. | Preserve exact locator and original wording. Reject lossy conversion or hold affected fragment. Editorial lead signs off INT-03/04/09. |
| Schema incompatibility | An older snapshot fails to load, or unknown version silently drops content. | Contract owner tests v1 adapter, versioned round trips and explicit failure before INT-02 migration rehearsal. |
| Duplicated map/time engine | Public and Admin views disagree at an empty year, undrawn leg or calendar switch. | GIS owner reuses the existing projections and playback. Cross-check preview/public in INT-06/07. |
| Admin extraction drift | New public imports, privileged transport or hidden reliance on public route state. | Architecture owner runs direct/transitive checks and isolated mounts in INT-01, every feature phase and INT-10. |
| Stale writes or partial publication | Preview changes underneath editor or approvals point to an old revision. | Existing revision and fingerprint checks, dependency-closed waves, private review and two independent restore rehearsals. INT-02/09/11. |
| Geography and rights | Shared trace overwritten; modern reference gains false historical precision; unauthorized media link. | GIS/content editors verify source, rights, alternatives, gaps, land controls and attribution before each affected release. |
| Catalog rows lost or counted twice | Split targets inflate coverage, rejected rows disappear or rollback still reports migrated. | Report at original key granularity. Validate both join directions and active public revision. Migration lead at INT-09/11. |
| UX, accessibility and performance | Large trees, cramped Arabic forms or hidden controls. Throttled terrain misses 7 seconds. | UX lead tests list parity, four widths, 200% type, motion and cold load. Preserve UI-08 device/speech and terrain items for owner disposition. |
| Unauthorized production expectations | Local reviewer labels mistaken for identity guarantees. Remote deployment lacks durable backups or permissions. | Keep read-only deployment and document required authentication, authorization and storage design. Owner authorizes separate production project. |
| Editorial capacity | Broad eligibility goal can mask an unresolved source edition or a long tail of withheld claims. | Publish batch-size and review throughput observations after pilot. Assign deferred owners and revisit criteria; keep outstanding claims visible at acceptance. |

Deferred items include hosted write access, physical Admin split, graph-library adoption, curated comparison prose and alternate basemap sourcing. The original Phase 14 integration direction is superseded. UI-08 acceptance remains an independent owner decision.
