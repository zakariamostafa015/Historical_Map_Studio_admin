# Brand identity and design system

**مستكشف التاريخ الإسلامي** helps visitors understand an account through people, time, place and evidence. **استوديو الخرائط التاريخية** helps editors document and review that same material. Use the [identity and voice sheets](DESIGN_REFERENCE_INDEX.md) for a shared visual language. Public pages favor reading and discovery. Studio favors precise labels and a clear next action.

## Identity and language

Proposed lockup for visual review in UX-01: an open book, location pin and simple arch beside the Arabic name. Try a single arch and route point at 16/24 px for the favicon and compact navigation. Use the complete mark only when the details remain readable, starting at 40 px with a quarter-mark clear margin. Test a green version on light surfaces and an ivory version on green. Studio pairs its name with a layers symbol. Never put the complex lockup over imagery. Final artwork and slogan need visual review.

Use direct modern Arabic. Start with a short answer. Explain what is unknown and how to inspect the source. Use «لا توجد صلة موثّقة في البيانات الحالية» when no link is supported. Use «لم يُحدّد الموقع» for absent geography. Say «حُفظت المسودة» for a saved draft. Reserve «تم النشر» for a confirmed publication. On failure explain what was retained and offer the next safe action.

## Proposed tokens

Use semantic roles in shared CSS, independent of route or map feature paint. These are target values for future review. Ratios below are calculated from solid sRGB pairs against warm white, before opacity, textures or overlays.

| Role | Value | Use and contrast |
| --- | --- | --- |
| Canvas / raised | `#FAF8F3` / `#FFFFFF` | Quiet reading surface and opaque controls |
| Brand / action | `#1F5B52` | 7.39:1 on canvas. White label on green 7.85:1 |
| Ink / secondary | `#24333A` / `#52645A` | 12.29:1 and 5.94:1 for body and supporting text |
| Sand / mist | `#EDE6D8` / `#D7E5E8` | Warm groups and cool selected fills. Include a text or symbol cue |
| Decorative gold / strong gold | `#C9A86A` / `#76551D` | 2.13:1 for ornament only, 6.41:1 for essential marks on canvas |
| Boundary / danger | `#738176` / `#8A3328` | 3.86:1 for control outlines and 7.65:1 for destructive text |
| Success / review / uncertain | Brand plus check / strong gold plus clock / ink plus dashed mark | Always print the state. Distinguish editorial status from confidence |
| Focus | 2 px strong gold with offset on light, ivory on dark | Over terrain use a two-tone outline. Verify sticky overlays and high contrast settings |

Start with local IBM Plex Sans Arabic 400/600. Use the available Latin fallback and consider Inter only after license, payload and approval checks. Use rem sizes equivalent to 28–34 px for titles, 20–24 for sections, 16–17 for reading, 14–16 for controls and 13–14 for metadata. Allow Arabic diacritics with 1.65 body line height and at least 1.4 for wrapped titles. Never letter-space joined Arabic.

Use a 4/8/12/16/24/32 px scale. Start with 16 px phone gutters, 24 px desktop gutters, 8 px control radii and 12 px panel radii. Prefer white space and restrained rules to nested cards. Reserve a soft shadow (0 6px 20px at 10% ink) for floating surfaces. One landscape illustration may frame Home. Keep editor forms free of background art. Use a consistent Lucide stroke, 20–24 px icons within generous touch areas. Mirror directional navigation only.

## Approval before implementation

Use the [screen decision record](APPROVALS.md) before substantial work on new or materially changed screens in **any** phase. Submit realistic paired desktop and mobile designs with populated, pending, failure and recovery states. Keep the approved version for later comparison. A shared component approval does not cover a materially different screen composition.

## Layout studies for the reference review

These reading-order sketches describe intent for UX-01. They are planning notes, not screenshots. Place the first item of each Arabic row at the right. Test real labels before fixing widths.

