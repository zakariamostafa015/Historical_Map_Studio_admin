# Visual content and Studio media management

An image helps a visitor recognize a topic. It cannot establish an identity, location, relationship or event. Design media alongside the first affected feature. UX-10 consolidates the library and usage view.

| Owner and phase | Public treatment | Studio management and fallback |
| --- | --- | --- |
| Home and featured stories · UX-03 | One quiet landscape with safe text space, compact thumbnails | Select approved assets per entry, check the crop and preview absent imagery. Use a small symbol and title if missing |
| Locations, landmarks and regions · UX-04 | Category markers for settlement, cave, mountain, site, region or unknown. Use credited modern images with dates when known | Choose type, assign image, inspect scale and collision. A generic site symbol cannot establish coordinates |
| People and biography · UX-05 | Name medallion or respectful emblem. No invented verified portrait | Manage Arabic and English labels and usage restrictions. Default to name treatment for the Prophet ﷺ and Companions. Never present a generated likeness as authentic |
| Genealogy and comparison · UX-06/07 | Small name symbols on nodes, readable list, consistent person identity | Inherit approved person media and show affected branches and rosters on replacement. Text remains usable without an image |
| Events and eras · UX-08 | Category symbol and optional labelled scene. Distinguish an illustration from a document | Assign category and approved artwork. Review uncertainty and rights independently. Fall back to date and icon |
| Journeys and stops · UX-09 | Traveler symbol, distinct stop marker and optional credited view | Preview path, legend, story and static step. Inherit traveler and place assets where valid. Show an accessible numbered stop if absent |

## Existing support and proposed metadata

The [strict record definitions](../../src/domain/studio-data.ts) include media kind, localized title, URL, source ID, rights, attribution, restrictions and optional `allowPublicLink`. Characters, locations and events can reference media IDs. Linking permission alone does **not** establish rights to embed, crop or redistribute. The packaged media collection is empty at planning time.

Use a proposed display catalog keyed by stable asset ID and usage record for design tests. Keep it outside canonical JSON. When durable usage metadata is needed, follow the [versioned contract decision](APPROVALS.md) with backward compatibility, migration tests and separate owner approval.

| Group | Proposed fields and rule |
| --- | --- |
| Identity | Asset ID, owner kind and ID, role, order, icon key, visual category, historical classification and related media ID. Reuse assets by reference |
| Provenance | Creator, source, locator, origin URL, date, license and version, attribution, restrictions, display, derivative, cache and redistribution permissions, expiry and review decision |
| Accessibility | Arabic alt, English alt when available, decorative flag, visible caption and long description for complex diagrams. Never repeat a decorative symbol to a screen reader |
| Delivery | Approved variant, MIME type, dimensions, size, checksum, crop and focal point, fallback icon, loading state and asset revision. Preserve original aspect and avoid layout shifts |
| Governance | Draft and publication visibility, review revision, impacted references, replacement history and rights withdrawal. Never use a verified badge for decorative imagery |

## Editor walkthrough and tests

Search by record or asset → inspect provenance and reuse → choose role and fallback → write alt text → preview phone, desktop, portrait crop and no-image mode → compare impact → save and submit the exact revision. On replacement list every dependent profile, tree, event, stop and featured card. Keep attribution reachable beside the work, including on mobile. Changing rights requires renewed review and cache handling.

Validate input names, IDs, schemes, host policy, content type and allowed dimensions. Reject unsafe links, path traversal, executable content and incomplete mandatory rights. Do not load untrusted remote imagery while inspecting it. No uploads or new external storage in this program. Use rights-cleared local examples in a private catalog until permissions are established. Preserve separate source imagery and generated terrain paths.

Test denied, missing, revoked, expired, slow, uncached, decorative, long-alt and broken assets. Check keyboard access to credits, cropping at 320 px, Arabic names without thumbnails and no restricted network fetch. Reserve dimensions, supply appropriate variants and load secondary art on demand. Do not assume a service worker may cache licensed media. Block a release that would expose a restricted file.
