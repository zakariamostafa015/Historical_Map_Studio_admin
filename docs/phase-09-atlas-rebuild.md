# Atlas of Early Islam · Phase 09 handoff

The local atlas candidate is **أطلس صدر الإسلام / Atlas of Early Islam**. The public map reads the active published snapshot from the Studio data route. The admin workbench edits a local draft and previews working, saved, and published states. Future timeline, profile, and Explorer integrations can consume the same stable IDs and evidence links through the dataset contract.

The [approval manifest](../.tools/atlas-approval/approval-manifest.md) lists exact record and field changes, source locators, rights, and verification results. The [machine-readable manifest](../.tools/atlas-approval/approval-manifest.json) carries the complete old, proposed, and rehearsed records. The approved candidate and record-revision-checked batches are [candidate.json](../.tools/atlas-approval/candidate.json) and [editor-batches.json](../.tools/atlas-approval/editor-batches.json).

## Periods

| Era | Stable period ID | Source interval | Illustrative polygon | Test year |
| --- | --- | --- | --- | --- |
| Prophetic | `period-prophetic-meccan` | c. 610–622 CE | Purple dotted outline around Mecca and Hira | 610 CE |
| Prophetic | `period-prophetic-medinan` | 1–11 AH | Blue dashed span around Medina, Quba, and Badr, reaching toward Mecca | 6 AH |
| Rashidun | `period-rashidun-abu-bakr` | 11–13 AH | Green dotted Arabian Peninsula footprint | 12 AH |
| Rashidun | `period-rashidun-umar` | 13–23 AH | Ochre dashed expansion across parts of Egypt, the Levant, Iraq, and western Iran | 18 AH |
| Rashidun | `period-rashidun-uthman` | 23–35 AH | Red dotted outline with a broader eastern reach toward Khurasan | 30 AH |
| Rashidun | `period-rashidun-ali` | 35–40 AH | Indigo dashed footprint centered on Kufa and Iraq, reaching into western Arabia | 38 AH |

