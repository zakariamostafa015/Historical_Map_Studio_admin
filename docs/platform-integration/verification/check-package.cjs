/* eslint-disable @typescript-eslint/no-require-imports -- Preserve the documented CommonJS CLI. */
// Read-only INT-00 audit. The optional argument locates the Explorer source checkout.
const fs = require("node:fs")
const path = require("node:path")
const crypto = require("node:crypto")
const assert = require("node:assert/strict")
const docs = path.resolve(__dirname,"..")
const studio = path.resolve(docs,"../..")
const explorer = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(studio,"../Islamic History")
const read = file => fs.readFileSync(file,"utf8")
const parse = file => JSON.parse(read(file).replace(/^\uFEFF/,""))
const hash = value => crypto.createHash("sha256").update(value).digest("hex")
function files(dir) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry => {
    const name = path.join(dir,entry.name)
    return entry.isDirectory() ? files(name) : [name]
  })
}
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical)
  if (value === null || typeof value !== "object") return value
  return Object.fromEntries(Object.keys(value).sort().map(key => [key,canonical(value[key])]))
}
function anchorSet(file) {
  const headings = [...read(file).matchAll(/^#{1,6}\s+(.+)$/gm)]
  return new Set(headings.map(match => match[1].trim().toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_\s-]/gu,"").replace(/ /g,"-")))
}
const skillFiles = files(path.join(studio,".agents/skills")).filter(n => path.basename(n) === "SKILL.md").sort()
const docFiles = files(docs).filter(n => n.endsWith(".md"))
const instructionFiles = ["AGENT.md","AGENTS.md"].map(n => path.join(studio,n))
const skillIndex = read(path.join(docs,"SKILLS.md"))
const links = [], diagrams = []
for (const file of [...docFiles,...instructionFiles,...skillFiles]) {
  const body = read(file)
  const prose = body.replace(/^`{3}[^\n]*\r?\n[\s\S]*?^`{3}\s*$/gm,"")
  for (const match of prose.matchAll(/\[[^\]\n]+\]\((<[^>\n]+>|[^)\s]+)\)/g)) {
    const href = match[1].replace(/^<|>$/g,"")
    if (/^https?:\/\//.test(href)) continue
    const [local, fragment] = href.split("#")
    const target = local ? path.resolve(path.dirname(file),decodeURIComponent(local)) : file
    assert.ok(fs.existsSync(target),file + " links to missing " + href)
    if (fragment) assert.ok(anchorSet(target).has(decodeURIComponent(fragment)), file + " links to missing anchor " + href)
    links.push(href)
  }
  for (const match of body.matchAll(/^`{3}mermaid\s*\r?\n([\s\S]*?)^`{3}/gm)) {
    assert.match(match[1],/^flowchart (?:TB|LR)/)
    assert.ok(match[1].includes("-->"))
    diagrams.push(file)
  }
}
const skillNames = new Set()
for (const file of skillFiles) {
  const name = /^name:\s*(.+)$/m.exec(read(file))?.[1].trim()
  assert.equal(name,path.basename(path.dirname(file)))
  assert.ok(!skillNames.has(name))
  assert.ok(skillIndex.includes("/" + name + "/SKILL.md"))
  skillNames.add(name)
}
const phaseNames = fs.readdirSync(path.join(docs,"phases")).sort()
const roadmap = read(path.join(docs,"ROADMAP.md"))
const ids = new Set()
for (let i=0; i<12; i++) {
  const suffix = String(i).padStart(2,"0"), name = "phase-" + suffix + ".md"
  assert.equal(phaseNames[i],name)
  assert.ok(roadmap.includes("(phases/" + name + ")"))
  const phase = read(path.join(docs,"phases",name))
  assert.ok(phase.startsWith("# INT-" + suffix + " "))
  const found = [...phase.matchAll(/\*\*(INT-(\d{2})-([TVAH])\d{2})\*\*/g)]
  for (const match of found) {
    assert.equal(match[2],suffix)
    assert.ok(!ids.has(match[1]),"Duplicate " + match[1])
    ids.add(match[1])
  }
  assert.deepEqual([...new Set(found.map(m => m[3]))].sort(),["A","H","T","V"])
  if (i) for (const token of ["management","validation","evidence","review","preview","publication","Rollback","Admin","public"]) assert.ok(phase.includes(token),name + " missing " + token)
}
assert.equal(phaseNames.length,12)
const matrix = read(path.join(docs,"FEATURE_MATRIX.md")).split("\n").filter(l => /^\| F\d{2} ·/.test(l))
assert.equal(matrix.length,22)
for (const row of matrix) {
  assert.ok(row.includes("../../../Islamic History/src/") && row.includes("../../src/"))
  assert.ok(row.includes("Studio test") && row.includes("Explorer test"))
}
const src = path.join(explorer,"src/data")
const manifest = parse(path.join(docs,"evidence/source-manifest.json")).files
assert.deepEqual(manifest.map(f => path.basename(f.path)).sort(),fs.readdirSync(src).filter(f=>f.endsWith(".json")).sort())
const ledger = read(path.join(docs,"evidence/legacy-records.jsonl")).trimEnd().split(/\r?\n/).map(s=>JSON.parse(s))
const keys = new Map(ledger.map(row=>[row.collection + "/" + row.legacyId,row]))
assert.equal(keys.size,ledger.length)
const sourceIds = new Set(parse(path.join(src,"sources.json")).map(o=>o.id))
const studioCollections = new Map()
const compared = new Set()
for (const file of manifest) {
  const sourcePath = path.join(explorer,file.path), bytes = fs.readFileSync(sourcePath)
  assert.equal(hash(bytes),file.sha256)
  const data = parse(sourcePath), rows = Array.isArray(data) ? data : [data]
  assert.equal(rows.length,file.rows)
  const collection = path.basename(file.path,".json")
  for (const original of rows) {
    const key = collection + "/" + (original.id ?? "@singleton")
    assert.ok(!compared.has(key),"Duplicate source key " + key)
    compared.add(key)
    const row = keys.get(key)
    assert.ok(row,key)
    assert.equal(row.input,file.path)
    assert.equal(row.rowSha256,hash(JSON.stringify(canonical(original))))
    assert.equal(row.disposition,"pending-review")
    assert.equal(row.eligibility,"unassessed")
    assert.equal(row.scope,["settings","genealogy-configurations"].includes(collection)?"configuration-review":"historical-candidate")
    assert.deepEqual(row.canonicalTargets,[])
    assert.ok(row.reason && row.proposedTarget && Array.isArray(row.sourceIds))
    const evidence = new Set([...(original.sourceIds || []),...(original.coordinateSourceIds || [])])
    function addInline(node) {
      if (node?.attrs?.sourceId) evidence.add(node.attrs.sourceId)
      for (const child of node?.content || []) addInline(child)
    }
    addInline(original.biography)
    if (collection === "sources") {
      evidence.add(original.id)
      assert.equal(row.sourceLocator,original.locator)
    }
    assert.deepEqual(row.sourceIds,[...evidence].sort())
    for (const id of evidence) assert.ok(sourceIds.has(id),key + " -> " + id)
    for (const candidate of row.candidates) {
      const [target,id] = candidate.split("/")
      assert.ok(row.candidateBasis)
      if (!studioCollections.has(target)) studioCollections.set(target,new Set(parse(path.join(studio,"data",target + ".json")).map(o=>o.id)))
      assert.ok(studioCollections.get(target).has(id),key + " -> " + candidate)
    }
  }
}
assert.equal(compared.size,keys.size)
const historical = ledger.filter(r=>r.scope === "historical-candidate").length
console.log(JSON.stringify({markdown:docFiles.length,localLinks:links.length,diagrams:diagrams.length,phaseFiles:phaseNames.length,taskIds:ids.size,features:matrix.length,skills:skillNames.size,inputs:manifest.length,rows:ledger.length,historical,configuration:ledger.length-historical,candidateRows:ledger.filter(r=>r.candidates.length).length},null,2))
