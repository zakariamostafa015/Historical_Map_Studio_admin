# UX-09 · Journeys and playback

Implemented 30 December 2026 under the owner's direction to work through
UX-08–UX-14 without asking except important yes/no decisions, in the
approved Green/manuscript direction (per-phase visual gate superseded;
design decision recorded in [APPROVALS](../APPROVALS.md#ux-09-scope-and-review-record)).
One canonical dataset in `data/`; no records were added or changed — the
four stops-only journeys (Hijrah pair, Abyssinia pair) exercise the whole
surface, and no geometry was invented to draw them.
[Research baseline](RESEARCH_BASELINE.md)

## Review in the running app

1. Open the Atlas, tap **الخط الزمني والأقاليم**, enter year **١**, then
   **تشغيل الرحلات** and **القصة والمصادر**. Both Hijrah travelers step
   together: مكة stop, undrawn gap («هذا الجزء غير موثّق جغرافيًا», no
   line, next-stop button), غار ثور, gap, قباء — playback pauses by itself
   at each documented stop; **استئناف** continues.
2. In the story, switch **الشخصية في القصة** to عثمان بن عفان: the
   Abyssinia journey now steps too, ending at أرض الحبشة labelled
   approximate — never documented, never pinned.
3. With reduced motion on, playback starts paused as static text steps
   (**تقدّم خطوة نصية**, previous/next, step count); toggling the
   preference mid-leg keeps the current stage.
4. Options show **سرعة العرض التعليمية** (0.5×/1×/2×) and no follow
   control, because no canonical leg is drawn to follow.
5. In Studio (`/admin`, local editor), open **هجرة النبي ﷺ** →
   **الأدلة وطريقة العرض** for the visitor-readiness summary, then
   **المحطات والمراحل والهندسة** → **تحرير أصل المرحلة المشتركة**: both
   using journeys with traveler, leg number and direction, a
   both-direction preview, and an impact warning once the origin changes.

Caveat: the owner's local `.studio-data` workspace keeps its own revision
history and is not overwritten by repository changes; the deployed app
serves `data/` read-only.

## What changed

- Domain (`src/domain/journey.ts`): cited leg endpoints become named
  stops carrying their real confidence, alternating with undrawn gaps;
  stops-only journeys step as text even without a stop-event link (the
  Abyssinia pair was previously absent from playback); a zero-length
  drawn leg still presents its documented stop. No connector ever crosses
  a gap; marker and trace end remain one sampled position.
- Visitor: auto-pause at documented stops (seeking in does not
  retrigger); reduced motion is static text steps that never
  auto-advance, including mid-leg preference switches; gap article with
  the exact «هذا الجزء غير موثّق جغرافيًا» explanation and next-stop
  action; route interpretation, confidence, endpoints and undrawn-leg
  count in the story; leg confidence and research note always shown;
  step count in the transport; illustrative-speed label; follow offered
  only when a drawn leg exists. Background pause, pan-suspends-follow,
  seek/replay/speed and transport-with-story-open were already correct
  and are regression-checked.
- Studio: visitor-readiness summary (what the visitor sees, leg counts,
  stop-event links, traveler color/name distinction and the missing
  icon/stop-art schema fields as a text fallback); shared-leg impact
  panel with per-journey direction and both-direction preview plus a
  change-impact warning. Existing stop/leg/vertex/waypoint/confidence
  editing, shared attach in both directions and stop-event fields are
  preserved.
- No schema, API, dependency, backend, auth or data change. Traveler
  icon / stop art would need a versioned contract proposal; recorded as
  a gap instead.

## Verification

| Check | Result |
| --- | --- |
| V01 · behavior | 134 tests pass (131 prior + 3 new/extended in `tests/journey.test.ts`): canonical stops/gaps sequence for all four journeys, Abyssinia approximate endpoint with citation, no marker at any step, marker = trace end in both shared directions, zero-length leg stop, paused cursor retention, one-person chronological queue, stop-association evidence. Adapter cases: AC01/AC02/AC03 covered by existing reader/search tests; AC06 by stop-link validation tests and the V04 rejection; AC07 by stale-target refusal in V04; AC09 by unchanged v1–v7 validation; AC10 by unchanged typed boundaries (no UI JSON imports added). Loading/empty/error/offline paths unchanged; reduced-motion and background outcomes asserted in V02/tests. |
| V02 · demonstration | [implementation.json](../../evidence/product-reimagining/UX-09/implementation.json): six viewports, touch on phones, keyboard on desktop, reduced-motion text steps, gap + next stop, two travelers together, auto-pause at documented stop, pause for evidence, keyboard seek, speed/replay, frame timing median 16.7 ms (headless swiftshader), Abyssinia endpoint, Studio impact with zero save writes. Pan-interrupts-follow has no canonical drawn leg to exercise; the suspension path is unchanged code, verified by inspection. |
| V03 · visuals | Before/after 1440×900 and 390×844 plus 320×640, 375×812, 430×932, 768×1024 in the [evidence index](../../evidence/product-reimagining/UX-09/INDEX.md). PNGs local; JSON/MD receipts pushed. Physical phones and assistive technology unverified. |
| V04 · editorial boundary | [Sandbox release](SANDBOX_RELEASE.md): undocumented stop-link rejection, missing-evidence rejection, denied release (`unapproved_publication`), positive publish/readback of a shared-leg correction, independent publication and draft restores in a disposable store seeded from `data/`. Never live storage. |

Gates on Linux, Node 26.13.1: `npm test` (134 pass), `npm run
validate:data`, `npm run lint`, `npm run typecheck`, `npm run build`, and
the V02 browser script all pass.

Skills applied: `ui-design-system` and `map-ux` (one-thing phone story,
transport reachable with sheet open), `motion-design` (one sampler,
stop pause, follow suspension, reduced-motion parity), `admin-ux`
(impact panel, readiness summary), `historical-domain-modeling` and
`historical-research-and-citations` (confidence-carrying stops, gaps not
filled, period inventory), `historical-media-iconography` (text fallback
instead of invented traveler/stop art), `editorial-integrity` and
`integration-testing` (denied release, isolated rehearsal, adapter
cases), `ux-testing` (six widths, before/after, touch/keyboard). Tools:
Playwright with Chromium headless shell via the existing harness pattern;
no new dependency.

## Gaps

- No canonical journey for the four caliphate periods, no variant route
  and no reversed canonical segment; fictional fixture covers those
  mechanisms.
- No drawn canonical leg, so leading-edge/follow behavior is fixture- and
  code-verified only; drawing one would fabricate geometry.
- No traveler-icon or stop-art fields in schema v7; a versioned contract
  proposal is the route if the owner wants them.

Suggested PR title: **UX-09 · Journeys and playback**. Rollback is a
plain revert; no data migration. Live publication remains a separate
owner decision. UX-10 is next under the same authorization.
