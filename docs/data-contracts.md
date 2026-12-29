# Studio data contracts

Schema version 1 uses `data/schema-version.json` and one JSON array per collection. The exported envelope contains `schemaVersion` and a `collections` object with 21 named arrays. Older envelopes that omit `shared-route-legs` load with an empty array. The [generated Draft 2020-12 schema](studio-data.schema.json) describes their structural constraints. `npm run validate:data` also checks references, ordering, date semantics and geometry. Run `npm run schema:generate` after editing the source contracts.

## Version 2 snapshot envelope

Studio reads both snapshot versions in the public reader, Admin and workspace history. The bundled data remains v1. V2 requires all v1 collections plus `external-identity-bindings`, even when there are no bindings. Existing records keep their record schema version and stable IDs. Each binding uses record schema version 2, a unique Explorer catalog/collection/original ID, a typed primary target, typed dependent targets, a rationale and at least one claim citation. Shared canonical targets can link several legacy keys. Existing character `explorerId` values can nominate an identity for review. The recorded binding is authoritative for its source key. [V2 JSON Schema](studio-data-v2.schema.json)

Export preserves the snapshot version. Older v1 readers require v1 exports. An explicit import preview and apply upgrades v1 to v2 even when the record diff is empty. A v1 import into a v2 draft keeps it at v2. Publication changes the public snapshot version only after the explicit publish action. Restoring a draft or publication uses the selected snapshot's version and the existing revision rules for restored records. Earlier generations remain available. [INT-02 migration decisions](platform-integration/phases/phase-02.md#approved-compatibility-and-migration-decisions)

## Records and relationships

IDs are lowercase kebab-case and unique within their collection. References identify the target collection and ID. Every record carries schema version, creation and update timestamps, and a positive revision. Authorship is optional. Editorial records carry a status and claim-specific citations where applicable. Citations link to bibliographic sources and name a specific page, section, narration, dataset version, archive ID or URL.

| Collections | Relationship |
| --- | --- |
| Maps and styles | Each map mode has one source profile. Map styles reference a map. Label styles can be reused by regions. Settings can select defaults. |
| Locations and names | A location can have several names and validity periods. A modern reference centroid is separate from the historical geometry and its provenance. |
| Regions | A dated version can use a label anchor, a sourced Polygon or MultiPolygon, or both. Separate IDs preserve earlier interpretations and `regionGroupId` links versions. |
| Events and people | Participants link one event to one person per role. Event-location records link one event to one location per role. A person-location association can exist independently of either an event or a journey. |
| Routes, segments, shared legs, and waypoints | A route belongs to one person and owns ordered segments. Each segment names two stops. A drawn segment owns its waypoints or references a shared leg that owns them. The route-event link keeps the event independent. |
| Sources, citations, media, and reviews | Citations and media refer to sources. Reviews identify the collection, record and revision under review. |

Phase 05 adds optional `map-styles[].overlayTint` with a hex color and opacity, and optional `settings[].mapStyleIdsByMode` with `historical` and `reference` references. Each mode uses its selected style, then the legacy default if it belongs to that basemap, then neutral raster settings. The shared typography choice uses `defaultLabelStyleId`. Existing version 1 snapshots can omit both new fields. The `seaTint` field is reserved for a separately sourced water overlay.

Phase 09 adds optional `settings[].atlasDisplay` to version 1. The title has required `ar` and `en` text. `initialCamera` defines a WGS 84 `center`, a `zoom` from 2 to 17, and optional `bounds` in west, south, east, north order. Ordered bounds must enclose the center and stay within the map projection. When bounds are supplied, the viewport fits them with the configured zoom as a cap. First load and explicit reset use the setting. Snapshot previews and public interactions leave the user's camera in place. The settings use normal draft, publication, and rollback. Version 1 snapshots without the field use the regional opening view.

## Geography and dates

Canonical positions are two-dimensional WGS 84 decimal degrees in `[longitude, latitude]` order. Longitude is within ±180° and latitude within ±90°. A location with unknown historical coordinates uses null geometry and unknown accuracy. A zero pair cannot encode missing geometry. Range checks can detect some reversed pairs. The source and map review establish the order when both values fit either axis.