The local map displays each hand-drawn shape with **Approximate / Illustrative — Not historically verified** in the key and region details. Each overlay has separate provenance and context citations. The two eras organize the region list, and the period records carry shared per-era version groups. The Medinan label includes Yathrib for the Hijrah year as a cited historical place name. At year precision, accession years can intersect two adjacent periods. Cross-calendar browsing uses estimated overlap. Gregorian 622 intersects Hijri −1 and 1 in the civil matcher. Approximate pre-Hijrah years keep cited CE values and their original wording. Negative Hijri years are reserved for evidence expressed relative to the Hijri epoch. Zero is invalid. The interrupted departure and the report of Umar’s conversion retain unknown years. [Cambridge chronology and dating note](https://assets.cambridge.org/97811074/56945/frontmatter/9781107456945_frontmatter.pdf), [Robinson on Yathrib](https://www.cambridge.org/core/books/abs/the-new-cambridge-history-of-islam/the-rise-of-islam-600705/597D4B95CB90B058D31415DF6CC272FB), [Bukhari 3905](https://sunnah.com/bukhari:3905), [Bukhari 3864](https://sunnah.com/bukhari:3864)

## People and places

- Muhammad ﷺ, Abu Bakr, Umar, Uthman, Ali, Aisha, Khadija, Asma, and al-As ibn Wail each have one character record. Changing roles are linked through event participants, person-location associations, and journeys. Aisha appears as the narrator in the first revelation record. Asma’s Hijrah relationship records provisioning. [Bukhari 3](https://sunnah.com/bukhari:3), [Bukhari 3905](https://sunnah.com/bukhari:3905)
- Mecca and Medina keep their existing UUID-based IDs. Hira, Thawr, Quba, Badr, Mount Uhud, Hudaybiyyah, Kufa, and Bark al-Ghimad have descriptive IDs. Approximate pins distinguish landmark or modern city coordinates from historical claims. Kufa’s role as a caliphal seat is linked to Ali separately. [Haider, Kufa and early Shīʿism](https://www.cambridge.org/core/books/abs/origins-of-the-shia/kufa-and-the-classical-narratives-of-early-shiism/3FEDF22E300099D526C0888477A30560)
- Badr's date uses Brockopp's 2 AH / 624 CE chronology. The Saudipedia site profile gives a different CE year. Its citation is limited to the site’s identification and location. [Brockopp, Introduction, p. 9](https://assets.cambridge.org/97805217/13726/excerpt/9780521713726_excerpt.pdf#page=9), [Saudipedia site profile](https://saudipedia.com/en/the-site-of-the-battle-of-badr)

## Relationship map

| Collection or record | Links | Current consumers |
| --- | --- | --- |
| `regions` | Era labels and dates, cited period records referenced by events and routes | Era and year controls, period list and details |
| `characters` | `event-participants`, `person-locations`, and `routes` | Character list, profiles, and related history |
| `events` | `event-locations`, participants, dates, periods, and `route-event-links` | Events directory, details, and cross-navigation |
| `locations` | Event and person relationships, route endpoints, coordinates and modern references | Pins, location list, details, and journey stops |
| `routes` | One character, ordered `route-segments`, events, and optional period IDs | Journey directory, route layer, and route editor |
| `route-segments` | Start and end locations, participation in an optional `shared-route-legs` record | Journey details, route geometry resolver, shared-leg impact review |
| `citations` | Exact claim, locator, and `sources` rights and attribution | Public evidence and admin claim review |
| `settings/studio-settings` | Existing appearance and basemap selections, bilingual title and opening camera | Public map, admin Preview, snapshots and rollback |

## Journeys and gaps

| Journey ID | Attested order |
| --- | --- |
| `journey-prophet-hijrah` | Mecca → Thawr → Quba → Medina |
| `journey-abu-bakr-hijrah` | Mecca → Thawr → Quba |
| `journey-abu-bakr-interrupted` | Mecca → Bark al-Ghimad → Mecca |
| `journey-prophet-hudaybiyyah` | Medina → Hudaybiyyah |

The two Hijrah records link to the same first two undrawn leg records. The travelers’ participation has separate citations. Bukhari 3906 follows the Prophet ﷺ from Quba to Medina, while 3926 attests Abu Bakr and Aisha in Medina after arrival. The second itinerary ends at Abu Bakr’s attested Quba stop. The coastal route description supplies route context. It leaves the alignments between individual stops unresolved. [Bukhari 3905](https://sunnah.com/bukhari:3905), [Bukhari 3906](https://sunnah.com/bukhari:3906), [Bukhari 3926](https://sunnah.com/bukhari:3926)

Future route mapping needs an inspectable reconstruction or surveyed trace with alignment evidence, uncertainty, and redistribution terms for each leg. Bark al-Ghimad needs an independently supported location before a pin can be added. A territorial record needs a licensed, dated and attributable footprint with documented confidence and method. The six local test overlays use one static extent per period within the available regional coverage. Record each future evidence-qualified extent separately from its browsing period. [Cliopatria methods](https://www.nature.com/articles/s41597-025-04516-9), [Cliopatria data release](https://zenodo.org/records/14599720)

## Manual verification

From the project root, use the pinned local Node runtime to start Studio in PowerShell.

```powershell
$env:Path = (Resolve-Path .tools/node-v26.13.1-win-x64).Path + ';' + $env:Path
npm.cmd run dev:edit
```

Open the [public map](http://127.0.0.1:3000/) and [admin](http://127.0.0.1:3000/admin). Automated coverage used 1440 × 900, 390 × 844, and 320 × 640.

1. Open the public map and record its center, zoom, and bearing. Verify both atlas titles. Use the arrow keys on the map canvas to pan.
2. Open **الأقاليم والفترة**. Try each era and test year in the table. Choose **اختيار إقليم**, open its matching period, and use **إظهار الحدود على الخريطة** to fit the full shape. Check the color, outline and uncertainty notice. Try 0 to verify rejection. At 13 AH in the Rashidun era, click the filled inland Hijaz area near the center of the opening view to see the overlapping Abu Bakr and Umar records. In the Prophetic era, choose 1 AH and check that the Medinan period shows Yathrib and its source. Choose 6 AH to see the main label again.
3. Select the Prophetic era and 1 AH. Find Abu Bakr in **تصفح الشخصيات**, then open **هجرة أبي بكر**. In participation evidence, confirm that 3905 is the link. Read both undrawn leg explanations and follow the linked Hijrah event to Mecca. Open its modern-reference citation and check that it is attached to the modern entry.
4. In **تصفح الأحداث**, find First revelation and check the original date text `c. 610 CE`. In **تصفح المسارات**, verify the dated Hijrah choices and the separate undated group. Follow the interrupted journey to Bark al-Ghimad, whose detail identifies an unresolved location.
5. Toggle **طبقة المسارات** twice. The pressed state changes and the historic itinerary lines remain absent. Browse between details and switch basemaps. The moved camera persists. Choose **إعادة عرض الأطلس** and verify the original view returns.
6. In admin, choose **السجلات** → **الأقاليم** → **الفترة المكية**. In **هندسة الحدود الاختيارية**, find the outer ring and edit a longitude or use **نقل الرأس 1 على الخريطة**. Choose **مراجعة وحفظ الإقليم** to stage the change and review its illustrative provenance. Use a rehearsal workspace for exploration if you want to preserve the live publication. In **المعاينة**, compare working, saved draft, and published states. Explicit reset applies the selected preview’s opening camera settings.

Use a separate, fresh temporary app directory under the OS temp folder with a name beginning `studio-phase09-` for the fictional Valley fixture. Populate it with the app files and dependencies, leaving its workspace directory absent. Run `npm test`, then `node scripts/verify-routes.mjs <temporary-app-directory> --manual` from the repository and open the loopback URL printed by the script. The atlas title reads **بيانات اختبار خيالية / Fictional QA Data**. In the narrator itinerary verify shared forward geometry, the connected lookout leg, and the undrawn ending. The scribe uses the shared leg in reverse. Edit the shared vertex, review both affected journeys, cancel the confirmation once, then confirm and compare all three previews. Detach the scribe leg to an independent copy, confirm lineage, and check that the published shared trace and the other journey remain intact.

## Revisions and recovery

The verified baseline was workspace 47, draft 46, and publication 47. On the live workspace, the core edit saved draft 48 and published snapshot 49. Citation cleanup saved draft 50 and published snapshot 51. The active workspace is 51. The live service and disk workspace agreed after each operation, and the backup matched the original 48 file hashes after publication. [Live cutover record](../.tools/atlas-approval/live-cutover.json)

The [verified restoration instructions and hashes](../.tools/atlas-approval/approval-manifest.md#verified-backup-and-restoration) cover stopping the editor, preserving the existing workspace in a sibling directory, copying the verified backup as a unit, and reopening both snapshots. The [browser evidence](../.tools/atlas-approval/README.md) lists screenshots and run reports.
