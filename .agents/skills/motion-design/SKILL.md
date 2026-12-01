---
name: motion-design
description: Design or review motion in Historical Map Studio. Use for panel transitions, MapLibre camera movement, journey follow, stage controls, playback interruption, and reduced-motion parity.
---

# Historical Map Studio motion design

Read the [redesign instructions](../../../AGENTS.md), [current progress](../../../docs/ui-redesign/PROGRESS.md), and [state and motion patterns](../../../docs/ui-redesign/DESIGN_SYSTEM.md#state-and-motion). Confirm the approved phase and the transition's user purpose. Trace `studio-map.ts`, `journey-controls.tsx`, `journey-playback.ts`, and `journey-story.tsx` for geographic or journey changes.

- Treat panel motion, MapLibre camera changes, and journey progression as distinct. Use short compositor-friendly transitions where they help explain a state change. Keep the control and final state available without animation. Keep navigation and focus in DOM order during interruptions and resize.
- Let the user drive camera changes. Preserve manual pan suspending follow, explicit resume, pause and seek, the playhead, and independently rendered travelers. Respect `prefers-reduced-motion` in CSS and JavaScript and avoid forcing map animation through an essential flag. Check a preference toggle while the page is open.
- Preserve static traces, previous/next text steps, source links, illustrative warnings, and known-stop gaps under reduced motion. Keep playback timing and renderer positions separate from claims about historical speed, locations, or dates.
- Verify keyboard and touch at desktop and compact widths with both motion preferences. Check rapid open/close, manual pan, pause/seek, and replay. Compare frame time and startup with the approved baseline if the change touches the camera or playback path. [Journey and motion phase](../../../docs/ui-redesign/phases/phase-07.md)