Render historic area boundaries softly. Polygon rings must close, enclose an area and avoid self-intersections. Split polygons at the antimeridian before import. A known-stop segment carries null geometry, an undrawn status and no waypoints. A drawn segment stores a LineString whose positions match its ordered waypoint records. Only drawn geometry can be animated. Editors and playback displays use the recorded evidence and confidence.

A historical date can be unknown, a point, or an inclusive range of source dates with year, month or day precision. Partial range endpoints expand to the first and last possible days at their stated precision for ordering checks. Negative years are before the calendar era and year zero is invalid. Gregorian dates use proleptic Gregorian month lengths. Observed Hijri source dates can use day 30 in any month. Preserve the original wording and certainty. An optional estimated overlap records the other calendar and its estimation method.

The location editor stores a confirmed gazetteer point under `modernReference.centroid` and links its source and uncertainty by citation. `geometry` and `coordinateProvenance` describe the historical feature. Editing the reference coordinates removes its automatic gazetteer citation so the editor can attach evidence for the new point. A single workspace edit can include the location, aliases, sources and citations. The duplicate preview compares existing records and displays their incoming references without modifying the dataset.

Phase 06A adds optional `settings[].locationAppearance.defaults`, `settings[].locationAppearance.byCategory` keyed by `featureType`, and `locations[].appearance`. Each contains optional marker and label fields. Inheritance applies to each field, including paint fields for hover and selection. Built-in defaults apply first, followed by the global, category, and individual values. The validator checks individual field bounds and the effective minimum and maximum label zoom at each level. Removing an override restores its inherited value. Older version 1 snapshots continue to load with built-in defaults.

The map uses saved point coordinates or an interior display anchor for polygons. It derives uncertainty-radius overlays at render time. Label anchors, filter controls and viewer language preferences are presentation state. The published snapshot supplies historical geometry and evidence, with the editor using a separate layer for modern reference points.

## Imports and exports

Export sorts object keys and top-level collection records by ID. Meaningful arrays such as waypoints, segments and layer order keep their order. Import preview checks the version, sees existing targets in the resulting dataset, and reports the additions or any conflicting IDs. Identical IDs with identical records are skipped. Changes to existing IDs use a revision-checked edit. Apply requires the preview fingerprint and workspace revision and repeats validation before saving. Unsupported versions produce a field error.

See the [workspace instructions](security-and-deployment.md) for local editing, revision history and recovery.

## Historical region validity and display

Phase 07 adds optional `regionGroupId`, `notes`, `boundaryEvidence` and `appearance` fields to version 1 regions. Alternate names accept optional localized `explanation`. The fields are additive and existing datasets and generations load without conversion. `regionGroupId` identifies an editorial group, and may equal the stable ID of the original version. `era` is an editorial grouping from the record. It does not supply dates for the record.

The dated map label can use a cited alternate name with stated or approximate validity. It uses the existing year matcher, including inclusive endpoints and estimated calendar overlap. When dated names overlap, one eligible match marked `preferredForDisplay` resolves the overlap. Older records may omit this optional flag. An unresolved overlap, disputed or unknown validity, or a missing citation keeps the primary label and explains the decision in region details. The selected name is derived at display time from the active snapshot and year.

The date filter intersects the selected calendar year with the recorded date or inclusive range. The original calendar, precision, text, and certainty stay in the data. For a different calendar, the Studio uses a stored `estimatedOverlap` or calculates an approximate overlap with the Explorer civil calendar arithmetic. Dates with unknown validity stay available in the undated view or under their assigned era. Year zero is invalid.

A region boundary renders when geometry, dated validity with stated, approximate, or disputed certainty, eligible confidence, and specifically linked boundary evidence are available. A legacy record can retain its stored geometry with missing evidence and appear as a label or list item. A label anchor is an independent WGS 84 point for typography. Supplemental evidence and open drawing paths are kept separate from published map geometry. Appearance values and the reusable label style govern display without changing a date or position.

Local demonstration overlays can use the optional version 1 field `illustrativeBoundary`. It contains a provenance `explanation` and `contextCitationIds`. An overlay carries its dated display range and uses the normal polygon topology checks. The renderer gives it a separate illustrative treatment, label suffix, and disclosure. The validator rejects a record that combines this field with `boundaryEvidence`. The editor retains the illustrative designation when a vertex changes.

## Character, event, and evidence workbench

Character IDs are stable Studio IDs. An optional `explorerId` is a unique binding to an Explorer identity. Optional `biographyUrl` and `biographyCitationIds` record the link and evidence independently of the localized introductory text.

