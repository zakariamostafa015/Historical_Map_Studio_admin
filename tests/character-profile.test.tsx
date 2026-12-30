import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { translateLegacyBiography } from "../scripts/legacy-biography";
import { projectCharacter } from "../src/domain/character-profile";
import { parseDatasetJson, previewImport, serializeDataset, upgradeSnapshot } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { recordDependencies } from "../src/domain/dataset-maintenance";
import { v1DatasetSchema, v2DatasetSchema, type StudioRecord } from "../src/domain/studio-data";
import { evidenceUses, relinkCitation } from "../src/domain/workbench";
import { createPublishedReader } from "../src/services/studio/published-reader";
import type { StudioOperation } from "../src/services/studio/protocol";
import { legacyV1Dataset } from "./fixtures/legacy-dataset";
import { StudioWorkspace } from "../src/services/studio/workspace";
import { CharacterProfileView } from "../src/shared/character-profile";

const citation = legacyV1Dataset.collections.citations[0];
const name = "شخصية تجريبية للملف";
const at = "2026-12-13T12:00:00.000Z";
const person: StudioRecord<"characters"> = { id: "int-03-person", schemaVersion: 1, revision: 1,
  createdAt: at, updatedAt: at, editorialStatus: "published", name: { ar: name, en: "Profile fixture" },
  color: "#50776a", aliases: [{ ar: "لقب تجريبي" }], biography: { ar: "نبذة سابقة", en: "Plain fallback" },
  biographyCitationIds: [citation.id], citationIds: [citation.id] };
const fixture = structuredClone(legacyV1Dataset);
fixture.collections.characters.push(person);
const profile: NonNullable<typeof person.profile> = {
  biography: { ar: [
    { id: "fixture-heading", kind: "heading", level: 1, content: [{ kind: "text", text: "عنوان السيرة" }] },
    { id: "fixture-paragraph", kind: "paragraph", content: [
      { kind: "text", text: "نصٌّ <img src=x> ", bold: true, italic: true },
      { kind: "citation", citationIds: [citation.id] },
      { kind: "text", text: "رابط", href: "https://example.test/biography" },
    ] },
    { id: "fixture-list", kind: "list", ordered: true, items: [[{ kind: "text", text: "بند" }, { kind: "citation", citationIds: [citation.id] }]] },
    { id: "fixture-quote", kind: "quote", paragraphs: [[{ kind: "text", text: "اقتباس" }, { kind: "citation", citationIds: [citation.id] }]] },
  ] },
  birth: { date: { kind: "point", calendar: "hijri", date: { precision: "year", year: -2 }, certainty: "approximate",
    originalText: "نحو عامين قبل الهجرة في المثال" }, citationIds: [citation.id] },
};

function withProfile(value = profile) {
  const dataset = upgradeSnapshot(fixture, 3);
  dataset.collections.characters = dataset.collections.characters.map(row =>
    row.id === person.id ? { ...row, profile: structuredClone(value) } : row);
  return dataset;
}

test("v3 keeps old documents readable and protects ordered, language-specific profile content", async () => {
  const v2 = upgradeSnapshot(fixture);
  const v3 = withProfile();
  assert.ok(v1DatasetSchema.safeParse(fixture).success && v2DatasetSchema.safeParse(v2).success);
  assert.ok(!v1DatasetSchema.safeParse({ ...v3, schemaVersion: 1 }).success);
  assert.ok(!v2DatasetSchema.safeParse({ ...v3, schemaVersion: 2 }).success);
  const roundTrip = parseDatasetJson(serializeDataset(v3));
  assert.ok(roundTrip.ok && roundTrip.data.schemaVersion === 3);
  assert.equal(serializeDataset(roundTrip.data), serializeDataset(v3));
  const imported = previewImport(v3, { ...v2, collections: { ...v2.collections, characters: [] } });
  assert.ok(imported.ok && imported.data.schemaVersion === 3 && imported.diff.length === 0);
  const read = createPublishedReader(async () => Response.json({ dataset: v3, kind: "published", revision: 2 }));
  const published = await read.readPublished();
  const projection = projectCharacter(published.dataset, person.id);
  assert.ok(projection && !projection.stays.length && !projection.events.length);
  assert.equal(projection.person.profile?.birth?.date.calendar, "hijri");
  const html = renderToStaticMarkup(<CharacterProfileView profile={projection} dataset={published.dataset} />);
  assert.match(html, /<h4>عنوان السيرة<\/h4>|<h4>عنوان السيرة/);
  assert.match(html, /<em><strong>نصٌّ &lt;img src=x&gt;/);
  assert.match(html, /Plain fallback/);
  assert.match(html, /<ol>/);
  assert.match(html, /<blockquote>/);
  assert.match(html, /https:\/\/example.test\/biography/);
  assert.doesNotMatch(html, /<img/);
  const legacy = projectCharacter(v2, person.id);
  assert.ok(legacy);
  assert.match(renderToStaticMarkup(<CharacterProfileView profile={legacy} dataset={v2} />), /نبذة سابقة/);
});

