/* eslint-disable @typescript-eslint/no-require-imports -- The fixtures exercise the documented CommonJS CLI. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { inspect } = require("./check-boundaries.cjs");

const shared = [
  ["src/app/page.tsx", 'import { render } from "@/public/atlas"'],
  ["src/app/admin/page.tsx", 'import { render } from "../../admin/editor"'],
  ["src/public/atlas.tsx", 'export { render } from "../map/view"'],
  ["src/admin/editor.tsx", 'export { render } from "@/map/view/index"'],
  ["src/map/view/index.tsx", 'export type { Year } from "../../domain/year"; export const render = () => import("./drawing")'],
  ["src/map/view/drawing.tsx", 'export const drawing = "map"'],
  ["src/domain/year.ts", 'export type Year = number'],
];

test("public and Admin may reach the same neutral renderer", () => {
  assert.equal(inspect(shared, true).failed, false);
});

for (const [source, addition, entry, path] of [
  ["src/map/view/drawing.tsx", 'import("@/admin/editor")', "src/app/page", "src/admin/editor"],
  ["src/map/view/drawing.tsx", 'export { render } from "@/public/atlas"', "src/app/admin/page", "src/public/atlas"],
  ["src/map/view/drawing.tsx", 'export type Editor = import("../../admin/editor").Editor', "src/app/page", "src/admin/editor"],
  ["src/map/view/drawing.tsx", 'import type { Client } from "@/services/studio/client"', "src/app/page", "src/services/studio/client"],
]) {
  test(`${entry} reports a chain to ${path} through ${addition}`, () => {
    const report = inspect(shared.map(([file, content]) => [file, file === source ? content + "\n" + addition : content]), true);
    assert.equal(report.failed, true);
    const [finding] = report.routes[entry];
    assert.equal(finding.chain.at(-1).target, path);
    assert.equal(finding.chain.at(-1).from, source);
    assert.ok(finding.chain.length > 1);
  });
}

test("domain code may not import a UI type and computed lazy imports require review", () => {
  const report = inspect([...shared, ["src/domain/invalid.ts", 'import type { View } from "@/map/view"; import(panel)']]);
  assert.equal(report.failed, true);
  assert.equal(report.newIssues[0].rule, "Domain reaches UI or an adapter");
  assert.deepEqual(report.computed, ["src/domain/invalid.ts:1"]);
});

test("domain code cannot reach UI through an otherwise uncategorized intermediary", () => {
  const report = inspect([...shared,
    ["src/domain/indirect.ts", 'export { render } from "@/bridge"'],
    ["src/bridge.ts", 'export { render } from "@/map/view"'],
  ], true);
  assert.equal(report.failed, true);
  assert.deepEqual(report.domainPaths[0].chain.map(edge => edge.target), ["src/bridge", "src/map/view/index"]);
});

test("shared wrappers are reachable from both routes, including their lazy dependencies", () => {
  const report = inspect([...shared,
    ["src/app/layout.tsx", 'const load = () => import("./layout-content")'],
    ["src/app/layout-content.tsx", 'export { render } from "@/admin/editor"'],
    ["src/app/error.tsx", 'const atlas = () => import("@/public/atlas")'],
  ], true);
  assert.equal(report.failed, true);
  assert.deepEqual(report.routes["src/app/page"][0].chain.map(edge => edge.from),
    ["src/app/layout.tsx", "src/app/layout-content.tsx"]);
  assert.equal(report.routes["src/app/admin/page"][0].chain[0].from, "src/app/error.tsx");
});

test("Admin editors use the injected port rather than constructing the HTTP adapter", () => {
  const sources = [...shared, ["src/admin/admin-entry.tsx", 'import "@/services/studio/client"']];
  assert.equal(inspect(sources, true).failed, false);
  const report = inspect([...sources, ["src/admin/record-history.tsx", 'import "@/services/studio/client-transport"']], true);
  assert.equal(report.failed, true);
  assert.equal(report.issues[0].rule, "Admin UI bypasses the editor port");
});

test("the baseline only permits its recorded direct edges in non-strict mode", () => {
  const sources = [
    ["src/app/admin/page.tsx", 'import "@/admin/admin-shell"'],
    ["src/admin/admin-shell.tsx", 'import "../map/region-browser"'],
    ["src/map/region-browser.tsx", 'export { open } from "@/public/region"'],
  ];
  assert.equal(inspect(sources).failed, true);
  assert.equal(inspect(sources.slice(0, 2)).failed, false);
  assert.equal(inspect(sources.slice(0, 2), true).failed, true);
});
