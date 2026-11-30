# Phase 09 Route Builder acceptance

[Public map](http://127.0.0.1:3000/) · [Admin](http://127.0.0.1:3000/admin)

The acceptance data is published in the actual local workspace. The editor saved the geometry at workspace revision **52**, saved nine exact-revision reviews at **53**, and published snapshot **54**. The final workspace revision is **54** and its saved draft is **53**.

These hand-drawn lines are **illustrative Route Builder test data**. The atlas keeps citations for events, participation, and stops in their historical fields. The geometry has its own source, **بيانات اختبار هندسة المسارات — المرحلة التاسعة / Phase 09 Route Geometry QA Data**.

| Journey | Acceptance data |
| --- | --- |
| **هجرة النبي ﷺ** | Mecca → Cave of Thawr → Quba → Medina. A short shared first leg, a long shared second leg, and a short independent third leg. |
| **هجرة أبي بكر** | A separate itinerary with its own participation citation. It shares the first two Hijrah legs and ends at Quba. |
| **مسير النبي ﷺ إلى الحديبية** | Independent, illustrative Medina → Hudaybiyyah trace. |
| **مسير الحديبية — بديل تصوري للاختبار** | Separate variant of the same journey with different coordinates. Vertex 2 is a Quba split-test anchor. The itinerary records Medina and Hudaybiyyah as its stops. |
| **محاولة أبي بكر الخروج** | Mecca → Bark al-Ghimad → Mecca, with two deliberately undrawn legs and an unlocated stop. |

## Public display and evidence

1. Open the public map, then turn on **طبقة المسارات**. Look for the dotted route lines and the warning **مسار تصوري للتوضيح، وليس طريقًا تاريخيًا موثقًا**. Toggle the layer off and on to compare it with the region outlines.
2. Open **تصفح المسارات → هجرة النبي ﷺ → إظهار المسار على الخريطة**. Follow the four stop links, the character, and the linked Hijrah event. Open **استشهادات المرحلة المشتركة** for the geometry source and **استشهادات استخدام المرحلة المشتركة** for the historical evidence attached to that use.
3. Open **هجرة أبي بكر** and expand **استشهادات مشاركة الشخصية**. It links to Bukhari 3905. Check that the two shared legs appear in both journeys and the itineraries have different endpoints.
4. Open **مسير النبي ﷺ إلى الحديبية** and follow the entry under **روايات المسار**. Both records show the illustrative warning. In **محاولة أبي بكر الخروج**, verify the two gap messages and the unlocated Bark al-Ghimad detail.
5. Open **الأقاليم والفترة** and select **العهد النبوي** with **هجري**. At year **1** the route layer shows the two Hijrah itineraries. At year **6** it shows Hudaybiyyah and its variant. The undated journey stays in the route directory’s separate undated group.

## Draw and edit a new test leg

1. In admin, open **السجلات → المسارات → إضافة مسار**. Give the record a test title, select a character, and enter journey context. Choose **مسار تصوري** under **تفسير المسار** and enter a research note in Arabic. Keep the record in working preview for this exercise.
2. Choose **إضافة مرحلة**. Set **بداية المرحلة** to **مكة** and **نهاية المرحلة** to **غار ثور**. Set **حالة الرسم** to **مرحلة مرسومة يدويًا**. Use **إضافة رأس بالإحداثيات** three times and enter longitude then latitude: `39.8262, 21.4225`, `39.8323, 21.4085`, `39.850039, 21.376819`.
3. Choose **ملاءمة المسار في الخريطة**, then **إضافة وتحريك الرؤوس على الخريطة**. Drag the middle handle. Click the map to append a new vertex. Use **تراجع عن تعديل المسار** to remove the append, then **إعادة تعديل المسار** to restore it. Undo the append again to restore the end point.
4. Choose **العودة إلى محرر المسار**. Under an interior vertex, choose **تحديد موضع الرأس على الخريطة** to move just that vertex. A keyboard alternative is to pan with the arrow keys and choose **استخدام مركز الخريطة للمسار**. In the vertex list, try **تقديم**, **تأخير**, and **إزالة**, then undo each trial. Use the point capture menu to snap the first vertex to the cited Mecca point. Close the route editor and confirm that you want to discard the unstaged test record.

## Split, merge, reverse, and branch

1. Open **مسير الحديبية — بديل تصوري للاختبار** in admin. Under **التقاط إحداثيات موقع أو تقسيم المرحلة**, select **الرأس 2** and **قباء**, then choose **تقسيم المرحلة عند هذا الموقع**. Two legs should appear. This Quba point is a geometry test anchor.
2. Undo the split, redo it, select the first leg under **تحرير مرحلة**, and click **دمج مع المرحلة التالية**. The two drawn legs must meet at the same point and use compatible settings.
3. Use **عكس اتجاه الرحلة** to reverse the whole itinerary and its vertices. Undo it. On the Prophet’s three-leg Hijrah, try **تقديم المرحلة**, **تأخير المرحلة**, or **عكس المرحلة**. A disconnected order should fail validation when staged. Undo those changes.
4. From the Hudaybiyyah primary route choose **إنشاء رواية بديلة**. The editor copies the itinerary into a separate record with a disputed default. Set **تفسير المسار** and route confidence to illustrative for a synthetic variation. Add a note and retain the historical participation and event evidence. Close the unsaved test variant.

## Shared legs

1. Open Abu Bakr’s Hijrah and choose leg 1 under **تحرير مرحلة**. Choose **تحرير أصل المرحلة المشتركة**. Change **خط طول الرأس 2** from `39.8323` to `39.8333`.
2. Choose **إضافة المسار إلى مراجعة التغييرات**. The affected list should name both Hijrah journeys. Click **حفظ المسودة** and dismiss the confirmation to verify that cancelling leaves the saved draft intact. Use **تجاهل التعديلات** to clear the staged test. To test accepting the shared edit, use the save and review steps below.
3. Reopen Abu Bakr’s first leg and choose **فصل المرحلة إلى نسخة مستقلة**. The editor shows the original ID and revision. Move a middle vertex in the fork and compare with the Prophet’s shared trace. Undo or discard this test.
4. In an unsaved route, expand **إضافة مرحلة مشتركة**, select **مكة إلى ثور**, and try **ربط بنفس الاتجاه**. Remove that trial and try **ربط بالاتجاه العكسي** to see the endpoints reverse. For the opposite operation, a drawn independent leg offers **إتاحة هذه المرحلة لإعادة الاستخدام**.

## GeoJSON, gaps, and validation

1. Export the Hudaybiyyah variant with **تنزيل هندسة GeoJSON**. The downloaded file is a WGS 84 `LineString`. Export the Prophet’s Hijrah to see a `MultiLineString` with three parts. These files contain geometry only. Route status, citations, and gaps are in the full dataset JSON.
2. In a new test draft set the interpretation to illustrative, open **استيراد GeoJSON**, and upload the single-leg variant file. Choose **المدينة المنورة** and **الحديبية** for the part’s endpoints and click **إضافة الأجزاء بالترتيب المعروض**. Verify vertex 2 is `39.617222, 24.439167`. Repeat with the Hijrah file to assign each of its three ordered endpoint pairs.
3. Use Abu Bakr’s interrupted departure to inspect a connected itinerary of named stops with undrawn legs. For a typed validation test, displace the first vertex of your imported trace by a full degree or make two consecutive vertices identical, then try to stage it. Undo the invalid edit. An imported file with latitude `91` or a non-WGS-84 CRS should be rejected at upload.
4. For a same-stop loop test, build a test leg with the same named start and end, and place two different interior vertices before returning to the exact start coordinate. For a duplicate test, add that same leg again and check the duplicate warning. In a land test leg, move an interior vertex into the open Red Sea and check the approximate modern-ocean advisory. Undo or discard these trial edits.

## Save, approve, and publish

1. Use the Hudaybiyyah alternative for a publication test. Append a test suffix to its title and change an interior vertex other than vertex 2. Keep the geometry citation and the illustrative note. Click **إضافة المسار إلى مراجعة التغييرات**.
2. Compare **معاينة العمل**, **المسودة المحفوظة**, and **معاينة المنشور**. Click **حفظ المسودة**. The edit now appears in saved preview. The public map and published preview still show the older line and title.
3. Reopen the route editor. Expand **اعتماد المراجعة التصورية المحفوظة** under the route, fill **اسم المراجع** and **ملاحظات المراجعة**, and choose **إضافة اعتماد هذه المراجعة**. Save the approval. Repeat under the changed drawn leg or shared original. Approvals apply to the exact saved revision. A later edit can require another approval.
4. In **التغييرات**, choose **نشر المسودة** when enabled. Refresh the public map and compare the title and line. To undo the test publication, choose **استعادة النشر السابق** and refresh the public map again. The test draft remains saved, so inspect it before publishing again. Use the backup restore procedure when you need both snapshots and the history as they were before a test.

## Backup and recovery

The route-specific backup is under `%LOCALAPPDATA%\Historical Map Studio\backups\workspace-r51-before-route-qa-2026-11-30T10-01-06-932Z\.studio-data`. Its adjacent SHA-256 manifest covers all 52 files. To restore the atlas to its pre-route state, stop the editor, rename the current `.studio-data` to a dated sibling, and copy the route-specific backup directory into the original path as a unit. Compare every file with the adjacent SHA-256 manifest before reopening. Expect workspace **51**, saved draft **50**, and published snapshot **51**. The older, pre-atlas backup remains available separately.

[Live release record](../.tools/phase09-route-acceptance/live-release.json) · [Rehearsal checks](../.tools/phase09-route-acceptance/browser-rehearsal.json) · [Live browser checks](../.tools/phase09-route-acceptance/browser-live.json)
