/* eslint-disable @typescript-eslint/no-require-imports -- This documented CLI also exports its analyzer to CommonJS fixtures. */
// Read-only Studio import and route reachability check.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../../..");
const ts = require(require.resolve("typescript", { paths: [root] }));

const atlasEntry = "src/app/page";
const adminEntry = "src/app/admin/page";
const appWrappers = ["layout", "template", "loading", "error", "global-error", "not-found"];
const baseline = new Map(Object.entries({
  "src/admin/admin-shell": ["src/map/region-browser", "src/map/region-details"],
  "src/admin/use-admin-journey": ["src/map/journey-controls", "src/map/timeline-controls",
    "src/map/history-browser", "src/map/journey-story"],
  "src/map/map-workspace": ["src/map/load-public-panels"],
  "src/public/public-map-workspace": ["src/services/studio/client-transport"],
}).flatMap(([source, targets]) => targets.map(target => [source + " -> " + target, "INT-00 coupling baseline"])));

const moduleId = name => name.replace(/\.(?:tsx?|jsx?|mts|cts)$/, "");
const isAdmin = id => id.startsWith("src/admin/") || id.startsWith("src/app/admin/");
const isPublic = id => id === atlasEntry || id.startsWith("src/public/") ||
  /^src\/map\/(public-map-workspace|map-shell|load-public-panels|offline-map-status)$/.test(id);
const isMap = id => id.startsWith("src/map/") && !isPublic(id);
const isShared = id => isMap(id) || id.startsWith("src/shared/");
const isDomain = id => id.startsWith("src/domain/") || id.startsWith("src/lib/geo/");
const domainDependency = id => /^(src\/(?:map|public|admin|app|services|shared)\/|react(?:\/|$)|next(?:\/|$)|maplibre-gl$)/.test(id);
const isEditorial = id => /^src\/services\/studio\/(client|client-transport|editing-session|editor-port)$/.test(id);
const isEditorTransport = id => /^src\/services\/studio\/(client|client-transport)$/.test(id);
const isPersistence = id => id.startsWith("data/") || id.startsWith("src/app/api/") ||
  /^src\/services\/studio\/(seed|workspace|http)$/.test(id);

function readSources(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
      const file = dir + "/" + entry.name;
      if (entry.isDirectory()) return readSources(file);
      return /\.(?:tsx?|jsx?|mts|cts)$/.test(file) ? [[file, fs.readFileSync(path.join(root, file), "utf8")]] : [];
    });
}

function resolveImport(id, raw, modules) {
  const local = raw.startsWith(".") ? path.posix.join(path.posix.dirname(id), raw) : raw.replace(/^@\//, "src/");
  const target = moduleId(local);
  return !modules.has(target) && modules.has(target + "/index") ? target + "/index" : target;
}

function directRule(from, to) {
  if (isDomain(from) && domainDependency(to)) {
    return "Domain reaches UI or an adapter";
  }
  if (isAdmin(from) && isPublic(to)) return "Admin reaches public UI";
  if (isAdmin(from) && from !== "src/admin/admin-entry" && !from.startsWith("src/app/admin/") && isEditorTransport(to)) {
    return "Admin UI bypasses the editor port";
  }
  if (isPublic(from) && (isAdmin(to) || isEditorial(to))) return "Atlas reaches editorial code";
  if (isShared(from) && (isPublic(to) || isAdmin(to) || isEditorial(to))) {
    return "Shared UI reaches surface-owned code";
  }
  if ((isAdmin(from) || isPublic(from) || isShared(from)) && isPersistence(to)) return "UI reaches persistence";
  return baseline.get(from + " -> " + to);
}

function routeRule(entry, to) {
  if (isPersistence(to)) return "Route reaches persistence outside its HTTP boundary";
  if (entry === atlasEntry && (isAdmin(to) || isEditorial(to))) return "Atlas reaches editorial code";
  if (entry === adminEntry && isPublic(to)) return "Admin reaches public UI";
}

function forbiddenPaths(entries, graph, allowed, checkTarget) {
  const seen = new Set(entries);
  const queue = entries.map(id => ({ id, chain: [] }));
  const findings = [];
  for (const { id, chain } of queue) {
    for (const edge of graph.get(id) ?? []) {
      const { target } = edge;
      if (seen.has(target) || allowed.has(id + " -> " + target)) continue;
      seen.add(target);
      const next = [...chain, edge];
      const rule = checkTarget(target);
      if (rule) findings.push({ rule, chain: next });
      else queue.push({ id: target, chain: next });
    }
  }
  return findings;
}

function inspect(sources, strict = false) {
  const modules = new Set(sources.map(([name]) => moduleId(name)));
  const graph = new Map();
  const issues = [];
  const computed = [];
  let directAdminMapImports = 0;
  for (const [name, contents] of sources) {
    const id = moduleId(name);
    const source = ts.createSourceFile(name, contents, ts.ScriptTarget.Latest, true);
    const edges = [];
    graph.set(id, edges);
    function visit(node) {
      const dynamic = ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const specifier = node.moduleSpecifier || (ts.isImportTypeNode(node) && node.argument.literal) ||
        (ts.isExternalModuleReference(node) && node.expression) || (dynamic && node.arguments[0]);
      const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      if (dynamic && (!specifier || !ts.isStringLiteralLike(specifier))) computed.push(name + ":" + line);
      if (specifier && ts.isStringLiteralLike(specifier)) {
        const target = resolveImport(id, specifier.text, modules);
        edges.push({ from: name, target, line });
        if (id.startsWith("src/admin/") && target.startsWith("src/map/")) directAdminMapImports++;
        const rule = directRule(id, target);
        if (rule) issues.push({ rule, edge: name + " -> " + target, line, baseline: baseline.has(id + " -> " + target) });
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  const allowed = strict ? new Map() : baseline;
  const newIssues = issues.filter(issue => !issue.baseline);
  const routes = Object.fromEntries([atlasEntry, adminEntry].map(entry => {
    const wrappers = appWrappers.flatMap(name => entry === adminEntry ? [`src/app/${name}`, `src/app/admin/${name}`] : [`src/app/${name}`]);
    return [entry, forbiddenPaths([entry, ...wrappers], graph, allowed, target => routeRule(entry, target))];
  }));
  const domainPaths = [...modules].filter(isDomain).flatMap(entry =>
    forbiddenPaths([entry], graph, allowed, target => domainDependency(target) ? "Domain reaches UI or an adapter" : undefined));
  const failed = computed.length > 0 || newIssues.length > 0 || Object.values(routes).some(paths => paths.length > 0) ||
    domainPaths.length > 0 || (strict && issues.length > 0);
  return { modules: sources.length, directAdminMapImports, issues, newIssues, computed, routes, domainPaths, failed };
}

if (require.main === module) {
  const report = inspect(readSources("src"), process.argv.includes("--strict"));
  console.log(JSON.stringify(report, null, 2));
  if (report.failed) process.exitCode = 1;
}

module.exports = { inspect };
