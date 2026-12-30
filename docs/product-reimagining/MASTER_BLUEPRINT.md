# Master blueprint · Islamic History Explorer and Studio

**Accepted by the owner · 26 December 2026.** Rebuild the public and editor experience around a short Arabic answer, a useful map and inspectable evidence. A visitor can start with a person, place or story. An editor can see which claim, source and revision will change before taking action.

The owner accepted this blueprint and authorized UX-00 only. Check [Progress](PROGRESS.md) before any work. Studio remains canonical. The sibling Explorer stays read-only.

## The product in two tasks

**Visitor.** Open Home on a phone, search an alias, read a short profile and expand immediate family. Choose two people, open a shared event, inspect its time and location, then follow a journey to a cited stop. Back returns through the same people and year. An unlocated event still has a readable summary and source. A later visit begins on Home with an optional «تابع الاستكشاف».

**Editor.** Find the person, correct an alias and attach an attributed image or a respectful fallback. Review the connected claim, choose a stop on the map, cancel a second edit without losing the first, and compare the draft with the current publication. A reviewer rejects a missing locator. The editor corrects it and requests review of the new revision. Only an authorized release can change what visitors see.

## Conditions for every phase

| Owner requirement | Required proof |
| --- | --- |
| Visual acceptance | Desktop and mobile before/after pairs, comparison to named board details, functional demonstrations, defects fixed and recaptured. [Review method](TEST_STRATEGY.md) |
| Admin accompanies discovery | Every feature has an owning editor, data edits, validation, evidence, working/saved/published preview, exact review and publication integration in the same phase. UX-10 and UX-11 refine combined tasks. [Ownership](ADMIN_EDITOR_UX.md) |
| Replaceable persistence from the start | UI receives typed state and actions. Application services call domain rules and ports. Run the same scenarios through two adapters without changing screens. [Boundaries](FRONTEND_ARCHITECTURE.md) |
| Media as content | Assign, attribute, preview, replace, restrict and remove illustrations, icons and other media with safe fallback in every affected view. [Media lifecycle](MEDIA_AND_ICONOGRAPHY.md) |
| Mobile usability | Observe reading, taps, thumb reach, disclosure, return paths and recovery with real Arabic. Record failures even if dimensions fit. [Phone tasks](MOBILE_FIRST_UX.md) |
| Historical data in the running app | Carry forward the Studio historical development catalog. Deliver the phase’s required sourced additions or links in the designated local review dataset, and show them in the real visitor and Studio entry points. Record stable IDs, evidence, how to open them and any held records. [Data delivery](DEMO_DATA_CATALOG.md#data-delivery-in-every-phase) |
| Owner control | Give each phase its own tests, evidence, acceptance and manual PR stop. The owner alone runs all Git and GitHub operations, including checks. [Template](PR_HANDOFF_TEMPLATE.md) |

## Decisions that must precede work

Apply the [owner approval rules](APPROVALS.md) in every phase. For each new or materially changed screen, submit realistic desktop and phone proposals with key states and obtain explicit visual approval **before substantial implementation**. Compare the resulting app with those approved versions and the original references at handoff.

Preserve typed boundaries. A feature may justify a versioned JSON schema or API change. Document the need, compatibility, migration and recovery tests and obtain separate owner approval first. Run the applicable [adapter cases](FRONTEND_ARCHITECTURE.md) and record which phase skills and frontend tools were actually used.

Use the [period and category matrix](DEMO_DATA_CATALOG.md) for measurable research. A named disposable rehearsal may cover publish, readback and both restores under one bounded grant. Keep live storage inaccessible. Live publication always needs its own explicit approval.

## Proposed delivery sequence

1. **UX-00–02.** Reproduce the current tasks and failure states, prove private data isolation, agree the new visual system on narrow screens, and establish shared accessible components and adapter checks. Measure search and terrain separately.
2. **UX-03–04.** Deliver the adaptive entry and atlas. Reuse one map where feasible. Preserve existing direct links, offline navigation, attribution and discovery for records without geometry.
3. **UX-05–09.** Link biographies, genealogy, comparison, events and playback. Reuse the existing engines and editors. Complete media management and editorial evidence with each feature.
4. **UX-10–12.** Smooth the whole Studio workflow and audit the connected catalog for gaps. Research and testing start in the earlier phases.
5. **UX-13–14.** Repeat end-to-end checks, resolve visual and performance issues and demonstrate adapter replacement and recovery. Deliver an owner review packet.

The [phase index](PROGRESS.md) assigns order, size, prerequisites and checkpoints. The [reference index](DESIGN_REFERENCE_INDEX.md) maps the proposed work to the supplied materials. [Decisions](DECISIONS.md) separate owner choices, proposals and outstanding evidence.

## What to reuse and where to change the experience

These are source and prior-document observations. UX-00 must verify which records a visitor can actually reach under each dataset. No new application walkthrough is claimed.

| Existing Studio path | Reuse | Proposed change and risk |
| --- | --- | --- |
| [Public workspace](../../src/public/public-map-workspace.tsx), [links](../../src/public/atlas-links.ts), [history](../../src/public/use-atlas-history.ts) | Target validation, alias search, in-tab return state | Add lightweight Home and device opt-in. Closing details must preserve atlas context. |
| [Map workspace](../../src/map/map-workspace.tsx), [player](../../src/map/journey-playback.ts) | Camera, layer controls, drawn vertices, gaps, traveler state | Expand a compact preview and reduce tool clutter. Test resize, attribution and paused motion. |
| [Shared projections](../../src/shared/) | Profiles, family graph, comparison, timeline, evidence and discovery | Offer direct destinations and readable mobile layouts. Compare results with each owning editor. |
| [Admin](../../src/admin/admin-shell.tsx), [draft handling](../../src/admin/use-admin-draft.ts) | Record search, working forms, exact decisions, conflicts and restores | Introduce task navigation and guided forms. Avoid a second Admin or a second source of approval state. |
| [Domain](../../src/domain/studio-data.ts), [services](../../src/services/studio/) | Strict schemas, published reader, editor port, local revisions | Separate proposed presentation metadata from historical records. Keep storage out of components. |

## Safety and scope

Keep pins, source basemaps, typed service boundaries, stable IDs, geometry, calendars, claims and source locators. No database work, authentication, deployment, sibling integration, live edits or historical transfers. Treat imported files, citations and geometry as untrusted. Any dependency, pin or basemap change needs a written proposal and approval. Preserve deployed read-only access.

Grow the [six-period demonstration](DEMO_DATA_CATALOG.md) only under implementation authorization. Start with a clean baseline and private drafts. A successful eligibility check cannot replace a required sandbox release test. Record missing permission as blocked. Never transfer demonstration data to a live publication.

**Next decision:** review the UX-00 manual handoff. No subsequent phase or release starts automatically.
