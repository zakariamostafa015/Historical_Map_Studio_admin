# Journey playback, map and motion

Trace [transport](../../src/map/journey-transport.tsx), [player](../../src/map/journey-playback.ts), [story](../../src/map/journey-story-view.tsx) and [route editor](../../src/admin/route-editor.tsx). Preserve one time engine and one sampler for each active trace and its leading marker.

| State or input | Visible outcome | Guard or alternative |
| --- | --- | --- |
| Select a journey | Traveler, source date, endpoints, confidence, stops and Play | No automatic camera chase. Give a text list for stops-only data |
| Play a drawn leg | Reveal vertices in their recorded order, interpolating only within the current drawn segment. Marker occupies the same sampled end | Speed (proposed 0.5×, 1×, 2×) and marker position are illustrative. Never derive historical arrival times |
| Reach a documented stop | Pause for the associated story, linked event and locator | Announce once. Resume on request. Opening evidence preserves progress |
| Encounter an undrawn gap | Stop motion, explain «هذا الجزء غير موثّق جغرافيًا» and offer the next known stop | No connector, shortcut, map-matched road or misleading jump. Separate the next trace |
| Seek, replay or change traveler | Recompute traces and text from one position. Show independent travelers by label, symbol and color | Only sequence journeys where the evidence permits it. Name alternatives. Deduplicate shared events |
| Follow or pan | Follow only on request. Pan suspends it. A visible control resumes | Never recenter because a sheet changes height |
| Background or reduced motion | Pause in background. Static trace with previous/next text steps for reduced motion | Switching preferences mid-leg retains the current stage and evidence |
| Change year | Historical progress retains earlier context. Year snapshot scopes the selected year | Preserve empty years and unknown dates. Explicitly confirm cross-year navigation |

Place the player beside the canvas. Keep the current person, pause, step and stage count visible. Put speed, follow and details behind named controls when space is short. Offer buttons in addition to scrubbing. In Studio preview the same journey for working, saved and published snapshots, including reversed shared segments, changed users, invalid references, alternatives and isolated unknown legs.

## Cartographic guardrails

Preserve [map configuration](../../src/map/map-config.ts) and the [geospatial pipeline](../geospatial-pipeline.md). Store WGS 84 longitude then latitude. Natural Earth II has regional bounds [24, 11, 62, 39], native zooms 3–6 and a detail warning above 5. Overzoom supplies no new evidence. Retain “Made with Natural Earth” and “© OpenStreetMap contributors” on the respective maps with their links. Never prefetch reference tiles for offline use. Keep the documented ignored raster and tile paths and existing hosting and usage limits.

For any viewport or conversion change, check known control coordinates before and after resize and provider changes at matched zoom. Record numeric drift, projection, expected tolerance from the existing pipeline, and visual overlays. Keep modern context separate from historical claims. Missing terrain needs an honest partial/offline state and a text path. No basemap replacements are proposed.
