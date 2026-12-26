# UX-00 · Visual evidence and replay

[Owner packet](../../../product-reimagining/UX-00-REVIEW.md) · [reference map](../../../product-reimagining/DESIGN_REFERENCE_INDEX.md) · [test procedure](REPLAY.md)

Local baseline only. **Before** and **after** mean first and final audit passes of the same application. No proposed screen, code change or phase acceptance. All images are viewport PNGs in Chrome 158.0.8127.109, Arabic RTL, 1×, reduced motion unless specified. Touch emulation through 768 px, mobile browser mode below 500 px, keyboard on desktop. Visitor uses production `/` with packaged revision 0. Admin uses disposable dev `/admin` with starter revision 0 or the isolated QA fixture as marked. The QA phrase is fictional and the sandbox reviewer is automated. No live or personal draft images.

## V01 and V03 · Same-state pairs

Visitor arrival and open character evidence correspond to PDF pp. 5–8, 12–16 and 32–33. Results and return show the task between those frames. Each entry links the full-size original.

| Width × height | Arrival | Search | Open evidence | Back |
| --- | --- | --- | --- | --- |
| 390 × 844 | [first](V03-visitor-arrival-390x844-before.png) · [final](V03-visitor-arrival-390x844-after.png) | [أبو بكر](V03-visitor-results-390x844-before.png) | [first](V03-visitor-evidence-390x844-before.png) · [final](V03-visitor-evidence-390x844-after.png) | [result focus](V03-visitor-return2-390x844-after.png) |
| 1440 × 900 | [first](V03-visitor-arrival-1440x900-before.png) · [final](V03-visitor-arrival-1440x900-after.png) | [أبو بكر](V03-visitor-results-1440x900-before.png) | [first](V03-visitor-evidence-1440x900-before.png) · [final](V03-visitor-evidence-1440x900-after.png) | [result focus](V03-visitor-return2-1440x900-after.png) |
| 320 × 640 | [first](V03-visitor-arrival-320x640-before.png) · [final](V03-visitor-arrival-320x640-after.png) | [أبو بكر](V03-visitor-results-320x640-before.png) | [first](V03-visitor-evidence-320x640-before.png) · [final](V03-visitor-evidence-320x640-after.png) | [result focus](V03-visitor-return2-320x640-after.png) |
| 375 × 812 | [first](V03-visitor-arrival-375x812-before.png) · [final](V03-visitor-arrival-375x812-after.png) | [أبو بكر](V03-visitor-results-375x812-before.png) | [first](V03-visitor-evidence-375x812-before.png) · [final](V03-visitor-evidence-375x812-after.png) | [result focus](V03-visitor-return2-375x812-after.png) |
| 430 × 932 | [first](V03-visitor-arrival-430x932-before.png) · [final](V03-visitor-arrival-430x932-after.png) | [أبو بكر](V03-visitor-results-430x932-before.png) | [first](V03-visitor-evidence-430x932-before.png) · [final](V03-visitor-evidence-430x932-after.png) | [result focus](V03-visitor-return2-430x932-after.png) |
| 768 × 1024 | [first](V03-visitor-arrival-768x1024-before.png) · [final](V03-visitor-arrival-768x1024-after.png) | [أبو بكر](V03-visitor-results-768x1024-before.png) | [first](V03-visitor-evidence-768x1024-before.png) · [final](V03-visitor-evidence-768x1024-after.png) | [result focus](V03-visitor-return2-768x1024-after.png) |

Admin arrival and Records use the unmodified local server, PDF pp. 10–11, 14–16 and 32–36. The last two columns compare **the same query** after sandbox QA review at workspace 6, saved draft 4 against published 0. An empty published preview is the expected privacy result.

