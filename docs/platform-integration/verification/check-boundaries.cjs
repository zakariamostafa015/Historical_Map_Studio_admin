// Read-only evidence probe for the integration blueprint. Run from either directory.
const fs = require("node:fs")
const path = require("node:path")
const root = path.resolve(__dirname, "../../..")
const ts = require(require.resolve("typescript", { paths: [root] }))
const absolute = path.posix
const presentation = new Set(["region-browser", "region-details", "journey-controls", "timeline-controls", "history-browser", "journey-story"].map(name => "src/map/" + name))
const bySource = {
  "src/admin/admin-shell.tsx": ["region-browser", "region-details"],
  "src/admin/use-admin-journey.tsx": ["journey-controls", "timeline-controls", "history-browser", "journey-story"],
  "src/map/map-workspace.tsx": ["load-public-panels"]
}
const known = new Set(Object.entries(bySource).flatMap(([source, names]) => names.map(name => source + " -> src/map/" + name)))
known.add("src/map/public-map-workspace.tsx -> src/services/studio/client-transport")
function files(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(entry => {
    const name = dir + "/" + entry.name
    return entry.isDirectory() ? files(name) : /\.tsx?$/.test(name) ? [name] : []
  })
}
function reason(from, to) {
  const admin = from.startsWith("src/admin/")
  const map = from.startsWith("src/map/")
  const publicEntry = from === "src/app/page.tsx" || from.startsWith("src/public/")
  const publicTarget = to === "src/app/page" || to.startsWith("src/public/")
  if (admin && publicTarget) return "Admin reaches public route or UI"
  if (publicEntry && (to.startsWith("src/admin/") || to.startsWith("src/app/admin/"))) return "Public reaches Admin"
  if ((map || publicEntry) && /^src\/services\/studio\/(client|editing-session|workspace)$/.test(to)) return "Public or shared map reaches editorial adapter"
  const core = from.startsWith("src/domain/") || from.startsWith("src/lib/geo/")
  if (core && /^(src\/(?:map|admin|app|services|shared)\/|react(?:\/|$)|next(?:\/|$)|maplibre-gl$)/.test(to)) return "Domain dependency"
  if (map && to.startsWith("src/admin/")) return "Map reaches Admin"
  if (admin && (presentation.has(to) || /src\/map\/(public-map-workspace|map-shell|load-public-panels)$/.test(to))) return "Admin reaches public or mixed presentation"
  if (from === "src/map/map-workspace.tsx" && to === "src/map/load-public-panels") return "Shared viewport loads public panels"
  if (from === "src/map/public-map-workspace.tsx" && to === "src/services/studio/client-transport") return "Public reads through mixed-capability transport"
  if ((admin || map || from.startsWith("src/shared/")) && (to.startsWith("data/") || to === "src/services/studio/seed" || to === "src/services/studio/workspace")) return "UI reaches persistence"
}
const issues = [], computed = []
let count = 0, adminMap = 0
for (const name of files("src").sort()) {
  const source = ts.createSourceFile(name, fs.readFileSync(path.join(root,name),"utf8"), ts.ScriptTarget.Latest, true, name.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  function visit(node) {
    const call = ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword)
    const spec = node.moduleSpecifier || (ts.isImportTypeNode(node) && node.argument.literal) || (call && node.arguments[0])
    if (call && (!spec || !ts.isStringLiteralLike(spec))) computed.push(name + ":" + (source.getLineAndCharacterOfPosition(node.getStart()).line + 1))
    if (spec && ts.isStringLiteralLike(spec)) {
      const raw = spec.text
      const to = (raw.startsWith(".") ? absolute.normalize(absolute.join(absolute.dirname(name),raw)) : raw.replace(/^@\//,"src/")).replace(/\.tsx?$/,"")
      if (name.startsWith("src/admin/") && to.startsWith("src/map/")) adminMap++
      const rule = reason(name,to)
      if (rule) issues.push({ rule, edge: name + " -> " + to, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1 })
    }
    ts.forEachChild(node,visit)
  }
  visit(source)
  count++
}
const newIssues = issues.filter(i => !known.has(i.edge))
console.log(JSON.stringify({ modules: count, directAdminMapImports: adminMap, issues, newIssues, computed },null,2))
if (computed.length || newIssues.length || (process.argv.includes("--strict") && issues.length)) process.exitCode = 1
