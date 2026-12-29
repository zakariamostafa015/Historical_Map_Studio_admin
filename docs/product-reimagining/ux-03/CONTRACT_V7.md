# UX-03 home curation · v7 decision proposal

**Final specification 1.0 · Pending explicit contract approval.** Approve or revise the bounded curation record, usage rights, review closure, and compatibility mechanism as one contract decision. The owner has approved the [visual direction](VISUAL_REVIEW.md). Contract adoption, activation or migration, sandbox publication, and live publication each have their own authorization.

## Decision

Use one bounded `collections["home-curations"]` aggregate with the stable ID `atlas-home`. Publish it with the same Studio snapshot as the reviewed history, media rights and evidence it uses. Editors configure placements and short guided paths. Historical records remain independently owned. The ordering is editorial and carries no historical date, location or geometry. The API remains a read-only public reader and a separately composed local editor port.

The existing release already validates and commits a complete draft snapshot, and its record review keys bind collection, ID, record revision and upsert or delete. One record makes the featured lineup and both levels of order one reviewable diff. A separately published Home document would add another revision to coordinate across preview, reader caches, dependencies and restore. Extending existing `settings` would couple curation and its review to styling and map settings. A record per placement would reduce edit collisions but would require a versioned lineup and atomic review of that lineup anyway. The chosen design uses stable embedded IDs so it can split later without changing links. [Workspace](../../../src/services/studio/workspace.ts) · [Review](../../../src/domain/editorial.ts) · [Release scope guard](../../../src/domain/location-publication.ts)

## Candidate shape

The dataset union adds v7. v7 has every v6 collection and a required `home-curations` array of length zero or one. `[]`, or a record with empty `items`, produces Atlas Home with search and browse and no featured element. Null and unknown properties are invalid. Keep optional fields absent when unused. The v7 collection has the following value shape, with strict objects at each level.

```ts
type CatalogId = string; // Existing stable ID rule (lowercase kebab case, max 100)
type Localized = { ar: string; en?: string };
type Target = {
  collection: "characters" | "events" | "locations" | "routes";
  id: CatalogId;
};
type IconKey = "book" | "calendar" | "compass" | "flag" | "mountain" | "pin" | "route" | "user" | "users";
type Visual =
  | { kind: "icon"; key: IconKey }
  | { kind: "media"; mediaId: CatalogId; alt: Localized; fallbackIcon: IconKey };
type Copy = { description?: Localized; citationIds?: CatalogId[]; visual?: Visual };
type Step = {
  id: CatalogId;
  target: Target;
  introduction: Localized;
  citationIds?: CatalogId[];
  visual?: Visual;
};
type Placement =
  | (Copy & { kind: "record"; id: CatalogId; target: Target; title?: Localized })
  | (Copy & { kind: "path"; id: CatalogId; title: Localized; steps: Step[] });
type HomeCuration = {
  id: "atlas-home";
  schemaVersion: 1;
  createdAt: string;
  updatedAt: string;
  revision: number;
  author?: string;
  items: Placement[];
};
```

| Rule | Result |
| --- | --- |
| Localized title, intro, description and alt | Arabic required on a present value. Each present translation is trimmed and nonblank. Proposed maxima are 120 characters for titles, 280 for introductions and descriptions, and 180 for alt. Plain text only. Record title falls back to the canonical title if absent. |
| Ordering and growth | Array order alone defines order. At most 12 placements and 12 steps per path, at most 64 KiB UTF-8 for the curation record. A saved path can have 0–12 steps. Release requires at least two eligible steps. Stable placement IDs are unique in Home and step IDs unique in their path. Reject an ID change masquerading as an edit. Duplicate targets across contexts are valid. |
| Evidence | An editor provides exact claim citations for new historical assertions in curation copy, independently from underlying record citations. A purely navigational introduction needs none. Reviewers attest that the cited claim and locator support the text. Validate citation references and publication visibility mechanically. |
| Icons | Use the allowed keys and installed symbols; absent visual defaults to the target category or a text treatment. A symbol conveys record kind or context. |
| Existing media | v7 accepts the existing media v1 record and a v2 variant that adds required `homeUse: { embed: true; crop: boolean; offline: boolean; citationIds: CatalogId[] }`. The edition, provenance, rights, attribution and restrictions remain on the media record and its exact source locators. At least one rights citation is mandatory. Only images with verified display and delivery rights, public URL, safe content policy and a reviewed v2 media revision can be assigned. v1 and link-only media cannot be embedded. |
| Media delivery | No new bytes, external storage or arbitrary URLs in curation. Preserve original aspect unless crop is approved. Do not put private asset URLs in the published payload. Cache only when offline rights are explicit. For revocable assets, render the icon if network confirmation of current rights is unavailable. The proposed production release must prove cache and restore behavior before enabling such assets. T01 demonstrates symbols only. |

