# Responsive integration and design requirements

Use Studio's approved IBM Plex Sans Arabic, warm ivory surfaces, forest navigation, teal interactions and restrained gold accents. Keep historical identities and regional colors independent of UI state. Use text and shape for uncertainty, focus and review status. Preserve a single primary heading per view, semantic lists for associations and contextual evidence. [Approved design system](../ui-redesign/DESIGN_SYSTEM.md)

| Wireframe requirement | Desktop | Compact, keyboard and reduced motion |
| --- | --- | --- |
| Atlas and discovery | Keep the map visible. Use a named results pane and a selected record pane with direct routes to biography, event, family or journey. | At 320 and 390 px use one active pane. Named controls switch map/results/details without destroying selection. Filters announce result count. |
| Profile and family | Place the subject, aliases and key evidence above biography and family actions. Render branch controls beside the graph and provide an accessible relation list. | Stack subject, evidence and relationship list. Preserve expansion and focus when returning from a relative. Pan/zoom is optional. Use static transitions for reduced motion. |
| Compare and event | Keep person headers readable in RTL and shared rows aligned. Make each cell's source accessible. Open the event without losing roster or year. | Stack by comparison field with repeated subject names and a compact roster. Keep event roles readable at 200% text and avoid horizontal navigation as the only path. |
| Admin | Use existing Records, Map and Review panes, source pickers, validation summaries and revision comparison. Show both endpoints of a family change and its source. | Reuse the compact workspace switch. Park the draft during map or evidence selection. Preserve keyboard focus and a clear dirty-exit flow. |
| Journey and sources | Evidence cards sit alongside stage controls. Display gaps and illustrative movement explicitly. | Manual stepping and full text reach all stages. Restore focus to the source opener. Keep attribution visible when panels expand. |

Use the project's four-width evidence routine and test a 320 px screen at 200% text. Capture Arabic voice and actual touch assistive technologies when available. Document unavailable environments as open. Keep the map interactive budget and the tree's own layout costs separate when comparing cold loads. [Existing test guidance](../../.agents/skills/ux-testing/SKILL.md)
