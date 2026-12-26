---
name: public-explorer-ux
description: Design or review Studio’s Arabic discovery home, search results, cross-record navigation, direct links and optional device-local continuation. Use for visitor return paths and their Admin discovery previews.
---

# Public discovery and continuity

Read [approval and phase](../../../docs/product-reimagining/PROGRESS.md), [screen priorities](../../../docs/product-reimagining/PUBLIC_EXPLORER_UX.md) and [phone tasks](../../../docs/product-reimagining/MOBILE_FIRST_UX.md). Check the approved phase before any implementation.

1. Trace `atlas-links.ts`, `use-atlas-history.ts` and the [existing workspace](../../../src/public/public-map-workspace.tsx). Distinguish a direct record link, bare Home, Back in the same tab and returning on another visit. A valid link wins over a device preference.
2. Use the existing discovery projection for titles, aliases, all-period search and unlocated items. Keep active-year changes explicit. Return to the same query, year, focus and scroll. Keep a single clear full-map action usable before the preview is ready.
3. In memory preserve camera, layers and paused playback. Across visits remember only a validated, clearable public choice and time context with opt-in. Never silently redirect or autoplay. Test denied storage, obsolete IDs and revision changes.
4. Trace each displayed field and visual to its owning editor. Compare working, saved and published discovery with the same target. Keep public reads published-only and test private material in a labelled preview.

Use [discovery tests](../../../tests/discovery.test.ts) and the [visual gate](../../../docs/product-reimagining/TEST_STRATEGY.md). The discovery harness has a preparation mode that publishes. Inspect it before any run and exclude that operation without dedicated permission. Record desktop and mobile before/after, a direct-link walkthrough and an editor correction in Progress.