Illustrative v7 record body, using local example placeholders for the target references.

```json
{
  "id": "atlas-home", "schemaVersion": 1, "revision": 3,
  "createdAt": "2026-12-28T09:00:00Z", "updatedAt": "2026-12-28T10:00:00Z",
  "items": [{
    "kind": "path", "id": "hira-to-hijra",
    "title": {"ar": "من حراء إلى المدينة"},
    "description": {"ar": "تتبّع السجلات وشواهدها في الأطلس."},
    "visual": {"kind": "icon", "key": "route"},
    "steps": [
      {"id": "first-revelation", "target": {"collection": "events", "id": "example-hira"}, "introduction": {"ar": "ابدأ بقراءة سجل الحدث."}},
      {"id": "the-journey", "target": {"collection": "routes", "id": "example-hijra"}, "introduction": {"ar": "افتح محطات الرحلة."}}
    ]
  }]
}
```

## Concurrent editing and when to split

Use existing optimistic concurrency at both levels. An edit submits the workspace base revision and curation record revision. An incompatible workspace base returns `409 stale_workspace`. A changed record revision returns `409 stale_record`. Keep the editor's unsaved copy in memory and reread the authoritative snapshot. Show base, latest saved and working values using placement and step IDs. The editor can reapply disjoint content changes to a new base after preview. Never silently retry a mutation.

Distinguish a leaf field edit from a change to a list's ordered IDs. Two editors moving items in the same list, moving and deleting the same item, or changing an item that another editor removed need an explicit decision. Show the two complete orders and the affected rows. Moving a step in one path and changing copy on a different placement can be offered as a reviewable combined candidate only when referenced IDs and dependencies still match. Revalidate and resubmit the combined record against the latest base. Publication review is on that new revision. Older review decisions never approve a merge.

The write and review unit is appropriate while one team curates one Home and changes are small enough to compare together. Split before introducing independently owned Home lineups, per-path release or scheduling, libraries of reusable paths, or sustained edit contention on disjoint stories. Observe record byte sizes and stale conflicts by task and placement in local QA. A future version would give paths and/or placements independent revisions while keeping a small ordered Home manifest of stable references. Preserve path/step IDs and public links and retain atomic resolution from one snapshot. Separate effort is needed for that version's validation, migration, review model and tests.

## Scope, review, errors and read models

| Stage or edge | Editor and service outcome |
| --- | --- |
| Working or saved draft | Preview resolution reports target status, citation coverage, media eligibility and exact source scope beside each placement. Structurally valid saved drafts may contain existing but not yet publishable targets. Reject an absent dependency at save. Preserve input on error. |
| In review | Submit exact curation revision and dependency list derived from that same candidate. Record child paths and field-level issues. Review can be rejected with a reason. A later edit of curation, any linked target/source/citation/media revision affecting the projection, rights or eligibility marks the corresponding review stale. |
| Publish | Existing reviewed release only. Validate candidate dependencies, orphan and deletion impacts, and linked revision consistency before the atomic switch. Preserve mixed map/curation scope guards and appearance-only restrictions. Require replacement or withdrawal of affected placements when a target is being removed. Approval for a live or sandbox operation is independent of design. |
| Visitor fallback | Resolve one authorized snapshot. For an unexpectedly missing or ineligible item, hide the placement or skip that step and offer the next available one. A path with fewer than two eligible steps is unavailable. Unlocated but otherwise eligible records remain readable. Broken media uses the allowed symbol or text with no restricted request. If all features are withheld, the Atlas, search and era browse stay usable. |
| Restoration | Use existing independent draft and published restores. Publication restore is to a whole known generation, with fresh eligibility and media checks. Keep the other head intact. Restoring an older dataset never lowers the writer capability floor. |

