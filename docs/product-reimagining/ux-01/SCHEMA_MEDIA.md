# Schema & Media Evolution Proposal

**Decision requested at Checkpoint A.** Review the UX needs and planned boundaries. Durable contract adoption requires its own version proposal and explicit approval under the [contract gate](../APPROVALS.md#versioned-json-and-api-decisions).

## Reuse the current model

The app reads validated snapshot versions 1–6. Character profiles and directed relationship claims already support biography and lineage. Sources and citations have independent IDs, precise locator fields and rights text. Character, event and location records can already refer to media. The media shape includes a source, attribution, restrictions and optional public-link permission. The present strict objects reject arbitrary new fields. Keep citation locators, source calendars, dates, stable IDs, region and location geometry, and ordered route structures intact.

| UX need | Proposed addition and reuse | First phase to consider |
| --- | --- | --- |
| Media for profiles, events, landmarks and galleries | An optional presentation projection with ordered media uses and explicit role such as primary, gallery, icon or cover. Reuse existing media references and biographical content where they represent the same ownership. Use dispositions when an old record also has an existing primary image. | UX-02 contract design and test fixtures. UX-04/05/08 scoped adoption after separate approval. |
| Provenance, rights, responsive assets | Propose media representation class, optional localized credits and alt text, explicit uses and rights evidence, image dimensions and validated derivative variants. Link to source and citation without implying that an illustration establishes a claim. | UX-02 proposal, UX-05/08 first adopter with Studio. |
| Curated Home and search | Optional editorial placements reference stable target IDs and eligible media uses. Support authored ordering, locale labeling, expiration or period scope, snapshot preview and an unavailable case. Keep bookmark, recent and personal search state outside content persistence. | UX-03 |
| Genealogy and comparison | Derive graph, shared paths, roster order, and orientation from the existing claim projection and UI preferences. Consider optional presentation-only branch labels only where authored editorial context is needed. Keep parent role and evidence in directed claims. | UX-06/07 |
| Route story, appearance, and stop media | Propose optional ordered editorial cover and stop uses tied to existing route, segment, stop/waypoint IDs. Style metadata can select an approved appearance token and optional presentation pacing. Geometry, source precision and leg confidence retain their current authority. | UX-09 |
| Guided media upload and replacement impact | Candidate metadata in a private draft can register an uploaded derivative, original source or link. Add editor validation, exact review, permitted-use preview and affected record inventory. Keep asset storage and upload authorization behind a separately approved service. | UX-10/11, feature adoption in the phase owning each visible field. |

## Illustrative contract sketch

```json
{
  "target": { "collection": "events", "id": "demo-council" },
  "use": {
    "id": "demo-council-cover",
    "mediaId": "demo-arch-art",
    "role": "cover",
    "order": 0,
    "alt": { "ar": "رسم تخيّلي لقوس حجري في وادٍ" }
  },
  "media": {
    "representation": "symbolic-illustration",
    "permission": ["private-preview"],
    "rightsCitationId": "demo-rights-locator",
    "credit": { "ar": "رسم معماري توضيحي" },
    "variants": [{ "assetKey": "demo-arch-640", "width": 640, "height": 426 }]
  }
}
```

The identifiers and fields above illustrate a proposal. Define ownership and any new snapshot version with the first adopting phase. Reject conflicting or missing rights before embedding. Public-link permission permits a labeled link. Displaying, cropping, caching or redistributing a derivative each needs its applicable permission. A restricted or withdrawn asset falls back to the name medallion or category icon. Decorative images receive empty alt text. Evidence about the image and evidence about a historical claim stay independently inspectable.

## Compatibility and validation

1. Define a versioned proposal against the strict schema and typed adapter. Document compatible operations, shapes, aliases and stable identifiers. Read older versions with their original semantics. Keep absent fields absent at rest and provide an explicit no-media projection.
2. Make conversion opt-in and reversible with approved backups. Test old fixtures across versions 1–6, malformed or foreign IDs, cyclic or conflicting relationships, sources with missing locators, unsafe links, unsupported image types, duplicates and ordering. Verify that newer data survives supported reads and writes. Refuse writes when older clients would discard unsupported fields.
3. Validate file type and actual content, size, dimensions, editor permissions, URL and asset allowlists, and source/restriction consistency before any persistence. Test an uploaded image with pending permission, a missing derivative, and withdrawal. Private records and rights checks apply to all preview scopes.
4. Record dry-run, repeated conversion, interrupt and restore tests in a scoped workspace before adoption. Compare original IDs, date/calendar/precision, exact locators, unknown geometry and undrawn legs after round-trip. Require operation and version receipts.

**AC02 design expectation.** A cold read reserves space and shows pending, then distinguish zero results. A failed same-scope refresh leaves clearly labeled prior results and one retry, preserving focus. A changed scope clears mismatched data. Both future adapters should project the same UI states.

**AC06 design expectation.** Invalid IDs, dangling claims, unsafe media, invalid geometry and server validation map to stable field paths and a linked error summary. Retain all valid unsaved input and suppress false success. Prototype tests cover a blank required name, a missing locator and denied media. The JSON-backed and in-memory adapter comparison belongs to a later authorized implementation. [Adapter cases](../FRONTEND_ARCHITECTURE.md#observable-adapter-contract-tests)
