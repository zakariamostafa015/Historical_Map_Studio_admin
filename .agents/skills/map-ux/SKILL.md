---
name: map-ux
description: Improve the Historical Map Studio public atlas or shared map controls. Use for the map-first layout, basemaps, layers, accessible record discovery, historical periods and timeline, map details and citations, attribution, or offline and failure states.
---

# Historical Map Studio map UX

## Product redesign · UX-00 through UX-14

Check [owner authorization and the phase brief](../../../docs/product-reimagining/PROGRESS.md) first. Use the [Home and atlas distinction](../../../docs/product-reimagining/PUBLIC_EXPLORER_UX.md). Map-on-arrival applies inside the atlas. Bare Home has search, a compact interactive preview and a one-action full map. Check direct entry, single canvas, orientation change, blank taps without coordinate copying, credit visibility and correct offline status. Trace marker changes to the location editor in the same phase.

## Earlier UI program and shared safeguards

Read the [redesign instructions](../../../AGENTS.md), [current progress](../../../docs/ui-redesign/PROGRESS.md), [research](../../../docs/ui-redesign/RESEARCH.md), and the approved phase. Trace public state in `public-map-workspace.tsx` and shared controls in `map-workspace.tsx` before changing either route.

- Make terrain, active period or undated context, and a discovery entry point visible on arrival. Group existing secondary tools so activity near the canvas does not hide it. Keep attribution, keyboard and touch controls, and the clear view or filter reset reachable.
- Preserve deliberate camera changes and camera continuity across basemaps, panel changes, and layer toggles. Test shared Admin controls and drawing handles when changing shared map code. Keep layer visibility separate from timeline inclusion and record availability.
- Maintain Arabic and English search, aliases, chooser pagination, ambiguous or overlapping matches, and text access to unlocated records. Preserve related-record links, source locators, uncertainty cues, source calendars and dates, and approximate converted views. Keep WGS 84 order and attested stops or undrawn gaps intact.
- Verify failure and retry states, including saved and uncached terrain. Preserve the production public worker contract, the read-only published snapshot, and the existing reference tile policy and attribution. Use the [Phase 13 browser and performance checks](../../../docs/phase-13-verification.md) and record visual and interaction evidence in Progress.