| Width × height | Arrival | Records | QA saved | Published |
| --- | --- | --- | --- | --- |
| 390 × 844 | [first](V03-admin-arrival-390x844-before.png) · [final](V03-admin-arrival-390x844-after.png) | [first](V03-admin-records-390x844-before.png) · [final](V03-admin-records-390x844-after.png) | [one match](V03-admin-saved-390x844-after.png) | [no match](V03-admin-comparison-390x844-after.png) |
| 1440 × 900 | [first](V03-admin-arrival-1440x900-before.png) · [final](V03-admin-arrival-1440x900-after.png) | [first](V03-admin-records-1440x900-before.png) · [final](V03-admin-records-1440x900-after.png) | [one match](V03-admin-saved-1440x900-after.png) | [no match](V03-admin-comparison-1440x900-after.png) |
| 320 × 640 | [first](V03-admin-arrival-320x640-before.png) · [final](V03-admin-arrival-320x640-after.png) | [first](V03-admin-records-320x640-before.png) · [final](V03-admin-records-320x640-after.png) | [one match](V03-admin-saved-320x640-after.png) | [no match](V03-admin-comparison-320x640-after.png) |
| 375 × 812 | [first](V03-admin-arrival-375x812-before.png) · [final](V03-admin-arrival-375x812-after.png) | [first](V03-admin-records-375x812-before.png) · [final](V03-admin-records-375x812-after.png) | [one match](V03-admin-saved-375x812-after.png) | [no match](V03-admin-comparison-375x812-after.png) |
| 430 × 932 | [first](V03-admin-arrival-430x932-before.png) · [final](V03-admin-arrival-430x932-after.png) | [first](V03-admin-records-430x932-before.png) · [final](V03-admin-records-430x932-after.png) | [one match](V03-admin-saved-430x932-after.png) | [no match](V03-admin-comparison-430x932-after.png) |
| 768 × 1024 | [first](V03-admin-arrival-768x1024-before.png) · [final](V03-admin-arrival-768x1024-after.png) | [first](V03-admin-records-768x1024-before.png) · [final](V03-admin-records-768x1024-after.png) | [one match](V03-admin-saved-768x1024-after.png) | [no match](V03-admin-comparison-768x1024-after.png) |

## V02 · Public tasks

| Task | Observed transition |
| --- | --- |
| Hejaz · 390 · online | [result](V03-visitor-aliasResults-390x844-after.png) → [PCGN p. 9](V03-visitor-aliasSource-390x844-after.png) → [result focus](V03-visitor-aliasReturn-390x844-after.png) |
| Hejaz · 1440 · online | [result](V03-visitor-aliasResults-1440x900-after.png) → [PCGN p. 9](V03-visitor-aliasSource-1440x900-after.png) → [result focus](V03-visitor-aliasReturn-1440x900-after.png) |
| Hejaz · 390 · offline | [result](V03-visitor-warmResults-390x844-after.png) → [error](V03-visitor-warmOutcome0-390x844-after.png) · [repeat](V03-visitor-warmOutcome1-390x844-after.png) → [online reload after retry](V03-visitor-warmReload2-390x844-after.png) |
| Offline control · 390 | [QA query absent](V03-visitor-empty-390x844-after.png) → [character source available](V03-visitor-offline-390x844-after.png) |
| Deep links · 390 | [place](V03-visitor-place-390x844-after.png) · [region](V03-visitor-region-390x844-after.png) · [event](V03-visitor-event-390x844-after.png) · [journey](V03-visitor-journey-390x844-after.png) · [comparison](V03-visitor-compare-390x844-after.png) · [empty genealogy](V03-visitor-family-390x844-after.png) · [absent period](V03-visitor-period-390x844-after.png) · [unknown character](V03-visitor-character-390x844-after.png). See PDF pp. 7–9 |
| Stress probes | [tablet after rotation, normal motion](V03-visitor-rotate-1024x768-after.png) · [visitor 200% root text](V03-visitor-large-320x640-after.png) · [visitor shortened height](V03-visitor-short-390x489-after.png) · [admin 200% root text](V03-admin-large-320x640-after.png) · [admin shortened height](V03-admin-short-390x489-after.png) |

## V04 · Private QA only, 390 × 844

1. [Test input](V03-admin-edit-390x844-after.png) → [one publication blocker](V03-admin-blocked-390x844-after.png) → reject with reason.
2. [Attach existing evidence](V03-admin-picker-390x844-after.png) → [working result and locator](V03-admin-working-390x844-after.png) → [saved 1](V03-admin-old-390x844-after.png) · [published 0](V03-admin-public-390x844-after.png).
3. [Eligible after resubmission](V03-admin-eligible-390x844-after.png) → compare the six pairs above → [evidence removed and approval invalidated](V03-admin-revised-390x844-after.png). No publish clicked.

## Measurement records

- [Initial arrival, controls, camera and return](visitor.json) · [final](visitorFinal.json) · [Admin Records](records.json) · [final](recordsFinal.json) · [input and frame comparison](matches.json)
- [Cold performance, all 18 runs](performance.json) · [navigation, offline, breakpoints and short viewport](probes.json) · [direct links](fragments.json) · [alias return](alias.json) · [two offline failures](warm.json)
- [Production chunk and access checks](boundary.json) · [dependency trace](graph.json) · [contracts and negative probes](contracts.json) · [test output](checks.txt) · [build](build.txt)
- [Initial seed](isolation.json) · [unchanged server](isolationFinal.json) · [preview counts](preview.json) · [missing evidence](unsupported.json) · [rejection](rejected.json) · [correction](corrected.json) · [stale edits](conflicts.json) · [eligibility](eligible.json) · [invalidation](revised.json)
