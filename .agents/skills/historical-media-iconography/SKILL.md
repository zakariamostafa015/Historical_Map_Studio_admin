---
name: historical-media-iconography
description: Plan or verify imagery, medallions, category icons, map markers, attribution, fallback states and Studio media management for people, genealogy, events, places, landmarks and journeys.
---

# Historical media and iconography

Where media usage or attribution cannot survive a round trip, submit a versioned contract proposal with compatibility, migration and recovery tests. Require separate owner approval first. Include representative mobile and desktop permission, credit and fallback states in the design review. See [UX approvals](../../../docs/product-reimagining/APPROVALS.md).

Start at [Progress](../../../docs/product-reimagining/PROGRESS.md) and [media ownership](../../../docs/product-reimagining/MEDIA_AND_ICONOGRAPHY.md). Inspect the [media record](../../../src/domain/studio-data.ts) and [catalog fields](../../../src/admin/catalog-fields.tsx) before promising persistence.

1. Name the owning record, all affected displays and editor. For a family node follow the person. For a journey check traveler, route and stop separately. Do not assume all collections accept media IDs.
2. Separate provenance, representation type and permission. Public-link permission does not grant embedding, cropping, caching or redistribution. Fail closed on missing rights, untrusted links, withdrawn permission or unknown display scope.
3. Choose a respectful alternative. Use a name medallion or text for an unsupported portrait. Use an appropriate symbol and readable name for an event or site. Neither an illustration nor a marker proves a claim or a coordinate.
4. Specify Arabic alt text, decoration rules, credits, dimensions, variants, mobile crop, fallback and impact on every referring record. Keep metadata proposals outside strict schemas until separately authorized.
5. In the authorized private editor demonstrate assignment, missing rights, correction, replacement impact, withdrawal and text fallback. Verify no forbidden fetch. Preview each scope and confirm exact review and publication blockers.

Run the [visual and editorial checks](../../../docs/product-reimagining/TEST_STRATEGY.md) appropriate to the phase. Capture phone and desktop evidence including slow, absent and restricted artwork. Record known license and display gaps without uploading or publishing assets.
