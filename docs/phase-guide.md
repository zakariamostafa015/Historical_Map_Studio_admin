# Historical Map Studio phase guide

Use this guide to set up the Studio, explore the map, and publish local edits.

Use **الخريطة** for the public atlas and **الإدارة** for the editor. The masthead marks the current page. From the keyboard, **انتقل إلى المحتوى** skips the navigation. The browser asks before leaving a dirty editor.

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

The loopback editor saves a local draft in `.studio-data`. The public map reads the separate published snapshot. Use **حفظ المسودة** to persist your work, then review and approve the saved records in **التغييرات** before choosing **نشر المسودة**. Refresh the map to see the published result.

Use **التصدير** or **تنزيل JSON** to download a proposal. Ordinary development and deployed previews provide read-only proposals. Local publication updates your loopback workspace. A deployed build uses its packaged dataset. The [workspace instructions](security-and-deployment.md) cover JSON import preview, backups, and revision recovery.

## Phase 04 — Find and review records

In `/admin`, use **الخريطة** for map tools and snapshot previews, **السجلات** for search and editing, and **المراجعة** for Changes, completeness, and export or recovery. Records opens with search across all collections. Choose a collection to narrow it, or select **البحث في كل السجلات** to broaden the current query. Use **عوامل التصفية** for favorites, recents, drafts, and date precision. Related results name the parent and take you to its editor section. Use **إضافة وأدوات** for creation and route utilities.

On desktop, the map stays visible beside your current task. On wide screens the results and editor can stay open together. Drag a divider or focus it and use the arrow keys, Home, or End. The smaller and larger buttons also resize the panel. On compact screens use the workspace switch and **العودة إلى نتائج البحث** to return to your list position. **المحررات غير المحفوظة** lists open drafts you can resume in this visit. Review shows the changes you have explicitly added for review.

To change a basemap name, open **الخريطة → خرائط الأساس**, select a map, and enter its Arabic label and optional English label. Review it in **التغييرات**. If another tab saves first, use **تحميل أحدث نسخة** and review the pending edits before reapplying them.

## Edit a historical record

Choose a task section from the editor overview or use **القسم** on a phone. The section summary identifies missing information and optional fields. Stable IDs, raw GeoJSON, and advanced display settings are available in the relevant advanced section.

An evidence picker lists selected citations first. Choose **إرفاق استشهاد** to search by source title, claim, locator, or linked record. Open **تفاصيل الاستشهاد** for the source and locator without closing the editor. Use **فتح السجل المرتبط** to inspect a relationship and **العودة إلى السجل السابق** to return to the same section and controls.

When picking geometry, enter coordinates or select a position on the map. **اعتماد والعودة** applies the capture to the working form. **إلغاء** restores the geometry before capture and leaves other edits in place. Choose the record editor’s primary action to add your edits to Changes before saving the local draft.

## Phase 05 — Save and activate a map style

1. Open **الخريطة → الأنماط → مظهر الخريطة**. Choose the historical or reference basemap, then create a style from a preset or duplicate an existing style.
2. Open **ألوان التضاريس والتلوين**. Adjust brightness, contrast, saturation, hue, opacity, or the whole-map tint. Switch between **مظهر العمل** and **المظهر المنشور** to compare the same area.
3. Select **تعيين كنمط افتراضي** for the basemap that should use this style on the public map. Saving a variation makes it available in the editor. Setting it as the default selects it for public display after publication.
4. Choose **حفظ المسودة**, then open **التغييرات** and review the saved styles and any location edits before publishing them together. Refresh `/` and select the matching basemap to verify the result.

Use **أنماط التسميات** to try general typography, halos, priority and zoom limits on editor reference samples. Phase 06A adds the separate controls for saved location labels.

## Phase 06 — Add or edit a historical location

1. Open **السجلات → المواقع** and choose **إضافة موقع** or open an existing place. Enter the name and category.
2. Open **المرجع الحديث**, then use **البحث عن مرجع حديث** to search the offline catalog in Arabic or English. Inspect the result and its source before choosing **اعتماد كنقطة مرجعية حديثة**. Keep present-day references in the modern reference fields.
3. Under **الموضع التاريخي**, enter sourced coordinates, place a pin, or draw a polygon. Record provenance, accuracy and citations. Use **مساحة عدم اليقين** for an approximate radius or area. For a place with an unresolved historical position, use **موضع غير معروف**.
4. Add aliases, notes and period information as available. Open **مواقع متشابهة** to review duplicate candidates and their links. Choose **مراجعة وحفظ الموقع**, then **حفظ المسودة** to persist it locally.

