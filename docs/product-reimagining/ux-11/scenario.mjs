import assert from "node:assert/strict";

// Shared UX-11 scenario against a disposable local editor origin seeded
// from the canonical dataset in data/. The mixed draft spans periods:
// a disputed Rashidun event with its summary evidence removed (the
// unsupported change), the prophetic-era Badr event with its media
// removed, a late-Rashidun siege title, and a cited source whose
// last-checked date is out of date. Nothing here is historical data;
// every edit is a review-workflow probe inside the disposable store.
export const disputedEventId = "event-yarmuk";
export const mediaEventId = "event-battle-of-badr";
export const lateEventId = "event-uthman-siege";

export function studioApi(origin) {
  const endpoint = origin + "/api/studio-data";
  async function snapshot(kind) {
    const response = await fetch(endpoint + "?snapshot=" + kind + "&acceptDataset=7");
    assert.equal(response.status, 200, await response.clone().text());
    return response.json();
  }
  async function mutate(command, expected = 200) {
    const response = await fetch(endpoint, {
      method: "POST", headers: { origin, "content-type": "application/json",
        "X-Studio-Writer-Dataset": "7" },
      body: JSON.stringify(command),
    });
    assert.equal(response.status, expected, await response.clone().text());
    return response.json();
  }
  return { snapshot, mutate };
}

const byId = (dataset, collection, id) =>
  dataset.collections[collection].find(record => record.id === id);

export async function seedMixedDraft(origin) {
  const { snapshot, mutate } = studioApi(origin);
  const initial = await snapshot("draft");
  assert.equal(initial.writable, true);
  assert.equal(initial.workspaceRevision, 0, "Use a fresh disposable editor.");
  const dataset = initial.dataset;
  const disputed = byId(dataset, "events", disputedEventId);
  assert.equal(disputed.confidence, "disputed");
  assert.ok(disputed.summaryCitationIds.length > 0);
  const mediaEvent = byId(dataset, "events", mediaEventId);
  assert.deepEqual(mediaEvent.mediaIds, ["media-badr-modern"]);
  const late = byId(dataset, "events", lateEventId);
  const citedSourceIds = new Set(dataset.collections.citations.map(row => row.sourceId));
  const source = dataset.collections.sources.find(row => citedSourceIds.has(row.id));
  assert.ok(source);
  const upsert = (collection, record) => ({
    kind: "upsert", collection, id: record.id, expectedRevision: record.revision, record,
  });
  const saved = await mutate({ operation: "edit", baseRevision: 0, changes: [
    upsert("events", { ...disputed,
      title: { ...disputed.title, ar: disputed.title.ar + " · صياغة قيد المراجعة" },
      summaryCitationIds: [] }),
    upsert("events", { ...mediaEvent, mediaIds: [] }),
    upsert("events", { ...late,
      title: { ...late.title, ar: late.title.ar + " · صياغة قيد المراجعة" } }),
    upsert("sources", { ...source, lastCheckedAt: "2019-01-01T00:00:00.000Z" }),
  ] });
  return { initial, saved, sourceId: source.id,
    disputedTitle: disputed.title.ar, lateTitle: late.title.ar };
}

export function safeImportDataset(dataset) {
  const incoming = structuredClone(dataset);
  const template = incoming.collections.sources[0];
  incoming.collections.sources.push({ ...template, id: "source-ux11-import-probe",
    title: { ar: "مصدر فحص الاستيراد", en: "Import probe source" } });
  return incoming;
}

export function conflictingImportDataset(dataset) {
  const incoming = structuredClone(dataset);
  incoming.collections.events[0] = { ...incoming.collections.events[0],
    title: { ...incoming.collections.events[0].title, ar: "عنوان متعارض" } };
  return incoming;
}
