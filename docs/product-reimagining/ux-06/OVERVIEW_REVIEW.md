# UX-06 · Full tree and relationship results

30 December 2026 · The owner approved the revised visualization and specified the entire tree must fit on screen by default. This supersedes the list-first default of Green Genealogy 0.1 for this task. The broader Green Genealogy editor proposal has a separate decision.

The supplied screenshots show Islamic History Explorer’s **نقاط البداية**, **المسارات المشتركة** and React Flow graph. The sibling is the read-only reference. The verified behavior is delivered through Historical Map Studio’s own public `#family=` route and shared Studio preview. Its existing renderer uses branch rows inside the Atlas inspector. [Local behavior evidence](../../evidence/product-reimagining/UX-06/behavior/INDEX.md)

## What the reference products contribute

| Approach | Useful pattern for Studio | Tradeoff |
| --- | --- | --- |
| Portrait or landscape pedigree | A spatial ancestor-to-descendant view helps a reader follow one branch. Use upright labels and retain an explicit control for fitting the overview. [FamilySearch pedigree views](https://articles.familysearch.org/hc/en-us/articles/57829311410843-What-are-the-different-pedigree-views-in-Family-Tree) | A single-person pedigree can hide alternate parents, spouses or separate families. The Studio overview should keep the full family forest in view. |
| Fan chart | An at-a-glance view makes missing branches visible. Use that idea for clearly labeled ends in an ancestry list. [FamilySearch fan chart](https://articles.familysearch.org/hc/en-us/articles/57829623343387-How-do-I-use-the-Fan-Chart-view-in-Family-Tree) | A fan centers on one subject and spends space on radial labels. It is a poor main view for reading two long Arabic paths or showing disconnected families together. |
| Connection graph and ancestry controls | Make the relationship paths inspectable and let the visitor choose how much separate ancestry to display. [Gramps Web Family Tree](https://www.grampsweb.org/user-guide/tree/) | A path-only view removes the surrounding branches. An evidence-led result rail can keep the overview available throughout the comparison. |
| Two distances to a common ancestor | Show both distances and the derived cousin degree and generation difference. Pair each displayed path with its underlying claims. [WikiTree relationship conventions](https://www.wikitree.com/articles/relationships.html) | Counting from one shared ancestor cannot establish full versus half kinship. The result should identify the supported shared parent or ancestor and preserve ties. |

## Proposed visual direction

[Green Genealogy · Overview concept](overview-design.html) has one vertically oriented forest on desktop with a results rail. It keeps disconnected families clearly separate, uses names as selection controls and gives the two generation counts an explicit place next to the relationship outcome. The phone repeats the full-tree default and promotes the result above the canvas when a person is selected. Search and an equivalent keyboard list remain available in the production design. The pictured canvas uses a small fictional graph. The two-path and separate-ancestry states can be inspected independently with the preview controls.

Chromium checked the design study at 1440, 768, 430, 390, 375 and 320 px, including the two depth readouts, separate lists and density control. These checks are for the fictional design study. The two-width screenshots cover the production behavior.

The implemented overview fits the available width and height when it opens, using the existing snapshot readers. Its full view includes every available person and the documented connectors. Select a name to highlight it, select a second for the closest recorded common ancestor, or remove one with the selected-person buttons. Comparison walks the full available graph, even when the list is filtered. The closest result ranks the greater of the two branch distances, then total distance, and names every tied ancestor. If the two people share no supported ancestor, use the independent lists with 4, 6, 8, 10 or 12 generations. The default is 8 and this affects only how many generations appear in those lists. [Fit verification](../../evidence/product-reimagining/UX-06/visual-fit/INDEX.md)

The approved design calls for a larger dedicated canvas with default fitting, responsive search and an equivalent keyboard list. Studio uses the same comparator in its scoped family preview. The editing, evidence-owner and release procedures continue through the existing workbench and the separate UX-06 phase gates.
