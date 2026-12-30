# UX-09 · T01 research and baseline

Assessed 30 December 2026 on the single canonical dataset in `data/`
(schema v7). No records were added or changed in this phase: the existing
journeys exercise the whole surface, and unsourceable additions are
recorded as gaps instead of invented geometry, dates or artwork.

## Journey inventory by period

| Period | Canonical journeys | Evidence state |
| --- | --- | --- |
| Meccan (610–622) | Uthman and Ruqayya to Abyssinia (`journey-uthman-ibn-affan-abyssinia`, `journey-ruqayya-bint-muhammad-abyssinia`), range-dated 610–622, approximate | Independent travelers; destination named (أرض الحبشة, no geometry), port and line undocumented; one citation (`sira-abyssinia`, Ibn Hisham vol. 1 pp. 321–322) |
| Medinan (622–632) | Prophet and Abu Bakr Hijrah (`journey-prophet-hijrah`, `journey-abu-bakr-hijrah`), 1 AH, documented, stops-only | Shared legs Mecca→Thawr and Thawr→Quba (`shared-hijrah-*`, undrawn), then Quba→Medina undrawn; stop-event links at Quba and Medina arrivals; every leg cited, no geometry anywhere |
| Abu Bakr / Umar / Uthman / Ali caliphates | none | Research gap. Events exist (Yarmuk, Qadisiyya, Kufa, Alexandria, Basra…) but no sourced journey record with named stops was researched in this phase, so none was fabricated |

Brief cases: independent travelers (Abyssinia pair), alternatives (none in
canonical data — the fictional valley fixture carries a disputed
`variantOfRouteId` route), uncertain endpoints (Abyssinia), undrawn
interval (every canonical leg), shared segment with two users (Hijrah),
reversed usage (fixture only; no canonical reversed segment), one-person
chronological order (fixture queue test). Unsupported stress cases —
drawn trace, zero-length leg, reversed shared leg — use the fictional
valley fixture in `tests/fixtures/route-scenarios.ts`, never canonical data.

## Baseline behavior (before captures)

[Baseline receipt](../../evidence/product-reimagining/UX-09/baseline.json)
with `before-gap`, `before-stop`, `before-static` and `before-editor`
captures at 1440×900 / 390×844, same data:

- The Hijrah story opened mid-gap with current stop "—" and next stop
  Quba: the named Thawr stop never appeared as a step, because only
  stop-event-linked arrivals became stages.
- The Abyssinia journeys never stepped at all: stops-only routes without a
  stop-event link were excluded from playback tracks, so their uncertain
  endpoint was unreachable as a text step.
- The undrawn gap had no in-story explanation and no next-stop offer; the
  notice only said «فجوة غير مرسومة».
- Reduced motion still auto-advanced (`data-journey-status="playing"`):
  static traces with a silently moving cursor.
- Playback never paused at a documented stop for its story/evidence.
- The story showed no route confidence, interpretation or endpoints, and
  the transport showed no step count. Follow was offered even though no
  canonical leg is drawn.
- Studio listed shared-leg users by title only — no direction, traveler,
  both-direction preview or change-impact warning — and said nothing about
  what the visitor sees or the missing traveler-icon/stop-art fields.

## Gaps recorded, not filled

- No journey examples for the four caliphate periods; no canonical
  alternative/variant route; no reversed canonical segment.
- No drawn canonical leg: leading-edge marker/trace agreement, follow and
  pan-interruption are verified on the fictional fixture (unit tests) and
  by code path, not on canonical data. Drawing a Hijrah line would invent
  geometry, so it stays undrawn.
- Schema v7 has no traveler-icon or stop-art field on routes; the traveler
  is distinguished by name and character color, stops by text. Adding
  media fields needs a versioned contract proposal (separate decision).
- Physical phones, assistive technology and real touch hardware remain
  unverified; emulation only.
