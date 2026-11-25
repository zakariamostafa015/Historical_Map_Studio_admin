# Studio admin guide

## Create or edit a location

1. Open `/admin`, choose **السجلات**, then **المواقع**. Select **إضافة موقع** or open an existing record. Enter the name and feature category.
2. Under **البحث عن مرجع حديث**, search by Arabic or English name or alias. Select a result to center the map and read its coordinates, source, and limitations. Choose **اعتماد كنقطة مرجعية حديثة** to attach it to the record. On compact screens, use **عرض معاينة الخريطة** and **العودة إلى محرر الموقع** to inspect the map while editing.
3. For a manually sourced reference, enable **حفظ مرجع حديث** and enter its name and coordinates. For a historical point, choose **نقطة** under **الموضع التاريخي**. Enter longitude and latitude in the labeled fields, or choose **تحديد على الخريطة**. Click or tap to place a pin, drag it to adjust the point, or pan with the arrow keys and use the map center. Add coordinate provenance and an accuracy label. Leave the historical geometry unknown when its position is unresolved.
4. To record an area, select **مضلع** or open **مساحة عدم اليقين**. Enter closed GeoJSON or draw vertices on the map and select **إغلاق المضلع**. Use a radius in meters to express uncertainty around a historical point. Add citations, aliases, period, notes, and links to existing media as needed.
5. Choose **مراجعة وحفظ الموقع** for the workspace diff. Save the draft in the local editor or download the JSON proposal in a deployed preview. Use **مواقع متشابهة** to compare duplicate candidates and inspect their links before deciding how to resolve them.

## Offline catalog

Search runs locally with no external geocoding requests or account. It returns up to 25 results by default. The bundled records cover Mecca, Medina, Mount Thawr, Cave of Thawr, and Quba Mosque. Names can match an Arabic or English alias. The results are present-day geographic references with source-specific uncertainty.

| Reference | Source and interpretation |
| --- | --- |
| Mecca | Modern city point. The source supplies no surveyed accuracy. [GeoNames 104515](https://www.geonames.org/104515/makkah.html) |
| Medina | Modern city point. The source supplies no surveyed accuracy. [GeoNames 109223](https://www.geonames.org/109223/madinah.html) |
| Mount Thawr | Gazetteer mountain point, stored independently of the cave. [GeoNames 410112](https://www.geonames.org/410112/jabal-thawr.html) |
| Cave of Thawr | Approximate point, about 40 m from the mapped cave entrance. Discover Makkah identifies the cave on the north side of the summit. [Wikidata Q6025084](https://www.wikidata.org/wiki/Q6025084) · [OpenStreetMap cave entrance](https://www.openstreetmap.org/node/4394613601) · [Discover Makkah](https://www.discovermakkah.sa/en/places-worth-visiting/stories-from-the-heart-of-mecca/mount-and-cave-thawr) |
| Quba Mosque | Approximate modern mosque point. The coordinate statement has no source reference, and Awqaf confirms the site's identity. [Wikidata Q276569](https://www.wikidata.org/wiki/Q276569) · [Saudi General Authority for Awqaf](https://awqaf.gov.sa/en/endowment-models/quba-mosque) |

Catalog data is attributed under [GeoNames CC BY](https://www.geonames.org/export/) and [Wikidata CC0](https://www.wikidata.org/wiki/Wikidata:Licensing). To add a record, review its identity, stable source identifier, coordinates and license, then append an entry to the offline catalog. Preserve feature distinctions and document any discrepancy in its uncertainty note. The offline catalog and canonical historical collections have separate sources and update cycles.

## Location map styles

1. Open **الأنماط → أنماط المواقع** and choose **الافتراضي لجميع المواقع** or a category under **نطاق النمط**.
2. Edit **العلامة** or **تسمية الموقع**. Use **استخدام الموروث** to reset one field. Use **إزالة تجاوزات المظهر** to reset the selected style scope.
3. To style a single place, open its location editor and expand **مظهر هذا الموقع**. Enter historical geometry to see its position and label on the map. On narrow screens select **عرض معاينة الخريطة** to compare the working, saved, and published views.
4. Review and save the draft, then choose **نشر المسودة**. Refresh the public map to see the change. To restore the preceding publication, open Changes and choose **استعادة النشر السابق للمواقع** when the latest publication is an eligible location release.

## Historical regions

Open **السجلات → الأقاليم** to create or edit a region. Record the source validity, confidence, and name evidence. Add a label anchor for an area with unresolved boundaries. When geometry is supported, add and close the rings, then attach a citation that supports the boundary and its period.

Use **إضافة نسخة لفترة أخرى** for another interpretation and **استعادة نسخة سابقة من الإقليم** to preview and restore one record from a saved draft. Save and publish through Changes. [Phase 07 walkthrough](phase-guide.md#phase-07--edit-and-explore-historical-regions)