| Home · 390 px | Home · 1440 px |
| --- | --- |
| اسم المنتج · القائمة | Compact name and primary navigation above the scene |
| Short landscape crop fading into warm white | Landscape on the left with a quiet area for the Arabic headline on the right |
| اكتشف التاريخ الإسلامي | One headline and short line, no explanatory badges |
| ابحث عن شخصية أو مكان أو حدث أو رحلة | Broad search aligned to the reading edge |
| استكشف الخريطة | Clear map entry beside four distinct text and icon shortcuts |
| Optional «تابع الاستكشاف» and small map with selectable, labelled points | Interactive map alongside a featured story, with optional continuation near search |
| الشخصيات · الأنساب · الرحلات · الأحداث | A compact era selector appears only if it changes the displayed content |
| One story, title and short context | No repeated promotional cards or automatic carousel |

| Atlas · compact | Atlas · wide |
| --- | --- |
| Header, search and active year | One toolbar with search, period, layers, journey and reset |
| Terrain, accessible markers and attribution | Dominant terrain with a single right-hand disclosure and controls on the opposite edge |
| Collapsed summary, labelled expand action | Selected place or story summary next to the canvas |
| Stop, pause and step controls above the safe area | Transport next to current stop evidence. No second playback bar |

| Studio · compact | Studio · wide |
| --- | --- |
| Record name, revision and return action | Workspace rail on the right, task heading and revision |
| Section chooser and the first required field | List or section navigation beside the main form. Expand the map only for spatial work |
| Evidence and media previews on demand | Evidence shows the current claim and exact locator, with related image rights |
| One next action above the keyboard, secondary save | Compare old and new on the same reading line. Show blockers near the decision |

In each sketch remove an unavailable action rather than imitating the board's example controls. Retain a reason and recovery path for actions that exist but are blocked.

## Component inventory and interaction contract

| Family | Composition and states | Keyboard and touch behavior |
| --- | --- | --- |
| Header, breadcrumbs, navigation | Named home link, current page, compact menu and skip link | Logical RTL order, Escape closes overlays and returns focus |
| Search, filters, chips | Label, query, categories, removable criteria, result count, reset | Arrow through suggestions, Enter opens, Escape returns to query. Allow touch selection with keyboard open |
| Featured record and media | Title, era or uncertainty, one action, attributed media or fallback | One primary link, separate evidence control, stable image dimensions |
| Tabs, disclosures and timeline | Active text plus shape, visible overflow cue and alternate list | Arrow navigation follows visual order. No swipe-only route |
| Tree node and comparison | Focus person, relationship type, evidence, roster count | Expand by button. Equivalent list, remove, replace and move focus predictably |
| Map pin, legend and player | Distinct symbol, text equivalent, route state and explicit stop action | Tap cluster for chooser. Keyboard stepping and range alternative to dragging |
| Sheet, drawer, dialog | Summary, expanded content, visible close and sticky action | Modeless map sheet preserves map. Modal traps focus only when background must pause. Restore opener |
| Form, picker, stepper | Required cue, help, field error, linked summary, current step | Keep dirty text across sections. Typed coordinate alternative. Disabled actions explain blockers |
| Evidence, review and feedback | Claim, source, locator, revision, old/new, reason and outcome | Focus errors. Announce status once. Keep essential failures visible after transient notifications |

Specify default, hover, pressed, selected, focus-visible, disabled with reason, pending, success and error for interactive elements. Distinguish no data, no matches, missing evidence, unavailable media, offline and retry. Reserve loading space without simulating real records. Keep overlays above the map yet clear of attribution. Brief 150–250 ms transitions may explain a sheet or selected story. Respect reduced motion immediately.

For shadcn/ui evaluate accessible dialog, tabs and selection patterns against existing native controls. For Magic UI evaluate a purposeful transition between story and detail with an instant equivalent. Review source, license, RTL, dependency needs and cost first. Neither is declared in [package.json](../../package.json). No installation, pin changes or generated component overwrite is authorized.
