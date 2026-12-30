import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { projectComparison } = require(resolve(".tools/tests/src/domain/character-comparison.js"));
const { historicalDateText, roleLabels } = require(resolve(".tools/tests/src/domain/history-presentation.js"));
const load = async path => JSON.parse(await readFile(resolve(path), "utf8"));
const input = await load("docs/product-reimagining/ux-04/data/atlas-demo-v7.json");
const biographies = await load("docs/product-reimagining/ux-05/data/biography-additions.json");
for (const person of input.collections.characters) {
  const update = biographies.people.find(item => item.id === person.id);
  if (update) person.aliases.push(...update.aliases);
}
const checked = validateDataset(input);
if (!checked.ok) throw new Error("The comparison proposal requires a valid historical development snapshot.");
const dataset = checked.data;
const rows = dataset.collections;
const citations = new Map(rows.citations.map(citation => [citation.id, citation]));
const sources = new Map(rows.sources.map(source => [source.id, source.title.ar]));
const exact = ids => ids.flatMap(id => {
  const row = citations.get(id);
  return row ? [{ id, title: sources.get(row.sourceId), locator: row.locator.value, claim: row.claim.ar }] : [];
});
const people = rows.characters.map(({ id, name, aliases, color }) => ({ id, name: name.ar, color, aliases: aliases.flatMap(alias => [alias.ar, alias.en].filter(Boolean)) }));
const label = { ...roleLabels, associated: "مرتبط بالحدث", leader: "قائد", participant: "مشارك",
  support: "مساندة", negotiator: "مفاوض", subject: "موضوع الحدث" };
const port = Number(process.argv[2] ?? 4232);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Use a loopback port between 1024 and 65535.");
const staticFiles = new Map([
  ["/", ["docs/product-reimagining/ux-07/proposal.html", "text/html; charset=utf-8"]],
  ["/proposal.css", ["docs/product-reimagining/ux-07/proposal.css", "text/css; charset=utf-8"]],
  ["/proposal.js", ["docs/product-reimagining/ux-07/proposal.js", "text/javascript; charset=utf-8"]],
  ["/plex.woff2", ["src/app/fonts/IBMPlexSansArabic-Regular.woff2", "font/woff2"]],
  ["/plex-bold.woff2", ["src/app/fonts/IBMPlexSansArabic-SemiBold.woff2", "font/woff2"]],
]);

function comparison(ids) {
  const data = projectComparison(dataset, ids, { mode: "historical-progress", calendar: "hijri" });
  const selected = data.people.map(person => person.id);
  const direct = selected.length < 2 ? [] : (rows["relationship-claims"] ?? []).filter(link =>
    selected.includes(link.fromPersonId) && selected.includes(link.toPersonId) && link.confidence === "documented" &&
    link.editorialStatus !== "rejected" && exact(link.citationIds).length === link.citationIds.length && link.citationIds.length > 0)
    .map(link => ({ id: link.id, type: link.kind, from: link.fromPersonId, to: link.toPersonId, proof: exact(link.citationIds) }));
  const events = data.events.map(({record, participants, shared}) => ({
    id: record.id, title: record.title.ar, date: historicalDateText(record.date), shared,
    place: rows["event-locations"].filter(row => row.eventId === record.id).map(row => rows.locations.find(place => place.id === row.locationId))
      .filter(Boolean).map(row => ({ title: row.name.ar, located: !!row.geometry })),
    participants: participants.map(row => ({ id: row.id, personId: row.personId, role: label[row.role] ?? "دور مرتبط",
      proof: exact(row.citationIds) })),
  }));
  return { people, selected, events, direct,
    ancestors: data.ancestry.map(row => ({ id: row.id, distinct: !selected.includes(row.id), paths: row.paths.map(path =>
      path.map(edge => ({ from: edge.fromPersonId, to: edge.toPersonId, proof: exact(edge.citationIds) }))) })),
    places: data.places.map(({ record, shared, dated, undated }) => ({ id: record.id, title: record.name.ar,
      located: !!record.geometry, shared, people: [...new Set([...dated, ...undated].map(row => row.stay.personId))] })),
    journeys: data.journeys.map(({ record, legs }) => ({ id: record.id, title: record.title.ar, personId: record.personId,
      date: historicalDateText(record.date), gap: legs.some(leg => leg.segment.status === "undrawn" || leg.shared?.status === "undrawn"),
      proof: exact(record.citationIds) })) };
}

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET") {
    response.writeHead(405).end();
    return;
  }
  if (url.pathname === "/comparison") {
    const ids = (url.searchParams.get("ids") ?? "").slice(0, 1024).split(",");
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" }).end(JSON.stringify(comparison(ids)));
    return;
  }
  const file = staticFiles.get(url.pathname);
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  try {
    response.writeHead(200, { "Content-Type": file[1] }).end(await readFile(resolve(file[0])));
  } catch {
    response.end();
  }
}).listen(port, "127.0.0.1", () => console.log(`Comparison proposal http://127.0.0.1:${port}`));