## Phase 06A — Style and publish locations

Use **الأنماط → أنماط المواقع** to set a shared marker or label style for all locations or a category. Open **المظهر والإعدادات المتقدمة** in a location editor for an individual override. To return a field to its inherited value, choose **استخدام الموروث**.

Compare **معاينة العمل**, **المسودة المحفوظة**, and **معاينة المنشور** on the map. A saved draft can include location records, related evidence, map and label styles, and appearance defaults in one publication. Review the complete list in **التغييرات** before choosing **نشر المسودة**. If the panel lists an unrelated change, review the named record before publishing.

On the public map, open **البحث في الأطلس → المواقع** to search names and aliases, including records with an unknown position. Select a site to read its details and citations. Use the category and layer controls to filter the map or switch its location labels to English.

When the latest publication includes locations, **استعادة النشر السابق للمواقع** restores the preceding published snapshot, including its styles. The saved draft stays available. Refresh the public map after restoring.

## Phase 07 — Edit and explore historical regions

1. In **السجلات → الأقاليم**, open an existing region or choose **إضافة إقليم**. Enter the historical name, any named era, the validity period and its certainty. Use **الأسماء التاريخية الأخرى** to record alternate names, their periods, explanations, and citations.
2. Set **موضع تسمية الإقليم** with coordinates or from the map. Leave boundaries empty when the evidence supports only a general regional name. To draw a sourced boundary, add a polygon part and enter its vertices or choose **إضافة رؤوس من الخريطة**. Close each ring after checking its vertices. Use **شرح أدلة الحدود** and **استشهادات الحدود** to record what the shape and period represent.
3. Adjust the label, outline, fill, and zoom limits under **مظهر الإقليم على الخريطة**. Compare **معاينة العمل**, **المسودة المحفوظة**, and **معاينة المنشور**. Choose **مراجعة وحفظ الإقليم** and then save and publish the reviewed draft. For another dated interpretation, choose **إضافة نسخة لفترة أخرى**. To recover one region, preview an earlier saved draft revision in **استعادة نسخة سابقة من الإقليم**, stage the restoration, and review it in Changes.
4. On the public map, use **الخط الزمني والأقاليم** to choose an era and enter a Hijri or Gregorian year. Both filters can be applied together. Use **عرض بلا تاريخ** to clear the era and year, then **البحث في الأطلس → الأقاليم** to open records and sources. The undated overview can include different periods.