An event’s optional `regionIds` reference individual region versions. Participant and event-location roles retain their own citations. An event’s `citationIds` cover its identity and timing. `summaryCitationIds` and `detailCitationIds` cover the separate text fields. Each optional narrative section has a stable ID, localized formatted text, and its own citation IDs. Version 1 records can omit these additions and keep their existing plain-text details.

Publication checks for citations on new or materially edited claims and relationships. Linked sources and citations use replacement records and explicit relinking when corrected. An optional source `attribution` records required credit. Media display a public link only when `allowPublicLink` records permission. Rights and restrictions remain part of each media record.

### Version 3 character profiles

The [v3 snapshot contract](studio-data-v3.schema.json) adds optional `characters[].profile` fields. Character IDs, record metadata and the identity-binding collection retain their existing contracts. The packaged v1 seed and strict v1 and v2 snapshot formats remain readable. In the loopback editor, an explicit empty v3 import preview upgrades the saved draft from v1 or v2 without record changes. Applying it requires the preview fingerprint and workspace revision. Publication and restore retain the selected snapshot's version. Importing an older snapshot into v3 retains the v3 envelope.

- `profile.biography.ar` holds ordered Arabic blocks. `en` optionally holds a separate English document. Blocks have stable IDs and contain paragraphs, two levels of headings, ordered or unordered lists, or quotations. Ordered inline runs carry escaped text with optional bold, italics and a safe HTTP(S) link, or one inline citation marker with one or more canonical citation IDs.
- Each marker keeps its position in the text and references a specific citation, which points to the source work and locator. Repeated markers can point at the same citation. Citation replacement lists affected positions individually. Cited prose and life dates use the owning character's revision for review.
- Optional `profile.birth` and `profile.death` each carry a source-precision historical date and its claim citations. A missing field and an explicitly unknown date remain distinguishable. Existing localized plain biographies are used as the fallback for their language, and existing biography links and evidence stay available.

