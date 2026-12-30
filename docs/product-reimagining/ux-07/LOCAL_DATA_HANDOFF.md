# UX-07 · Local data on port 3000

The local editor is running at [127.0.0.1:3000](http://127.0.0.1:3000/). Use that host for the editor because Studio checks the exact loopback origin. The earlier review catalog on port 4233 is a separate Dataset v7 workspace. The owner’s `.studio-data` workspace currently serves Dataset v1.

## Saved in the owner’s workspace

The owner requested that the historical additions reach their local data. A same-version additive preview found no conflicting IDs or duplicate siege event, and the service accepted 11 creates in one revision-checked operation. The original Draft revision 55 moved to 59. All pre-existing draft records compared equal after excluding the new IDs. The Published snapshot’s revision 58 and dataset compared equal before and after the edit.

The additions are the existing sourced person al-Ḥasan, the siege event, three participant links, the location association, the al-Ṭabarī source entry and four citation entries. They include `ux07-uthman-siege-ali` and `ux07-uthman-siege-hasan`. In [local Studio](http://127.0.0.1:3000/admin), choose **السجلات** → **الأحداث**, search **حصار عثمان**, and open **معاينة مقارنة الشخصيات** in the saved draft. [Historical evidence](RESEARCH_BASELINE.md)

The exact pre-edit snapshot responses are stored in the ignored `.tools/ux-07/canonical-3000-backup-r58/` folder. The existing editor assigned record revisions. The preview packet was tied to the previous workspace revision and should be rebuilt for a new write.

## Remaining version and publication decisions

The version 1 schema supports the siege additions. Relationship claims and Home curation require the newer contract. The server accepted a dry-run Dataset v6 activation with zero historical record changes. An in-memory rehearsal then built a Dataset v7 candidate with the same records and validated a tree supplement containing Ruqayya, Ibn Hishām’s edition, two citations and four relationship claims. The supplement has a review hold on the label of the stable `prophet-muhammad` identity. It uses the existing person key and would preserve the local label. The supplement is a preview awaiting review.

To proceed with an authorized upgrade, take a complete stopped-editor backup of `.studio-data`, confirm the exact draft revision and resolve the identity hold. Apply the reviewed v6 staging step followed by a separate empty v7 activation before adding the selected claims or curation. The current server rejects direct v1-to-v7 activation. The public Atlas reads Published, so exposing the draft through the client still requires the existing review and an explicit local publication decision.