The packaged seed contains a faint **الحجاز** label with an approximate placement and no polygon. An existing loopback workspace can add the seed record through the [additive import procedure](security-and-deployment.md#add-the-hijaz-seed-to-an-existing-workspace). A region publication can be restored from **استعادة النشر السابق للخريطة**. The saved draft remains available.

## Characters, events, and sources

1. In **السجلات → الشخصيات**, add or open a character. Set the name, alternate names, stable color, and optional Explorer ID and biography link. Add a location association with its own role, source date, confidence, and citations. The picker searches both the primary and alternate names.
2. In **الأحداث**, create or select an event. Record its category, date as supplied by the source, confidence, and linked region periods. Add participant and location relationships separately. Use one event for all of its participants. A place with unknown geometry can still be linked.
3. Cite the event and its date, the summary, and each narrative section in their own controls. Narrative fields support paragraphs, headings starting with `#`, bold between `**`, emphasis between `*`, list lines starting with `- `, and links written as `[label](https://example.com)`. Use **المصادر والوسائط** to add bibliography, claim-specific locators, attribution, editorial notes, and media rights. The media form has a checkbox for cases where the rights permit showing a public link.
4. Open a linked citation and choose **إنشاء بديل** to correct it. Edit the new locator or select a replacement source, then check the individual claims that should switch to that citation. A referenced source can be copied the same way. In the citation editor, choose the new source for each replacement citation. The catalog keeps the original evidence available to the other claims.
5. Choose **إضافة إلى مراجعة التغييرات** and **حفظ المسودة**. The Changes panel identifies evidence needed for publication. Publish locally after review. **استعادة النشر السابق** restores the preceding publication while keeping the saved draft available. To delete a record, expand its delete panel and review its linked records before confirming removal from the draft.
6. On the public map, choose **الأحداث** or **الشخصيات** under **البحث في الأطلس** and follow links among records, source evidence, places, and region periods. The unlocated-place details are available by name. A fresh installation includes the bundled Hijrah, Badr and Uhud sample. Use the [Valley of the Narrative QA scenario](../QA_HISTORICAL_SCENARIO.md) for a separate fictional example in a disposable local workspace.

With a year selected, a cited historical name with stated or approximate validity can become the map label. Open the region details to see its source, date precision, and any approximation. If periods overlap, open **الأسماء التاريخية الأخرى** in the editor and choose **تفضيل هذا الاسم عند تداخل الفترات** on the name you want to show for that overlap. The undated overview and unresolved overlaps use the primary name.

## Phase 09 — Build and publish routes

1. Open **السجلات → المسارات → إضافة وأدوات → إضافة مسار**. Choose one character, preserve the date and precision supplied by the source, and add separate citations for the journey context and the character’s participation. Link events and dated region records explicitly.
2. Choose **إضافة مرحلة** and select the start and end locations. Leave a gap as **مرحلة غير مرسومة** when only the stops are known. For a drawn leg, enter longitude and latitude or choose **إضافة وتحريك الرؤوس على الخريطة**. Click or tap to add, drag a handle to move, or focus the map with the keyboard and use **استخدام مركز الخريطة للمسار**. The editor supports vertex reorder, explicit snapping to historical points, split at a named stop, merge of compatible neighbors, reversal, undo and redo.
3. Use **استيراد GeoJSON** to preview a line or multiline. Assign both endpoints to each part, then add the parts in order. Insert an undrawn stage wherever the parts need a gap. **تنزيل هندسة GeoJSON** downloads the traces. Use the full JSON export when you also need gaps, citations and relationships.
4. To reuse a leg, choose **إتاحة هذه المرحلة لإعادة الاستخدام**, then link it from another route and cite that character’s use of the shared leg. To update the original, use **تحرير أصل المرحلة المشتركة**. Review the complete impact list in **التغييرات** and confirm at save. **فصل المرحلة إلى نسخة مستقلة** copies the leg and its evidence for an independent interpretation. **إنشاء رواية بديلة** makes a new route record with disputed confidence.
5. Compare **معاينة العمل**, **المسودة المحفوظة**, and **معاينة المنشور**. Add the route to Changes and save the draft. Supply a research note for an illustrative route or leg and review each relevant saved revision in **التغييرات** before publishing. The modern ocean check supplies a rough advisory for land or unknown travel modes. Verify the claim and travel mode in the sources.
6. On the public map, open **البحث في الأطلس → المسارات** or turn on **طبقة المسارات** in **إعدادات الخريطة**. Open a route to follow locations, people, events, and evidence. The era and year controls filter drawn paths. Undated routes are still listed separately. Refresh the public map after publishing or restoring the prior publication.

## Phase 10 — Explore the timeline

1. Open **الخط الزمني والأقاليم**, enter a year in either calendar, and choose **تطبيق السنة**. Use **السنة السابقة** and **السنة التالية** to move within the dataset's year range. An empty year is a valid selection, and stepping skips year zero.
2. Choose **التراكم التاريخي** to keep earlier events, routes, and places, or **لقطة السنة** for records that overlap the selected year. Both views show the borders and historical region names applicable to that year. Use the character filter for participation and routes, the event category for event results, and the route confidence for route results. Turn on **طبقة المسارات** in **إعدادات الخريطة** to see eligible paths.
3. Open an event summary in the timeline panel to read its sources and related places and journeys. Locations with dated links can appear with those records even when their own period is blank. Earlier and filtered records remain readable through their links. Open **سجلات غير مؤرخة** for records outside the dated sequence.
4. Change the calendar to display the year containing the same historical anchor. The conversion is approximate and the original dates remain visible in record details. Use **عرض بلا تاريخ** to return to the overview.

In the local atlas or bundled sample, select **1 AH** to find the two Hijrah routes and their shared event. Step to **2 AH** for Badr and **3 AH** for Uhud. Switch between the two modes to see when earlier traces remain visible.

## Phase 11 — Play and preview journeys

1. On the bundled map, choose 1 AH and open **خيارات الرحلات → اختيار الشخصيات**. Select Muhammad ﷺ and Abu Bakr, then choose **تشغيل الرحلات**. Look for two markers at the ends of two growing traces on the shared legs. On the local editing server, enable **وضع تجربة الرحلات على الخريطة المحلية** first if the saved routes have animation disabled. The illustrative warning applies in both views.
2. Drag **تقدّم العرض في السنة** forward and back. The lines and markers should move together, and releasing the slider restores the prior playing or paused state. Pause or resume beside the map. In **خيارات الرحلات**, try 0.5× and 2× or use **إعادة عرض السنة** to replay just the selected year. **التراكم التاريخي** keeps earlier traces. **لقطة السنة** shows routes overlapping the selected year. Playback advances through years with no events.
3. In **قصة الرحلات**, switch the focused character and open **مراحل الرحلة** to inspect upcoming, active, completed, and undrawn legs. At a documented stop, open **مصادر المحطة**. The Hijrah event appears once at year level. **المسارات المعروضة** controls character and route visibility without moving the playhead. A gap has no moving marker.
4. Choose a target under **متابعة شخصية** in **خيارات الرحلات**. Pan or zoom to take control, then choose **استئناف متابعة الخريطة** to return to following. With system reduced motion enabled, use **الخطوة السابقة** and **الخطوة التالية** to step through static traces and cards. Camera follow is disabled in that mode.
5. On the local editing server, open **السجلات → المسارات** or **المعاينة**. Under **خيارات الرحلات**, enable **تشغيل مؤقت للمسارات في المعاينة**, then try both Hijrah journeys in Working, Saved Draft, and Published. Reload the page to clear either local test switch. These switches are session-only and available through the loopback editor. The production preview uses the saved route settings.

## Phase 12 — Review changes and maintain the dataset

1. In **المراجعة → التغييرات**, check the snapshot, its revision, additions, edits, deletions, pending approvals, and publication blockers. Save the working changes when they are ready. Choose **انتقل إلى المراجعة** to open the next outstanding record. Compare Published and Saved Draft values, then review the claims and their source locators. **القيم الدقيقة للسجل** shows the complete records.
2. Enter the reviewer name and choose **إرسال للمراجعة**. Confirm the checklist and choose **اعتماد المراجعة**, or give a reason and choose **رفض المراجعة**. Use the affected field link to fix blockers and return to the same review. A later edit needs a fresh approval for that record. Check the named relationships for a deletion or shared-leg change and read the research notes for illustrative routes. **النشر المحلي** explains which saved draft will replace the current published revision. After publishing or restoring a publication, refresh the public map. A publication restore preserves the saved draft.
3. Open **المراجعة → اكتمال البيانات** to inspect characters without routes, events without mapped sites, unlocated places, non-overlapping dates on linked records, missing evidence and sources due for a check. Open a record from its result. In Sources, use **تسجيل فحص المصدر الآن** after checking an existing linked source, then review the updated record.
4. In a saved location, open **مواقع متشابهة** to compare it with a candidate. The merge preview keeps the current location, transfers its counterpart’s links, and shows any conflicts before you confirm. Keep both sites when the evidence distinguishes them. In the Routes section, use **تعديل ظهور عدة مسارات** to preview a visibility change, then add it to Changes and save.
5. Open **المراجعة → التصدير والاستيراد** to download working, saved-draft or published JSON. Select a file and choose **معاينة الاستيراد**, then **تطبيق الاستيراد على المسودة** to save validated additions. Use **استعادة المسودة** to create a new saved draft from an earlier revision. The current draft remains available in restore history. A full workspace backup includes the generation history and local review decisions. [Backup procedure](security-and-deployment.md#backup-and-recovery)

The packaged sample includes separate Medina associations for Muhammad ﷺ and Abu Bakr. The published map shows them in the place and character details. Abu Bakr’s association preserves the source’s undated precision.

## Phase 13 — Layers, journey story, and offline reopening

1. Open **إعدادات الخريطة → طبقات الخريطة** on the public atlas or **طبقات الخريطة** in Admin preview. Toggle **حدود الأقاليم**, **تسميات الأقاليم**, **المواقع على الخريطة**, **طبقة المسارات**, **مؤشرات الشخصيات**, and **العناصر التوضيحية**. The timeline and record browsers still include their matching records. The illustrative control hides illustrative map geometry and markers placed on that geometry. Map editing handles stay available while drawing.
2. Select a cluster to zoom in. When the points are too close to separate at that scale, use the searchable location chooser and its page controls. **البحث في الأطلس → المواقع** gives keyboard users access to the location list. Locations with unknown geometry remain searchable.
3. Start a journey and use **قصة الرحلات** to collapse and reopen its story while playback runs. Use **الشخصية في القصة** to change whose stops and legs appear and frame the visible journey once. A journey without a visible trace can offer **ملاءمة المواقع المعروفة على الخريطة** when it has locatable stops. **متابعة شخصية** controls continuous camera follow. Moving the map suspends follow until you choose **استئناف متابعة الخريطة**. Turning on reduced motion makes the traces static and fits a selected journey immediately. Both motion modes offer previous and next steps. Standard motion also keeps the progress slider.
4. In a long Admin form, use the section headings to collapse fields during editing. The primary action remains available while scrolling. Use **انتقال إلى الحقل** in a validation message to open the affected section. After adding the changes, use **حفظ المسودة** and **انتقل إلى المراجعة** in Changes. The inspector shows the saved revision, its editorial state, and any unsaved edits.
5. On a production build served over HTTPS or loopback, visit the public map while online and open **إعدادات الخريطة**, and wait for **الخريطة جاهزة للفتح دون اتصال**. Reopen the map at the same address after disconnecting. The browser keeps the published history and self-hosted terrain it has viewed. Areas with no saved terrain use the neutral background. Admin, reference tiles, and external source links require a connection.

## UI-03 — Explore the public atlas

The atlas opens on the map, with **البحث في الأطلس**, the current year or era, and **إعدادات الخريطة** above it. The playback dock stays beside the map. The credit follows the current basemap and links to its provider. The public overview fills the opening viewport when the published atlas has no saved camera. A saved atlas camera defines its own framing.

Search opens on **المواقع**. Choose a record type to search its published records. Close a record to return to the result. Use **إغلاق اللوحة** or Escape to return focus to the opening control. The right-side drawer on desktop and the bottom sheet on smaller screens keep the exposed map interactive. On phones, use two fingers to pan or the on-map zoom controls.

## INT-01 — Compare Admin previews

In Admin, open **الخريطة → المعاينة** or the preview controls in a region or route editor. **نسخة العمل** can include edits in progress. **المسودة المحفوظة** shows the last draft confirmed by the editor server, including while a save is pending. **النسخة المنشورة** shows the revision visitors can read. Refresh the public atlas after local publication to see that revision.

## INT-02 — Rehearse a snapshot upgrade and review a binding

1. In a disposable editor, open **المراجعة → التصدير والاستيراد**. Select the rehearsal report under **ملف JSON** and choose **معاينة الاستيراد**. Filter by source collection or original ID. Open a row to inspect candidate targets, verbatim citation locators, inline biography anchors and fields awaiting review.
2. Choose **معاينة الترقية إلى الإصدار 2**. The preview shows the draft's version change and zero record changes. **تطبيق الاستيراد على المسودة** saves the new envelope. The public atlas reads the current published revision until explicit publication. Exports carry the selected snapshot's version.
3. Open **روابط المعرّفات الخارجية → إنشاء رابط**. Enter the original Explorer identifier, select a primary Studio target and any dependent targets, explain the match, and attach its claim-specific citation. **إضافة الرابط إلى التغييرات** stages the edit. Compare Working, Saved Draft and Published in the bindings panel. Use the Changes workflow to save, reject with a reason or approve the exact revision, and publish. To correct a rejected binding, choose **فتح السجل للتصحيح** in its review. To retire a binding, open it and choose **إضافة إلغاء الرابط إلى التغييرات**, then review the deletion.
4. Restore an earlier draft in **التصدير والاستيراد** or a prior release in **التغييرات**. The restored content uses the selected version. Refresh the public atlas after publication or publication restore. [Phase limits and rehearsal decisions](platform-integration/phases/phase-02.md)

## INT-03 — Edit and read character profiles

1. On the loopback editor, choose **المراجعة → التصدير والاستيراد → معاينة الترقية إلى الإصدار 3**. Confirm the version change and zero record changes, then apply it to the saved draft. A public release is a separate action.
2. Open the character from **السجلات → الشخصيات**. Under **الملف والسيرة المنسّقة**, add a paragraph, heading, list or quote. Select text to apply bold, italics or a link. To cite a phrase, place the cursor after it, choose **إدراج استشهاد عند المؤشر**, and select the citation that supports it. Check its exact locator. Use the labeled buttons to reorder whole blocks. Add separately cited birth and death dates when available.
3. Open **معاينة الملف الشخصي** to compare the current form, saved draft and public revision. Stage and save the record, then use **التغييرات** to compare the wording and citations, submit or reject the revision, approve a corrected revision and publish. Refresh the atlas after publication or **استعادة النشر السابق**. Publication restore keeps the saved draft.
4. In the public atlas, use **البحث في الأطلس → الشخصيات** and search by name or alias. A profile can be shared using the address with its character ID. Open **المصدر** to read a claim and locator. Close the evidence to return to its marker or close the profile to return to the originating search result. [Profile and editorial scope](platform-integration/phases/phase-03.md)

## INT-04 — Edit and explore family claims

In the loopback editor, open **التصدير والاستيراد** and preview and apply the upgrade to version 4. In **الشخصيات**, open either person and use **ادعاءات القرابة** to add or edit a claim. Choose the other person and direction, select the parent role when it is known, and attach a citation that names the claim and gives its exact locator. Enter a shared group ID for competing parentage. Each alternative retains its own evidence.

Use **معاينة الملف الشخصي** and **معاينة شجرة القرابة** to compare the working copy, saved draft and publication from either endpoint. Stage and save the edits, then submit their saved revisions in **المراجعة التحريرية**. Review removals separately. Publish the approved edits and use **استعادة النشر السابق** to restore the previous public revision when needed.

In the atlas, open a published person and choose **فتح شجرة القرابة**. Switch between ancestors and descendants, expand branches or switch to the equivalent list. Open evidence on a relationship to see its exact locator. Reviewed alternatives appear under **الأقوال المتعارضة والعلاقات غير المؤكدة**. A direct family address uses `/#family=<character-id>`.

## INT-05 — Compare historical characters

1. Open **البحث في الأطلس → مقارنة الشخصيات**, or choose **قارن هذه الشخصية** from a profile or family view. Find someone by name or alias and choose **إضافة إلى المقارنة**. Select two to four people. The atlas address carries the selected IDs in order.
2. Use **الخط الزمني والأقاليم** to change the comparison year or return to all recorded periods. Open a role, place association, journey or ancestry citation to see its claim and locator. Follow a record title to read its details, then return to the same roster. Undated associations remain available alongside dated records.
3. In Admin, open a character, event or route and choose **معاينة مقارنة الشخصيات**. Keep the same roster while switching between Working, Saved Draft and Published. **فتح السجل المساهم** takes you to a contributor’s editor. To correct a claim, update its own field and evidence, save, and review the exact revision. Refresh the atlas after publishing or restoring a publication. [Comparison scope and verification](platform-integration/phases/phase-05.md)

## INT-06 — Explore shared events and review links

1. In the Atlas, use **خيارات الرحلات → اختيار الشخصيات** to pick people and **الخط الزمني والأقاليم** to set the year, calendar, and chronology mode. Open **البحث في الأطلس → الأحداث**. **الأحداث المشتركة فقط** shows events with a recorded role for every selected person. Open each role's evidence for its exact locator. Undated events have a separate heading in the results.
2. Open a linked location, including one with an unknown historical position. **فترات الأقاليم عبر الأحداث** opens the dated region from the event's recorded links. Close the region and location to return to the previous records. The period controls preserve the selected anchor when switching calendars and identify cross-calendar matches as approximate.
3. In the loopback editor, choose **التصدير والاستيراد → معاينة الترقية إلى الإصدار 5** and apply the preview to the draft. In **الأحداث → روابط الأحداث**, add or correct a link to another event, retain the source wording when available, and attach its citation. Incoming links open the form for the event that owns them. Remove a link in that form to stage its deletion for review.
4. Open **معاينة روابط الحدث** or **معاينة تاريخ الموقع** to compare Working, Saved Draft and Published. Select a test year and calendar independently of the Atlas. Save and review the exact link revision before publishing. The previous public release can be restored while retaining the saved draft. [Phase brief](platform-integration/phases/phase-06.md)

## INT-07 — Read and review events at journey stops

1. In the loopback editor, preview and apply **معاينة الترقية إلى الإصدار 6** in **التصدير والاستيراد**. Open a journey in **المسارات → أحداث محطات الرحلة** and choose **ربط حدث بمحطة**. Select the documented stage endpoint or waypoint and the existing event. Attach the source locator that establishes the event’s connection to that stop. Use **الأحداث المرتبطة** for a journey-wide association with an unresolved stop.
2. Use the route map’s **معاينة المسارات** controls to compare Working, Saved Draft and Published at the same year. In Events, **ارتباطات الحدث بمحطات الرحلات** opens the owning route. Save and review the exact stop-link revision before publishing. Review a removed link as a deletion. **استعادة النشر السابق** restores public content while retaining the saved draft.
3. In the Atlas, open **القصة والمصادر** during journey playback. Choose a traveler and step through their itinerary. When the story reaches a cited stop, open **استشهادات ارتباط الحدث بالمحطة** for its locator or **تفاصيل حدث المحطة** for the event. Closing details returns to the paused step. An unlocated documented stop remains readable in the text story. [Phase brief](platform-integration/phases/phase-07.md)

## INT-08 — Search historical records and return to your results

1. Open **البحث في الأطلس** and enter an Arabic or English name, alias, or role in **البحث في السجلات التاريخية**. Results span published periods and include unlocated places and undated records. Choose **السنة الحالية فقط** to show source and estimated overlaps with the active year. The record directories remain available by type.
2. Open a result to read its details in the current Atlas context. Use **الانتقال إلى سنة الحدث** to move the timeline to a dated event. On phones, switch with **النتائج**, **التفاصيل**, and **الخريطة**. **عرض نص الاستشهاد** opens the exact locator and claim. Back returns to the initiating control, and the address identifies the current record or citation.
3. In Admin, open **السجلات → معاينة البحث في الأطلس**. Compare the same query in **نسخة العمل الحالية**, **المسودة المحفوظة**, and **النسخة المنشورة**. Open a match to edit its owning field. Expand **استشهادات المطابقة** to inspect the associated evidence. Save and review corrections through **المراجعة**. Refresh the public Atlas after publication or restore to pick up the resulting revision. [Phase brief](platform-integration/phases/phase-08.md)

## INT-09 — Review catalog coverage

1. In the loopback editor, open **المراجعة → التصدير والاستيراد**, select the private catalog report under **ملف JSON**, and choose **معاينة الاستيراد**. **مراجعة تغطية الفهرس** shows the saved draft and published revisions used to prepare the report.
2. Search by name or source key such as `persons/abu-bakr`. Filter by collection, wave, eligibility or active disposition. Expand a row for its candidates, source locators, documented decisions and all dependent targets. Open an available target in its existing editor, then choose **العودة إلى المراجعة** to return to your filtered queue.
3. Generate a fresh report after the target revisions change. Use **التغييرات** for record review and publication. After a restore, the refreshed report shows the current disposition and retains the former release in decision history. [Pilot decisions](platform-integration/INT-09-PILOT.md)

## INT-10 — Preview earlier region drafts

1. In the loopback editor, open **السجلات → الأقاليم** and choose a region with saved history. In **إعدادات الإقليم المتقدمة**, open **استعادة نسخة سابقة من الإقليم**, select a saved draft revision and choose **معاينة المراجعة السابقة**.
2. Expand **مقارنة بيانات هذه المراجعة بالحالية** to compare the records. **استعادة هذا الإقليم إلى العمل** places the earlier record in the working editor. Review and save it to create a new draft revision before approval and publication. [Admin extraction contract](platform-integration/ADMIN_EXTRACTION.md)