Machine issues follow existing field paths and scoped IDs. Proposal codes are `target_unpublished`, `citation_missing`, `media_embed_denied`, `dependency_invalid`, `review_stale` and `unsupported_writer_version`; the existing stale revision codes remain authoritative. Validation uses field-local messages, affected placement/step IDs and actionable recovery. Use an unavailable working/saved/published preview state when a revision is absent. Compose a neutral responsive Home presentation from a typed application projection that an Admin preview may use without importing the visitor route. The production reader cannot query working or saved scope.

## Protocol compatibility and rollout

The dataset version is independent from record versions. Keep the existing edit, review and publish operation envelopes. Negotiate support on the existing endpoint. `GET /api/studio-data?snapshot=published&acceptDataset=7` asks for the exact snapshot up to v7. Default legacy public reads of a v7 publication receive a deterministic v6 projection: drop `home-curations`, map approved v2 media to its unchanged v1 public fields and omit v7 usage metadata. Only fields already safe to expose through the public API may survive this projection. Reject a projection that would break legacy references. Mark the response as a read-only projection and keep the true publication revision. Legacy private reads of v7 return `409 unsupported_snapshot_version` with an upgrade message. Native v1–v6 snapshots keep their supported shapes and behavior.

Use `acceptDataset=7` for reads and `X-Studio-Writer-Dataset: 7` for local authoring. Absence denotes the current client, whose maximum is v6. Reject duplicate, malformed or unknown declared values with `400 invalid_dataset_version`; accept declared writer 6 as legacy during rollout. A negotiated read can return an older exact dataset. Report effective version in `X-Studio-Dataset-Version` on successful negotiated reads and set `X-Studio-Dataset-Projection: v7-to-v6` only on a compatibility projection. For an oversight that prevents a safe projection, respond with `409 unsupported_snapshot_version`, never a fabricated or partial success. Check that legacy clients tolerate these additive response headers. Do not add a response field that an existing strict envelope rejects.

Modern writes carry `X-Studio-Writer-Dataset: 7`. The local service treats absence as legacy support through v6. Check the persisted workspace writer floor **before parsing or dispatching any mutation**, including edit, review, import/apply, publish and both restores. For v7 activation, atomically set the floor to 7 with the first enabled generation. Both this floor and the versions of current heads participate in the guard. A rejected request returns `409 unsupported_writer_version` and cannot change any data, revisions, backups or review decisions. v7 writes still require exact base and target revisions. Capability negotiation is version coordination and does not grant write access.

Check locality first. Check compatibility once before parsing and again against the live generation within the serialized mutation, so activation racing with a legacy request cannot slip past the first check. Use the existing request limit, origin policy and revision checks after compatibility validation. Headers are capabilities claimed by the client; the server remains authoritative.

On disk, add `writerDatasetFloor: 7` to every generation from activation onwards. Accept its absence only for generations that predate activation and contain no newer head. Persist the floor even after independent restores move both heads to v6. The existing strict generation parser then fails closed if an unguarded old binary encounters a generation with the new field, including after restore. Keep a version-aware adapter at the active workspace. Do not deploy an old writer against files with v7 history or reset the floor as part of rollback. Add this field to the generation format specification; it is not part of StudioDataset or an export.

| Example | Response |
| --- | --- |
| Existing client, v6 published and draft heads, legacy workspace | Current v6 payloads and current editor checks. |
| Existing reader, v7 published head | Safe version-6 public projection from the same authorized membership and publication revision, with explicit projection metadata. |
| Existing writer tries to import its v6 export after v7 activation | Reject before dispatch, even with current base revision and while both heads have been restored to v6. |
| Modern client imports a lower-version file into a v7 workspace | Reject downgrade before applying. An authorized explicit migration preview can initialize missing curation only when starting from a legacy workspace. |
| Modern client inspects historic v5 draft revision | Exact v5 bytes through the authorized read service. History is preserved. |

Deploy the new read adapter and guarded writer first while heads remain at their current versions. Verify old bundles and caches before separately authorized activation. Add opt-in capability to the staged reader and writer. The public service worker must distinguish the negotiated request URL and compatibility status. Keep private and projected mutation data out of the public cache. A writer implementation from before the floor guard cannot safely open a newer workspace mount. Roll back application versions only with a read-only legacy compatibility entry or a proven older snapshot in an isolated, separate workspace. Never put an older process against a migrated workspace path. Preserve audit records and sealed original bytes before any migration proposal is accepted for execution.

