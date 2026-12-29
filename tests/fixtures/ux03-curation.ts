import { upgradeSnapshot } from "../../src/domain/data-transfer";
import { homeCurationCollection, type HomeCuration } from "../../src/domain/home-curation-schema";
import type { StudioDataset, StudioRecord } from "../../src/domain/studio-data";
import { mapOnlySeed } from "./map-only-seed";

export const time = "2026-12-29T00:00:00.000Z";
export function testRecord(id: string) {
  return { id, schemaVersion: 1, revision: 1, createdAt: time, updatedAt: time, editorialStatus: "draft" } as const;
}
export const testCitation = "ux03-test-locator";
const testSource = "ux03-test-source";

export function curationFixture(version: 6 | 7 = 7): StudioDataset {
  const dataset = upgradeSnapshot(mapOnlySeed, version);
  const rows = dataset.collections;
  rows.sources.push({ ...testRecord(testSource), kind: "dataset", title: { ar: "مصدر للاختبار فقط" }, authors: [],
    rights: "Synthetic fixture", edition: "Scenario 1" });
  rows.citations.push({ ...testRecord(testCitation), sourceId: testSource, claim: { ar: "ادعاء اصطناعي للتحقق" },
    locator: { kind: "section", value: "Fixture A / 1" } });
  rows.characters.push(...["subject", "father", "grandfather", "great", "rival"].map((name, index) => ({
    ...testRecord(`ux03-${name}`), name: { ar: ["الشخصية المختارة", "الأب في سجل الاختبار", "الجدّ في سجل الاختبار",
      "الجدّ الأكبر في سجل الاختبار", "مرشّح آخر"][index] }, aliases: index ? [] : [{ ar: "باحث الأطلس" }], color: "#14635a", citationIds: [testCitation],
  })));
  rows["relationship-claims"]?.push(...[["father", "subject"], ["grandfather", "father"], ["great", "grandfather"]].map(([father, child]) => ({
    ...testRecord(`ux03-relation-${child}`), kind: "parentage" as const, parentRole: "father" as const,
    confidence: "documented" as const, fromPersonId: `ux03-${father}`, toPersonId: `ux03-${child}`, citationIds: [testCitation],
  })));
  const media: StudioRecord<"media"> = { ...testRecord("ux03-image"), kind: "image", title: { ar: "صورة اختبار مرخّصة" },
    url: "https://images.example.org/ux03-fixture.png", sourceId: testSource, rights: "Synthetic fixture",
    attribution: "صورة اختبار", restrictions: "Test use only", citationIds: [testCitation], allowPublicLink: true };
  rows.media.push({ ...media, id: "ux03-private-media", url: "https://private.example.org/ux03.png", allowPublicLink: false });
  if (version === 7) {
    rows.media.push({ ...media, schemaVersion: 2, homeUse: { embed: true, crop: false, offline: false, citationIds: [testCitation] } });
    rows[homeCurationCollection]?.push(curationRecord());
  }
  return dataset;
}

export function curationRecord(): HomeCuration {
  return { id: "atlas-home", schemaVersion: 1, revision: 1, createdAt: time, updatedAt: time, items: [{
    id: "ux03-test-path", kind: "path", title: { ar: "مسار استكشاف للاختبار" }, description: { ar: "مختارات لاختبار أطلس الاستكشاف." },
    visual: { kind: "icon", key: "compass" },
    steps: [{ id: "ux03-start", target: { collection: "characters", id: "ux03-subject" }, introduction: { ar: "افتح سجل الشخصية." } },
      { id: "ux03-end", target: { collection: "characters", id: "ux03-father" }, introduction: { ar: "تابع إلى السجل المرتبط." } }],
  }, { id: "ux03-featured", kind: "record", target: { collection: "characters", id: "ux03-subject" },
    visual: { kind: "media", mediaId: "ux03-image", alt: { ar: "صورة اصطناعية لاختبار العرض" }, fallbackIcon: "user" } }] };
}