The read-only Explorer compatibility rehearsal retains original node paths and locators for held biographies. Conversion requires explicit, reviewed citation targets for each marker. Unsupported structures hold the affected biography for editorial review. [INT-03 workflow](phase-guide.md#int-03--edit-and-read-character-profiles)

### Version 4 relationship claims

The [v4 snapshot contract](studio-data-v4.schema.json) adds the required `relationship-claims` array and retains the v3 character and v2 binding fields. The version belongs to the snapshot envelope. Claims use the existing record metadata and revision workflow. Start editing through a revision-bound import preview and explicit v4 upgrade. The initial upgrade adds an empty collection. Existing v1–v3 snapshots and their exports retain their respective formats. Older imports into v4 keep the current envelope.

Each claim has two stable Studio character references, a kind, confidence, and claim-specific citation IDs. Parentage uses `fromPersonId` for the parent and `toPersonId` for the child, with an optional father or mother role. Spouse claims use unordered endpoints. An optional `validDuring` uses the existing historical-date representation. `originalText` holds wording preserved from the source. `disputeId` groups disputed parentage for the same child and role. Overlapping claims about different people in the same named parent role need one shared dispute group. Treat uncertain and cross-calendar intervals conservatively when checking overlap.

Only documented and cited parentage enters the ancestry index. Reviewed alternatives and other uncertain claims appear with separate evidence. An alternative group needs at least two distinct proposed parents with claim-specific citations before approval or publication. Saved claims may retain evidence gaps during review. Endpoint and evidence references participate in deletion protection. Replacing a locator uses the existing citation replacement and explicit relink workflow.

### Version 5 event relations

The [v5 snapshot contract](studio-data-v5.schema.json) adds a required `event-relations` array. Each row uses the standard record metadata and revision, `fromEventId`, `toEventId`, claim-specific `citationIds`, and optional `originalText`. Both endpoints must exist and differ. A directed pair occurs once. A reverse link is a separate claim and has its own evidence and review. Approval and publication require a citation with a specific locator. The editor reports dependencies at both endpoints and uses the existing citation replacement and deletion workflows.

An explicit import preview upgrades a draft to v5 and initializes an empty collection. The packaged seed and v1–v4 snapshot formats stay readable. Older imports into v5 retain v5. Exports and restores follow the selected snapshot version. The Atlas and Admin share the same link and place history projections. A place's region period links come from its linked events' explicit `regionIds`.

## Route authoring and shared geometry

Routes record movement context and claim citations for each character’s participation. `regionIds` links a route to dated region records for the era filter. A selected year uses the source calendar or an approximate cross-calendar overlap. Undated routes appear in a dedicated directory group and have no line on a selected-year map.

A journey segment with `status: "shared"` stores its own start and end IDs, use citations, `sharedLegId`, and `sharedDirection`. The reusable `shared-route-legs` row owns the trace or gap, travel mode, geometry citations, and ordered waypoint IDs. Each waypoint belongs to exactly one local segment or reusable leg. Resolve shared directions on read. An independent fork copies the selected path and cites the original shared ID and revision in `forkedFrom`.

The local edit operation accepts `sharedLegConfirmations` with the shared leg ID and the exact set of route, person, and segment IDs affected by each edit. The workspace recomputes that set against the prior and candidate snapshots under its write lock. It rejects missing or stale confirmations. Shared path changes keep journey records intact and advance the shared leg revision. Waypoint evidence changes also advance the owning leg revision. An illustrative trace requires explanatory notes and an approved review of its saved revision.

For routes with movement context, adjoining legs must meet at the same stop, and drawn lines must meet at a common position. A drawn endpoint must match the historical area or fall within the point’s uncertainty radius with a minimum tolerance of 100 m. Unlocated stops can appear on undrawn legs. Full JSON exports preserve the ordered legs, gaps, references, and citations. Geometry-only GeoJSON exports contain each drawn leg as a separate line in journey order.

## Version 6 journey stop event associations

The [v6 snapshot schema](studio-data-v6.schema.json) adds `route-stop-event-links`. Older snapshots read and export in their original format. Admin uses the existing upgrade preview and fingerprinted apply to enable the new collection in a draft.

A stop event link references an existing event, route, route segment and named location. Use `stopKind` `start` or `end` for a segment endpoint and `waypoint` with a stable `waypointId` for an interior stop. The anchor resolves in the route’s direction, including reversed shared legs. It requires cited documentation on the route segment use or interior waypoint. Each event may be attached to one stop occurrence per route and may have independent attachments to different travelers’ routes. Same-calendar dates that are demonstrably disjoint fail validation. The stop association has documented placement and its own `citationIds`, which are required for approval and publication. A citation supplies the source and exact locator. An event with unresolved placement can use the existing journey-level `route-event-links` contract.

Atlas and Admin derive step cards from the snapshot and existing timeline filters. An unlocated but documented stop can expose event evidence in the text story. The card uses the existing event’s source calendar, precision and uncertainty. The year view continues to derive participation from event role records. Event association revisions and retirements use the existing editorial queue and snapshot restore.

## Version 7 Home curation

The [v7 snapshot schema](studio-data-v7.schema.json) adds the optional `atlas-home` record in the required `home-curations` collection. The collection holds zero or one record. The ordered arrays hold up to 12 placements and 12 steps per path. Stable IDs identify placements and steps. Editorial order carries no geographic or chronological assertion. An empty curation keeps search, era browsing and the Atlas available.

Media v2 adds the permission fields `homeUse.embed`, `crop`, `offline`, and rights citation IDs. A published placement resolves its record, evidence, media and related map dependencies in one snapshot. Home review decisions bind the exact dependency revisions in private `curationClosure` metadata. Deployed views and legacy snapshots use the negotiated [read and write rules](security-and-deployment.md#v7-generation-format-and-writer-compatibility). [Approved v7 contract](product-reimagining/ux-03/CONTRACT_V7.md)

## Editorial decisions and research gaps

Version 1 datasets and legacy editorial rows load with their original metadata. The local editor records workflow decisions in its private workspace generation. Approval binds to the saved record revision or pending deletion. The editor derives publication status from snapshot membership. A restored draft starts a fresh review for changes against the current publication. Canonical JSON downloads carry the data records. The full directory backup preserves decision history.

The completeness view uses explicit historical relationships to find disjoint dates at their recorded precision in the same calendar. Across calendars, it reports disjoint projected year ranges. An unknown date stays unknown. Citations whose source has no `lastCheckedAt` or whose last check is older than 365 days appear in the review list. The completeness view reports research gaps, while the publication gate validates the claims, geometry and references affected by the current release.
