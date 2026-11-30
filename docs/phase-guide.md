# Historical Map Studio phase guide

Use this guide to set up the Studio, explore the map, and publish local edits.

## Phase 00 — Start the Studio

Use the pinned Node.js **26.13.1** and npm **11.20.0**. On Windows, the [README](../README.md#local-setup) shows how to install and verify the pinned runtime. From the Studio folder, run these commands for a fresh setup with the Phase 01 terrain files available.

```powershell
npm.cmd ci
npm.cmd run stage:terrain
npm.cmd run dev:edit
```

Open [the map](http://127.0.0.1:3000/) to see the local published snapshot. Open [the editor](http://127.0.0.1:3000/admin) to save and publish drafts. Use the exact loopback address printed by the editor launcher if you select a different port.

## Phase 01 — Prepare the historical terrain

The historical background uses Natural Earth II relief, cropped to the regional map. Run `npm.cmd run stage:terrain` to verify and stage the 78 prepared WebP tiles. If the prepared files are missing, follow the [geospatial pipeline](geospatial-pipeline.md#reproduce-on-windows-x64) to generate them, then run staging again. The Studio opens on a neutral background until the tiles are available.

## Phase 02 — Navigate and copy coordinates

1. Open **الخريطة التاريخية** for Natural Earth terrain or **الخريطة المرجعية** for the modern OpenStreetMap reference. Switching keeps your camera position.
2. Zoom and pan to an area of interest. Use **إعادة العرض الإقليمي** to return to the regional view. At close zooms, the historical terrain enlarges its regional imagery.
3. Click a blank map point to copy WGS 84 coordinates in `[longitude, latitude]` order. With the keyboard, focus the map, use the arrow keys, then choose **تحديد المركز ونسخه**.

## Phase 03 — Work with drafts and published snapshots

The loopback editor saves a local draft in `.studio-data`. The public map reads the separate published snapshot. Review the difference in **التغييرات**, use **حفظ المسودة** to persist your work, then choose **نشر المسودة** when the saved changes are ready. Refresh the map to see the published result.

Use **التصدير** or **تنزيل JSON** to download a proposal. Ordinary development and deployed previews provide read-only proposals. Local publication updates your loopback workspace. A deployed build uses its packaged dataset. The [workspace instructions](security-and-deployment.md) cover JSON import preview, backups, and revision recovery.

## Phase 04 — Find and review records

In `/admin`, open **السجلات** to browse collections, search by name or ID, and filter the list. Open a record to see its available details and controls. Favorite records you use often. On a narrow screen, the record and details panels open over the map.

To change a basemap name, open **السجلات → خرائط الأساس**, select a map, and enter its Arabic label and optional English label. Review it in **التغييرات**. If another tab saves first, use **تحميل أحدث نسخة** and review the pending edits before reapplying them.

## Phase 05 — Save and activate a map style

1. Open **السجلات → الأنماط → مظهر الخريطة**. Choose the historical or reference basemap, then create a style from a preset or duplicate an existing style.
2. Adjust brightness, contrast, saturation, hue, opacity, or the whole-map tint. Switch between **مظهر العمل** and **المظهر المنشور** to compare the same area.
3. Select **تعيين كنمط افتراضي** for the basemap that should use this style on the public map. Saving a variation makes it available in the editor. Setting it as the default selects it for public display after publication.
4. Choose **حفظ المسودة**, then open **التغييرات** and review the saved styles and any location edits before publishing them together. Refresh `/` and select the matching basemap to verify the result.

Use **أنماط التسميات** to try general typography, halos, priority and zoom limits on editor reference samples. Phase 06A adds the separate controls for saved location labels.

## Phase 06 — Add or edit a historical location

1. Open **السجلات → المواقع** and choose **إضافة موقع** or open an existing place. Enter the name and category.
2. Use **البحث عن مرجع حديث** to search the offline catalog in Arabic or English. Inspect the result and its source before choosing **اعتماد كنقطة مرجعية حديثة**. Keep present-day references in the modern reference fields.
3. Under **الموضع التاريخي**, enter sourced coordinates, place a pin, or draw a polygon. Record provenance, accuracy and citations. Use **مساحة عدم اليقين** for an approximate radius or area. For a place with an unresolved historical position, use **موضع غير معروف**.
4. Add aliases, notes and period information as available. Open **مواقع متشابهة** to review duplicate candidates and their links. Choose **مراجعة وحفظ الموقع**, then **حفظ المسودة** to persist it locally.

## Phase 06A — Style and publish locations

Use **الأنماط → أنماط المواقع** to set a shared marker or label style for all locations or a category. Open **مظهر هذا الموقع** in a location editor for an individual override. To return a field to its inherited value, choose **استخدام الموروث**.

Compare **معاينة العمل**, **المسودة المحفوظة**, and **معاينة المنشور** on the map. A saved draft can include location records, related evidence, map and label styles, and appearance defaults in one publication. Review the complete list in **التغييرات** before choosing **نشر المسودة**. If the panel lists an unrelated change, review the named record before publishing.

On the public map, use **اختيار موقع من الخريطة** to search names and aliases, including records with an unknown position. Select a site to read its details and citations. Use the category and layer controls to filter the map or switch its location labels to English.

When the latest publication includes locations, **استعادة النشر السابق للمواقع** restores the preceding published snapshot, including its styles. The saved draft stays available. Refresh the public map after restoring.

## Phase 07 — Edit and explore historical regions

1. In **السجلات → الأقاليم**, open an existing region or choose **إضافة إقليم**. Enter the historical name, any named era, the validity period and its certainty. Use **الأسماء التاريخية الأخرى** to record alternate names, their periods, explanations, and citations.
2. Set **موضع تسمية الإقليم** with coordinates or from the map. Leave boundaries empty when the evidence supports only a general regional name. To draw a sourced boundary, add a polygon part and enter its vertices or choose **إضافة رؤوس من الخريطة**. Close each ring after checking its vertices. Use **شرح أدلة الحدود** and **استشهادات الحدود** to record what the shape and period represent.
3. Adjust the label, outline, fill, and zoom limits under **مظهر الإقليم على الخريطة**. Compare **معاينة العمل**, **المسودة المحفوظة**, and **معاينة المنشور**. Choose **مراجعة وحفظ الإقليم** and then save and publish the reviewed draft. For another dated interpretation, choose **إضافة نسخة لفترة أخرى**. To recover one region, preview an earlier saved draft revision in **استعادة نسخة سابقة من الإقليم**, stage the restoration, and review it in Changes.
4. On the public map, use **الخط الزمني والأقاليم** to choose an era and enter a Hijri or Gregorian year. Both filters can be applied together. Use **عرض بلا تاريخ** to clear the era and year, then **اختيار إقليم** to open records and sources. The undated overview can include different periods.

The packaged seed contains a faint **الحجاز** label with an approximate placement and no polygon. An existing loopback workspace can add the seed record through the [additive import procedure](security-and-deployment.md#add-the-hijaz-seed-to-an-existing-workspace). A region publication can be restored from **استعادة النشر السابق للخريطة**. The saved draft remains available.

## Characters, events, and sources

1. In **السجلات → الشخصيات**, add or open a character. Set the name, alternate names, stable color, and optional Explorer ID and biography link. Add a location association with its own role, source date, confidence, and citations. The picker searches both the primary and alternate names.
2. In **الأحداث**, create or select an event. Record its category, date as supplied by the source, confidence, and linked region periods. Add participant and location relationships separately. Use one event for all of its participants. A place with unknown geometry can still be linked.
3. Cite the event and its date, the summary, and each narrative section in their own controls. Narrative fields support paragraphs, headings starting with `#`, bold between `**`, emphasis between `*`, list lines starting with `- `, and links written as `[label](https://example.com)`. Use **المصادر والوسائط** to add bibliography, claim-specific locators, attribution, editorial notes, and media rights. The media form has a checkbox for cases where the rights permit showing a public link.
4. Open a linked citation and choose **إنشاء بديل** to correct it. Edit the new locator or select a replacement source, then check the individual claims that should switch to that citation. A referenced source can be copied the same way. In the citation editor, choose the new source for each replacement citation. The catalog keeps the original evidence available to the other claims.
5. Choose **إضافة إلى مراجعة التغييرات** and **حفظ المسودة**. The Changes panel identifies evidence needed for publication. Publish locally after review. **استعادة النشر السابق** restores the preceding publication while keeping the saved draft available. To delete a record, expand its delete panel and review its linked records before confirming removal from the draft.
6. On the public map, choose **تصفح الأحداث** or **تصفح الشخصيات** and follow links among records, source evidence, places, and region periods. The unlocated-place details are available by name. A fresh installation shows empty character and event directories. Use the [Valley of the Narrative QA scenario](../QA_HISTORICAL_SCENARIO.md) for a populated example in a disposable local workspace.

With a year selected, a cited historical name with stated or approximate validity can become the map label. Open the region details to see its source, date precision, and any approximation. If periods overlap, open **الأسماء التاريخية الأخرى** in the editor and choose **تفضيل هذا الاسم عند تداخل الفترات** on the name you want to show for that overlap. The undated overview and unresolved overlaps use the primary name.

## Phase 09 — Build and publish routes

1. Open **السجلات → المسارات → إضافة مسار**. Choose one character, preserve the date and precision supplied by the source, and add separate citations for the journey context and the character’s participation. Link events and dated region records explicitly.
2. Choose **إضافة مرحلة** and select the start and end locations. Leave a gap as **مرحلة غير مرسومة** when only the stops are known. For a drawn leg, enter longitude and latitude or choose **إضافة وتحريك الرؤوس على الخريطة**. Click or tap to add, drag a handle to move, or focus the map with the keyboard and use **استخدام مركز الخريطة للمسار**. The editor supports vertex reorder, explicit snapping to historical points, split at a named stop, merge of compatible neighbors, reversal, undo and redo.
3. Use **استيراد GeoJSON** to preview a line or multiline. Assign both endpoints to each part, then add the parts in order. Insert an undrawn stage wherever the parts need a gap. **تنزيل هندسة GeoJSON** downloads the traces. Use the full JSON export when you also need gaps, citations and relationships.
4. To reuse a leg, choose **إتاحة هذه المرحلة لإعادة الاستخدام**, then link it from another route and cite that character’s use of the shared leg. To update the original, use **تحرير أصل المرحلة المشتركة**. Review the complete impact list in **التغييرات** and confirm at save. **فصل المرحلة إلى نسخة مستقلة** copies the leg and its evidence for an independent interpretation. **إنشاء رواية بديلة** makes a new route record with disputed confidence.
5. Compare **معاينة العمل**, **المسودة المحفوظة**, and **معاينة المنشور**. Add the route to Changes and save the draft. For an illustrative route or leg, supply a research note and approve each relevant saved revision in the editor before publishing. The modern ocean check supplies a rough advisory for land or unknown travel modes. Verify the claim and travel mode in the sources.
6. On the public map, open **تصفح المسارات** or turn on **طبقة المسارات**. Open a route to follow locations, people, events, and evidence. The era and year controls filter drawn paths. Undated routes are still listed separately. Refresh the public map after publishing or restoring the prior publication.

## Phase 10 — Explore the timeline

1. Open **الخط الزمني والأقاليم**, enter a year in either calendar, and choose **تطبيق السنة**. Use **السنة السابقة** and **السنة التالية** to move within the dataset's year range. An empty year is a valid selection, and stepping skips year zero.
2. Choose **التراكم التاريخي** to keep earlier events, routes, and places, or **لقطة السنة** for records that overlap the selected year. Both views show the borders and historical region names applicable to that year. Use the character filter for participation and routes, the event category for event results, and the route confidence for route results. Turn on **طبقة المسارات** to see eligible paths.
3. Open an event summary below the map to read its sources and related places and journeys. Locations with dated links can appear with those records even when their own period is blank. Earlier and filtered records remain readable through their links. Open **سجلات غير مؤرخة** for records outside the dated sequence.
4. Change the calendar to display the year containing the same historical anchor. The conversion is approximate and the original dates remain visible in record details. Use **عرض بلا تاريخ** to return to the overview.

In the local atlas or bundled sample, select **1 AH** to find the two Hijrah routes and their shared event. Step to **2 AH** for Badr and **3 AH** for Uhud. Switch between the two modes to see when earlier traces remain visible.

## Phase 11 — Play and preview journeys

1. On the public map, choose **تشغيل الرحلات**. The bundled sample starts in 1 AH when no year is selected. Starting or replaying a year with visible traces fits those traces in the map. Two colored traces share the first two legs, and the Hijrah event appears once in **قصة الرحلات** below the map. The sample uses the existing illustrative geometry and keeps its warning visible.
2. Pause, resume, change speed, or use **تقدّم العرض في السنة** to seek within the presentation. **إعادة عرض السنة** starts the current year again and pauses at its end. Normal playback moves through each calendar year within the dataset's bounds, including years with no results. **التراكم التاريخي** keeps earlier traces. **لقطة السنة** shows routes overlapping the current year. Changing the year, calendar, or filters clears the current playback run.
3. Open **تفاصيل الحدث ومصادره** to pause and read the event evidence. Close the detail and choose **استئناف** to continue. **المسارات المعروضة** controls each route independently while **طبقة المسارات** controls the entire map overlay. An undrawn gap has no moving marker. Stops and the recorded year are announced separately from the symbolic movement.
4. With the system's reduced-motion preference, the routes stay static. Use **الخطوة السابقة** and **الخطوة التالية** to move through cards and stops at your own pace, or play for automatic year changes. Use the keyboard or touch for all playback controls.
5. In admin, open **السجلات → المسارات** or **المعاينة** and expand **الخط الزمني لمعاينة الرحلات**. In the route editor, use **السماح بتشغيل المسار في الخط الزمني** on a cited, dated route with drawn geometry. Compare Working, Saved Draft, and Published to check when the change takes effect. The existing local atlas has animation disabled on its saved routes. Its Working preview can play a route after enabling the setting in the editor.
