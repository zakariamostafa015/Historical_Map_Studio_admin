# UX-04 · Visual checkpoint evidence

**29 December 2026 · Green Atlas 0.1.** The baseline is the running main Studio application with the existing packaged dataset. The proposal is an interactive browser design review with the same Natural Earth terrain tiles and a small review sample. It simulates editing and preview scopes. [Evidence from the implemented main application](integrated/INDEX.md)

## Main app and proposed Atlas

| Viewport | Running main app · Badr detail | Green Atlas 0.1 · Badr detail |
| --- | --- | --- |
| 320 × 640 | [Before](before-atlas-320x640.png) | [Proposal](proposed-atlas-320x640.png) |
| 375 × 812 | [Before](before-atlas-375x812.png) | [Proposal](proposed-atlas-375x812.png) |
| 390 × 844 | [Before](before-atlas-390x844.png) | [Proposal](proposed-atlas-390x844.png) |
| 430 × 932 | [Before](before-atlas-430x932.png) | [Proposal](proposed-atlas-430x932.png) |
| 768 × 1024 | [Before](before-atlas-768x1024.png) | [Proposal](proposed-atlas-768x1024.png) |
| 1440 × 900 | [Before](before-atlas-1440x900.png) | [Proposal](proposed-atlas-1440x900.png) |

## Interaction states

| Review task | 1440 × 900 | 390 × 844 |
| --- | --- | --- |
| Expand the Atlas with the same selection | [Compact preview](proposed-preview-1440x900.png) | [Compact preview](proposed-preview-390x844.png) |
| Collapse the selected place | [Badr peek](proposed-peek-1440x900.png) | [Badr peek](proposed-peek-390x844.png) |
| Resolve clustered sites | [Medina overlap](proposed-overlap-1440x900.png) | [Medina overlap](proposed-overlap-390x844.png) |
| Choose a historical period | [Period choices](proposed-period-1440x900.png) | [Period choices](proposed-period-390x844.png) |
| Inspect source provenance | [Badr evidence](proposed-evidence-1440x900.png) | [Badr evidence](proposed-evidence-390x844.png) |
| Turn map layers on and off | [Layers](proposed-layers-1440x900.png) | [Layers](proposed-layers-390x844.png) |
| Find a place with no point when terrain is unavailable | [Hira search](proposed-fallback-1440x900.png) | [Hira search](proposed-fallback-390x844.png) |
| Find Badr in the main app’s editor | [Before](before-admin-1440x900.png) | [Before](before-admin-390x844.png) |
| Edit identity and inspect media rights | [Studio form](proposed-admin-form-1440x900.png) | [Studio form](proposed-admin-form-390x844.png) |
| Correct a point and apply or cancel | [Studio capture](proposed-admin-capture-1440x900.png) | [Studio capture](proposed-admin-capture-390x844.png) |
| Switch the preview snapshot | [Studio preview](proposed-admin-preview-1440x900.png) | [Studio preview](proposed-admin-preview-390x844.png) |

## Verification

- Real app routes `/#place=location-badr` and `/admin` ran on loopback without the editor origin flag. At all six Atlas widths, one real MapLibre canvas reached ready, Arabic direction was RTL, and attribution was visible and unobstructed. The current phone Admin record view shows the form before opening the existing map route. [Baseline and proposal browser receipt](baseline-and-proposal.json)
- Playwright 1.63.0 and Chromium 151.0.7922.34 checked the proposal at all six widths. The main actions at 1440 and 390 used keyboard and touch emulation, respectively, with reduced motion requested. The replay covered exact evidence navigation, era filtering, overlap, unlocated search with a failed background, cancel retaining form text, apply retaining the new candidate in the form, and scope switching. Physical devices and assistive technology remain unverified.
- Pinned Node 26.13.1 ran all 117 repository tests and 14 UX-03 contract checks successfully. Data validation accepted the v1 seed and v1–v7 contracts. The source JSON inputs were copied and hashed before any later data work. [Baseline fingerprint](seed-fingerprint.json)
- Rendered the owner’s reference PDF pp. 7, 11, 19, 22, 30 and 32 with PDFium 5.16.1 and reviewed its visual hierarchy. The source PDF has the hash recorded in the reference index. Review captures use real map terrain and the contemporary Badr photograph with provenance and rights. [Reference index](../../../product-reimagining/DESIGN_REFERENCE_INDEX.md) · [Media credit](../../../product-reimagining/ux-04/RESEARCH_BASELINE.md#visual-media-reviewed-at-the-gate)
- The review artifact uses projected terrain tiles and local UI state. Testing provider switching, canonical validation of new records, save and release integration, camera synchronization and production behavior belongs to the post-approval integrated run. The main app baseline and review remain read-only.

### Reproduce the visual checkpoint

Start the normal `npm run dev -- --hostname 127.0.0.1 --port 4195` on pinned Node, with the local editor flag absent. Use the installed Playwright harness under `.tools/phase-01-browser/` and set `STUDIO_CHROMIUM` to the installed Chromium executable. Then run:

```powershell
node docs/product-reimagining/ux-04/verify-proposal.mjs http://127.0.0.1:4195
npm.cmd test
node --test docs/product-reimagining/ux-03/contract-review.test.mjs
npm.cmd run validate:data
```
