# Studio data contracts

Schema version 1 uses `data/schema-version.json` and one JSON array per collection. The exported envelope contains `schemaVersion` and a `collections` object with all 20 named arrays. The [generated Draft 2020-12 schema](studio-data.schema.json) describes their structural constraints. `npm run validate:data` also checks references, ordering, date semantics and geometry. Run `npm run schema:generate` after editing the source contracts.

## Records and relationships

IDs are lowercase kebab-case and unique within their collection. References identify the target collection and ID. Every record carries schema version, creation and update timestamps, and a positive revision. Authorship is optional. Editorial records carry a status and claim-specific citations where applicable. Citations link to bibliographic sources and name a specific page, section, narration, dataset version, archive ID or URL.

| Collections | Relationship |
| --- | --- |
| Maps and styles | Each map mode has one source profile. Map styles reference a map. Label styles can be reused by regions. Settings can select defaults. |
| Locations and names | A location can have several names and validity periods. A modern reference centroid is separate from the historical geometry and its provenance. |
| Events and people | Participants link one event to one person per role. Event-location records link one event to one location per role. A person-location association can exist independently of either an event or a journey. |
| Routes, segments, and waypoints | A route belongs to one person and owns ordered segments. Each segment names two known locations and owns ordered waypoints. The route-event link keeps the event independent. |
| Sources, citations, media, and reviews | Citations and media refer to sources. Reviews identify the collection, record and revision under review. |

Phase 05 adds optional `map-styles[].overlayTint` with a hex color and opacity, and optional `settings[].mapStyleIdsByMode` with `historical` and `reference` references. Each mode uses its selected style, then the legacy default if it belongs to that basemap, then neutral raster settings. The shared typography choice uses `defaultLabelStyleId`. Existing version 1 snapshots can omit both new fields. The `seaTint` field is reserved for a separately sourced water overlay.

## Geography and dates

Canonical positions are two-dimensional WGS 84 decimal degrees in `[longitude, latitude]` order. Longitude is within ±180° and latitude within ±90°. A location with unknown historical coordinates uses null geometry and unknown accuracy. A zero pair cannot encode missing geometry. Range checks can detect some reversed pairs. The source and map review establish the order when both values fit either axis.

Render historic area boundaries softly. Polygon rings must close, enclose an area and avoid self-intersections. Split polygons at the antimeridian before import. A known-stop segment carries null geometry, an undrawn status and no waypoints. A drawn segment stores a LineString whose positions match its ordered waypoint records. Only drawn geometry can be animated. Editors and playback displays use the recorded evidence and confidence.

A historical date can be unknown, a point, or an inclusive range of source dates with year, month or day precision. Partial range endpoints expand to the first and last possible days at their stated precision for ordering checks. Negative years are before the calendar era and year zero is invalid. Gregorian dates use proleptic Gregorian month lengths. Observed Hijri source dates can use day 30 in any month. Preserve the original wording and certainty. An optional estimated overlap records the other calendar and its estimation method. Phase 03 stores the supplied overlap and leaves conversion to the timeline phase.

The location editor stores a confirmed gazetteer point under `modernReference.centroid` and links its source and uncertainty by citation. `geometry` and `coordinateProvenance` describe the historical feature. Editing the reference coordinates removes its automatic gazetteer citation so the editor can attach evidence for the new point. A single workspace edit can include the location, aliases, sources and citations. The duplicate preview compares existing records and displays their incoming references without modifying the dataset.

Phase 06A adds optional `settings[].locationAppearance.defaults`, `settings[].locationAppearance.byCategory` keyed by `featureType`, and `locations[].appearance`. Each contains optional marker and label fields. Inheritance applies to each field, including paint fields for hover and selection. Built-in defaults apply first, followed by the global, category, and individual values. The validator checks individual field bounds and the effective minimum and maximum label zoom at each level. Removing an override restores its inherited value. Older version 1 snapshots continue to load with built-in defaults.

The map uses saved point coordinates or an interior display anchor for polygons. It derives uncertainty-radius overlays at render time. Label anchors, filter controls and viewer language preferences are presentation state. The published snapshot supplies historical geometry and evidence, with the editor using a separate layer for modern reference points.

## Imports and exports

Export sorts object keys and top-level collection records by ID. Meaningful arrays such as waypoints, segments and layer order keep their order. Import preview checks the version, sees existing targets in the resulting dataset, and reports the additions or any conflicting IDs. Identical IDs with identical records are skipped. Changes to existing IDs use a revision-checked edit. Apply requires the preview fingerprint and workspace revision and repeats validation before saving. Unsupported versions produce a field error.

See the [workspace instructions](security-and-deployment.md) for local editing, revision history and recovery.
