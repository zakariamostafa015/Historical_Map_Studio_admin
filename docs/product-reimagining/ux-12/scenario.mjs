import assert from "node:assert/strict";

// Shared UX-12 scenario against a disposable local editor origin seeded
// from the canonical dataset in data/. One claim per period loses its
// summary evidence in the draft (the unsupported change); the correction
// restores exactly that evidence. Nothing here is historical data and
// no canonical record changes: every edit is an audit-workflow probe
// inside the disposable store.
export const periodClaims = [
  { period: "meccan", eventId: "event-first-revelation" },
  { period: "medinan", eventId: "event-battle-of-badr" },
  { period: "abu-bakr", eventId: "event-saqifa" },
  { period: "umar", eventId: "event-yarmuk" },
  { period: "uthman", eventId: "event-alexandria-accounts" },
  { period: "ali", eventId: "event-ali-death" },
];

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
const upsert = (collection, record) => ({
  kind: "upsert", collection, id: record.id, expectedRevision: record.revision, record,
});

export async function seedPeriodClaims(origin) {
  const { snapshot, mutate } = studioApi(origin);
  const initial = await snapshot("draft");
  assert.equal(initial.writable, true);
  assert.equal(initial.workspaceRevision, 0, "Use a fresh disposable editor.");
  const originals = periodClaims.map(({ period, eventId }) => {
    const event = byId(initial.dataset, "events", eventId);
    assert.ok(event, eventId);
    assert.ok(event.summaryCitationIds.length > 0, eventId);
    return { period, eventId, summaryCitationIds: event.summaryCitationIds, title: event.title.ar };
  });
  const saved = await mutate({ operation: "edit", baseRevision: 0, changes: originals.map(row => {
    const event = byId(initial.dataset, "events", row.eventId);
    return upsert("events", { ...event, summaryCitationIds: [] });
  }) });
  return { initial, saved, originals };
}

/** Restore one period claim's evidence; returns the new workspace state. */
export async function correctClaim(origin, baseRevision, original) {
  const { snapshot, mutate } = studioApi(origin);
  const draft = await snapshot("draft");
  const event = byId(draft.dataset, "events", original.eventId);
  return mutate({ operation: "edit", baseRevision, changes: [
    upsert("events", { ...event, summaryCitationIds: original.summaryCitationIds }),
  ] });
}
