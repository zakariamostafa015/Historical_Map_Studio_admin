# Green Comparison · Shared Tree 0.1

**Visual proposal for approval.** The requested tree makes **شجرة المقارنة** a visible section of the existing Arabic comparison. The proposal uses the approved Green surfaces and two-to-four-person roster. [Open the interactive local mockup](shared-tree-proposal.html) · [Desktop](../../evidence/product-reimagining/UX-07/shared-tree/historical-1440x900.png) · [Phone](../../evidence/product-reimagining/UX-07/shared-tree/historical-390x844.png)

## Visitor and Studio

| State | Design decision |
| --- | --- |
| Recorded relationships | Keep the chosen names in the roster and place the result above the tree. Use a solid parent-to-child connector and a dashed spouse connector. Keep separately supported families in different groups. A relative outside the roster, such as Asmāʾ’s father, has a quieter card and an explicit role. |
| Shared ancestor | Show the nearest supported ancestor once and the path from that ancestor to each applicable selected person. Include tied alternatives and each path’s original claims in the implemented view. The current catalog does not supply a shared ancestor above the pictured historical roster. The merged-tree frame uses clearly labelled test data. [Desktop merged example](../../evidence/product-reimagining/UX-07/shared-tree/shared-ancestor-1440x900.png) · [Phone](../../evidence/product-reimagining/UX-07/shared-tree/shared-ancestor-390x844.png) |
| No shared path | Keep the person cards visible with a plain explanation about coverage of the available records. The screen shows separate groups without a line between them. [Phone](../../evidence/product-reimagining/UX-07/shared-tree/separate-390x844.png) |
| Evidence | A click or tap on the labelled connection opens the source and exact locator directly. Escape returns keyboard focus to the connection. On phones, the groups stack within the same page width and a text-path option exposes the same evidence. [Phone evidence](../../evidence/product-reimagining/UX-07/shared-tree/evidence-390x844.png) |
| Studio | Use the same projection across Working, Saved Draft and Published, retaining the selected people and evidence target. The claim has a stable contributor ID. The proposal simulates scope labels, with corrections to be made through the existing relationship editor. [Scope example](../../evidence/product-reimagining/UX-07/shared-tree/studio-1440x900.png) |

The historical view uses `prophet-ruqayya`, `uthman-ruqayya` and `abu-bakr-asma` from the development catalog. The source links and locators match the existing records. The design follows the owner’s Arabic reference pp. 8 and 25–26 and the approved UX-06 direction on fit and clear evidence. Future implementation can use the existing admissible lineage and claim projections. The proposal introduces no schema, package or basemap decision.

Chrome 159 with Playwright checked six widths from 320 to 1440 px on Windows. The standalone file has no app endpoint. The browser harness blocked external requests and verified one-tap evidence, Escape return focus, equivalent text paths, disconnected branches and the labelled shared-ancestor example. Touch was emulated. [Review receipt](../../evidence/product-reimagining/UX-07/shared-tree/review.json)

**Checkpoint.** Wait for approval of this tree proposal before changing the visitor or Studio comparison. Applying a version upgrade to the owner’s local workspace and publishing its draft are separate decisions.
