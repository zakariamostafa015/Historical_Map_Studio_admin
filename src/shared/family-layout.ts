import { fullFamily, type GenealogyIndex, type RelationshipClaim } from "../domain/genealogy";

export const familyCard = { width: 166, height: 50 };
const column = familyCard.width + 22;
const rowGap = 24;
const row = familyCard.height + rowGap;
const gutter = 22;

export function layoutFamilyForest(index: GenealogyIndex, aspect: number) {
  const nodes = fullFamily(index);
  const edges = [...index.claims.entries()].flatMap(([id, claims]) => claims.filter(claim =>
    claim.fromPersonId === id && claim.confidence === "documented" && !claim.disputeId));
  const adjacent = new Map(nodes.map(node => [node.id, [] as string[]]));
  for (const edge of edges) {
    adjacent.get(edge.fromPersonId)!.push(edge.toPersonId);
    adjacent.get(edge.toPersonId)!.push(edge.fromPersonId);
  }

  const groupByPerson = new Map<string, string>();
  for (const { id } of nodes) {
    if (groupByPerson.has(id)) continue;
    const queue = [id];
    groupByPerson.set(id, id);
    for (let cursor = 0; cursor < queue.length; cursor++) {
      for (const neighbor of adjacent.get(queue[cursor])!) {
        if (groupByPerson.has(neighbor)) continue;
        groupByPerson.set(neighbor, id);
        queue.push(neighbor);
      }
    }
  }

  const groups = [...Map.groupBy(nodes, node => groupByPerson.get(node.id)).values()].map(members => {
    const ranks = [...Map.groupBy(members, member => member.depth)].sort(([a], [b]) => a - b).map(([, rank]) => rank);
    const width = ranks.reduce((maximum, rank) => Math.max(maximum, rank.length * column - 22), 0);
    return { ranks, width, height: ranks.length * row - rowGap };
  }).sort((a, b) => b.height - a.height || b.width - a.width);

  // Pack disconnected families separately while keeping every documented generation in order.
  const area = groups.reduce((total, group) => total + (group.width + gutter) * (group.height + gutter), 0);
  const widest = groups.reduce((maximum, group) => Math.max(maximum, group.width), 0);
  const targetWidth = Math.max(widest, Math.sqrt(area * aspect));
  const shelves: { used: number; y: number; height: number }[] = [];
  const positions = new Map<string, { x: number; y: number }>();
  let width = 0;
  let height = 0;
  for (const group of groups) {
    let shelf = shelves.find(item => item.used + gutter + group.width <= targetWidth);
    if (!shelf) {
      shelf = { used: 0, y: height ? height + gutter : 0, height: group.height };
      shelves.push(shelf);
      height = shelf.y + shelf.height;
    }
    const origin = shelf.used ? shelf.used + gutter : 0;
    group.ranks.forEach((rank, level) => {
      const start = origin + (group.width - (rank.length * column - 22)) / 2;
      rank.forEach((person, i) => positions.set(person.id, { x: start + i * column, y: shelf.y + level * row }));
    });
    shelf.used = origin + group.width;
    width = Math.max(width, shelf.used);
  }

  // Mirror the horizontal positions so the first family and first sibling begin at the RTL edge.
  for (const point of positions.values()) point.x = width - point.x - familyCard.width;
  return {
    width, height, positions, nodes,
    edges: [...Map.groupBy(edges, edge => edge.kind === "spouse"
      ? `spouse/${[edge.fromPersonId, edge.toPersonId].sort().join("/")}`
      : `parentage/${edge.fromPersonId}/${edge.toPersonId}`).values()],
  };
}

export function familyConnector(from: { x: number; y: number }, to: { x: number; y: number }, kind: RelationshipClaim["kind"]) {
  const source = from.x + familyCard.width / 2;
  const target = to.x + familyCard.width / 2;
  const bottom = from.y + familyCard.height;
  if (kind === "parentage" && bottom < to.y) return `M${source} ${bottom} V${bottom + 13} H${target} V${to.y}`;
  const left = from.x < to.x ? from : to;
  const right = left === from ? to : from;
  const middle = (left.x + familyCard.width + right.x) / 2;
  return `M${left.x + familyCard.width} ${left.y + familyCard.height / 2} H${middle} V${right.y + familyCard.height / 2} H${right.x}`;
}