Candidate migration is additive in an authorized disposable rehearsal. Validate and fingerprint the exact input, preserve previous generations, construct a v7 candidate from v6 with empty curation and unchanged historical records, then validate and read back. Repeating produces byte-equivalent content and no extra generation after a confirmed write. Validate interruption before atomic activation, after a lost acknowledgement, and during independent restores. Dry-run no-op on unsupported inputs and report them. A historical v1–v5 conversion follows its already approved version path to v6 first or is left untouched.

## Release closure and exact validation

Build a forward set from each proposed placement: target record, claims or displayed summaries used, source and locator for each cited claim, selected media, its rights sources, and any linked location or route evidence actually used in the projection. Resolve against the candidate publication at one revision. Walk by typed collection and stable ID, deduplicate, visit no private or out-of-candidate record, and report cycles or invalid references where the domain disallows them. Check changes in the reverse direction as well: deleting or changing a record or rights grant used by existing curation must surface all affected placements and steps even when nobody edited Home. Publication may include a reviewed target inserted in the same candidate. Presence in a working or saved draft by itself does not make a target eligible.

For an exact review, store `curationClosure: Array<{collection: CollectionName; id: CatalogId; revision: number}>` on the existing private review decision for curation upserts. Reuse the strict collection enum and positive record revision rule. Sort and deduplicate by collection and stable ID. Include the Home record revision with review's own target, and apply the existing eligibility checklist. Recompute the list before approval and release. Adding, removing, or changing a displayed dependency invalidates the decision, including when a record ID stays the same. Prevent data edits that preserve a revision counter for altered content. A decision from an older format with no closure cannot approve a v7 curation upsert. Preserve exact delete decisions and record which downstream placements were detached by the same release. Keep review metadata out of the public read model.

Unpublished targets, missing or nonlocatable evidence, restricted media, invalid dependencies and stale revisions have separate blockers. Working edits can show incomplete values and reasons. Saving a structurally valid draft can retain an existing but ineligible target; breaking an actual reference fails save. Review and release require the full closure and display eligibility. Validate location and route eligibility without inventing geometry. Sort issue paths deterministically, report the action to correct each blocker, and preserve unsaved input for conflicts or validation failure. The approved graphic uses the same media projection in all preview scopes.

For v7, allow Home embedding of an image only if it is approved for the exact use from a safe public origin and confirms embed permission, with attribution and an evidence locator. Require an explicit distribution grant before cache or offline delivery. When current rights cannot be established for an asset with revocable permissions, use the approved icon. If there is no authority able to confirm the current grant for the serving context, that asset is ineligible for v7 embedding. Preview and fallback must make zero forbidden requests. To recover a previous publication, check its asset references against the current rights inventory, which may block restoring that generation. Continue to expose historical claims without a visual when a permitted reviewed release removes a restricted asset.

## Verification required for implementation

- Run old-client read and write cases with the actual legacy client and versioned adapters. Exercise every mutation, including full import and both restores, after v7 activation. Compare exact pre/post head, generation, review, curation and backup fingerprints. Prove stale, forged, missing and malformed version claims cannot bypass the revision guard or local-editor authorization.
- Round-trip v1–v7 reads and exports with strict schemas, including absent fields, bad references, unknown fields, excessive size, duplicate IDs and duplicate order operations. Confirm legacy readers do not accept arbitrary v7 payloads. Introduce v7 through version-capable readers. An old writer cannot save the old projection back.
- Exercise simultaneous edits, simultaneous reorder, delete versus edit, lost response and explicit reapply. Verify exact curation and dependency approvals, appearance-only denial, mixed map plus curation release, and coordinated recovery.
- Verify no private URLs or drafts in published responses, no fetch for restricted media, icon fallback, withdrawn rights, cache freshness and safe restore. Run the same scenario with JSON-backed and memory adapters (AC01–05, AC08, AC10 and version cases AC06–07, AC09, AC11). Positive release and restoration require a separate sandbox grant.
- The [T01 decision model](contract-review.test.mjs) tests compatibility rules without creating or mutating a Studio workspace. Its results are preliminary evidence for this proposal. Production v7 integration and migrations remain unrun.

Required acceptance for the v7 decision is the two-adapter result, mixed release closure and atomic rollback proofs, and an actual legacy client against the new local adapter. Include an unguarded legacy binary opening an activated fixture, plus a request that started before activation and reached the mutation lock afterwards. Both must leave all generations, pointers, approvals and write logs unchanged. A mock or model alone does not satisfy that acceptance.