test("profile validation rejects unsafe and dangling input, and citation replacement targets exact uses", () => {
  const dataset = withProfile();
  const record = dataset.collections.characters.find(row => row.id === person.id)!;
  const rows = record.profile?.biography?.ar;
  assert.ok(rows?.[1].kind === "paragraph");
  rows[1].content.push({ kind: "text", text: "رابط", href: "javascript:alert(1)" },
    { kind: "citation", citationIds: ["missing-citation"] });
  const invalid = validateDataset(dataset);
  assert.ok(!invalid.ok && invalid.issues.some(issue => issue.code === "unsafe_link") &&
    invalid.issues.some(issue => issue.code === "missing_reference" && issue.path.join("/") === "profile/biography/ar/1/content/4/citationIds/0"));
  const fresh = withProfile();
  const uses = evidenceUses(fresh, "citations", new Set([citation.id])).get(citation.id) ?? [];
  const paragraph = uses.find(use => use.id === person.id && use.path.join("/") === "profile/biography/ar/1/content/1/citationIds");
  assert.ok(paragraph);
  assert.ok(recordDependencies(fresh, "citations", citation.id).some(use => use.id === person.id));
  const replacement = fresh.collections.citations[1].id;
  relinkCitation(fresh, citation.id, replacement, [paragraph]);
  assert.deepEqual(evidenceUses(fresh, "citations", new Set([replacement])).get(replacement)?.find(use =>
    use.id === person.id && use.path.includes("content"))?.path, paragraph.path);
  assert.ok(evidenceUses(fresh, "citations", new Set([citation.id])).get(citation.id)?.some(use =>
    use.id === person.id && use.path.join("/") === "profile/birth/citationIds"));
});

test("Explorer conversion preserves exact Arabic and repeated anchors and holds unsupported or unmapped sources", () => {
  const anchor = { type: "sourceReference", attrs: { sourceId: "legacy-book" } };
  const raw = { type: "doc", content: [{ type: "paragraph", content: [
    { type: "text", text: "قيلَ ", marks: [{ type: "bold" }] }, anchor,
    { type: "text", text: "  كما ورد." }, anchor,
  ] }] };
  const translated = translateLegacyBiography(raw, ({ path }) => [path.endsWith("/1") ? "claim-one" : "claim-two"]);
  assert.deepEqual(translated.findings, []);
  assert.deepEqual(translated.blocks, [{ id: "legacy-block-1", kind: "paragraph", content: [
    { kind: "text", text: "قيلَ ", bold: true }, { kind: "citation", citationIds: ["claim-one"] },
    { kind: "text", text: "  كما ورد." }, { kind: "citation", citationIds: ["claim-two"] },
  ] }]);
  assert.equal(translateLegacyBiography(raw, () => undefined).findings.length, 2);
  const held = translateLegacyBiography({ type: "doc", content: [...raw.content, { type: "table" }] }, () => ["claim-one"]);
  assert.equal(held.blocks, undefined);
  assert.equal(held.findings[0].path, "/biography/content/1");
});

test("v3 profiles require exact approved evidence, publish separately and restore the older public version", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-int03-profile-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = new StudioWorkspace(root, upgradeSnapshot(fixture), { now: () => at });
  const baseRevision = async () => (await workspace.read("draft")).workspaceRevision;
  async function edit(value: NonNullable<typeof person.profile>) {
    const current = (await workspace.read("draft")).dataset.collections.characters.find(row => row.id === person.id)!;
    const result = await workspace.run({ operation: "edit", baseRevision: await baseRevision(), changes: [
      { collection: "characters", id: person.id, kind: "upsert", record: { ...current, profile: value }, expectedRevision: current.revision },
    ] });
    assert.ok("dataset" in result);
    return result.dataset.collections.characters.find(row => row.id === person.id)!.revision;
  }
  async function review(decision: Extract<StudioOperation, { operation: "review" }>["decision"], revision: number) {
    return workspace.run({ operation: "review", baseRevision: await baseRevision(), decision, reviewer: "مراجع الاختبار",
      targets: [{ kind: "upsert", collection: "characters", id: person.id, revision }], notes: "قرار تجريبي",
      ...(decision === "approve" && { checklistConfirmed: true }),
    });
  }
  await assert.rejects(edit(profile), { code: "profile_requires_v3" });
  const upgrade = upgradeSnapshot(fixture, 3);
  const preview = await workspace.run({ operation: "preview-import", baseRevision: 0, dataset: upgrade });
  assert.ok("fingerprint" in preview && preview.toVersion === 3 && preview.diff.length === 0);
  await assert.rejects(workspace.run({ operation: "apply-import", baseRevision: 0, dataset: upgrade, fingerprint: "a".repeat(64) }),
    { code: "stale_preview" });
  await workspace.run({ operation: "apply-import", baseRevision: 0, dataset: upgrade, fingerprint: preview.fingerprint });
  const unsupported = await edit({ biography: { ar: [{ id: "no-evidence", kind: "paragraph", content: [{ kind: "text", text: "بلا دليل" }] }] } });
  await review("submit", unsupported);
  await assert.rejects(review("approve", unsupported), { code: "invalid_review_evidence" });
  await review("reject", unsupported);
  const supported = await edit(profile);
  await assert.rejects(review("approve", unsupported), { code: "stale_record" });
  await review("submit", supported);
  await review("approve", supported);
  assert.equal((await workspace.read("published")).dataset.schemaVersion, 2);
  await workspace.run({ operation: "publish", baseRevision: await baseRevision() });
  const visible = (await workspace.read("published")).dataset;
  assert.equal(visible.schemaVersion, 3);
  assert.deepEqual(projectCharacter(visible, person.id)?.person.profile, profile);
  await workspace.run({ operation: "rollback-publication", baseRevision: await baseRevision(), publishedRevision: 0 });
  assert.equal((await workspace.read("published")).dataset.schemaVersion, 2);
  assert.equal((await workspace.read("draft")).dataset.schemaVersion, 3);
});
