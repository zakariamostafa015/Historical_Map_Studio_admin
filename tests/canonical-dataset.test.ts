import assert from "node:assert/strict";
import { test } from "node:test";
import { validateDataset } from "../src/domain/data-validation";
import { canonicalJson } from "../src/domain/data-transfer";
import { publicDataset } from "../src/services/studio/public-dataset";
import { studioSeed } from "../src/services/studio/seed";

// Owner-directed 2027-01-02: old dataset wiped; rebuilt year by year from
// the Prophet's birth to his death, 3 sources only (Ibn Hisham primary
// expanded, al-Raheeq concise, Ibn Kathir supplementary).
const dataset = studioSeed;
const rows = dataset.collections;

test("seera dataset: birth to death, 3 historical sources, cited everywhere", () => {
  assert.equal(dataset.schemaVersion, 7);
  const books = rows.sources.filter(s => s.kind === "book").map(s => s.id).sort();
  assert.deepEqual(books, ["source-ibn-hisham", "source-ibn-kathir", "source-raheeq"]);
  assert.ok(rows.events.some(e => e.id === "event-birth"));
  assert.ok(rows.events.some(e => e.id === "event-prophet-death"));
  for (const e of rows.events) {
    assert.ok(e.citationIds.length > 0, e.id);
    const texts = e.readings?.sourceTexts ?? [];
    assert.equal(texts[0]?.sourceId, "source-ibn-hisham", e.id);
    assert.ok((texts[0]?.text.length ?? 0) >= 300, `${e.id} Ibn Hisham detail`);
    const raheeq = texts.find(t => t.sourceId === "source-raheeq");
    assert.ok((raheeq?.text.length ?? 0) >= 180, `${e.id} Raheeq details`);
    assert.ok((texts[0]?.text.length ?? 0) > (raheeq?.text.length ?? 0), e.id);
  }
  for (const p of rows.locations) {
    assert.ok(p.citationIds.length > 0, p.id);
    assert.ok(p.featureType, p.id);
  }
});

test("traveler accuracy: order-givers do not move", () => {
  const parts = rows["event-participants"];
  const abyssinia = parts.filter(p => p.eventId === "event-abyssinia-1");
  assert.ok(!abyssinia.some(p => p.personId === "prophet-muhammad" && p.role === "traveler"));
  assert.ok(abyssinia.some(p => p.personId === "jafar-ibn-abi-talib" && p.role === "traveler"));
  const mutah = parts.filter(p => p.eventId === "event-mutah");
  assert.ok(!mutah.some(p => p.personId === "prophet-muhammad" && p.role === "traveler"));
});

test("canonical dataset preserves the v7 contract and safe v6 read projection", () => {
  for (const capability of [6, 7]) {
    const projected = publicDataset(dataset, capability);
    assert.equal(projected.schemaVersion, capability);
    const checked = validateDataset(JSON.parse(canonicalJson(projected)));
    assert.equal(checked.ok, true);
    if (checked.ok) assert.equal(canonicalJson(checked.data), canonicalJson(projected));
  }
});
