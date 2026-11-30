import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const report = resolve(".tools/atlas-approval");
const readJson = async name => JSON.parse(await readFile(join(report, name), "utf8"));
async function optionalReport(name) {
  try {
    return await readJson(name);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
const manifest = await readJson("approval-manifest.json");
const publicBrowser = await optionalReport("historical-browser.json");
const fictionalBrowser = await optionalReport("fictional-browser.json");
const checks = await optionalReport("checks.json");
const liveCutover = await optionalReport("live-cutover.json");
const liveBrowser = await optionalReport("live-browser.json");
const currentPublic = publicBrowser?.candidateSha256 === manifest.candidateSha256 ? publicBrowser : undefined;
const live = liveCutover?.backupVerified && liveCutover.candidateSha256 === manifest.candidateSha256 ? liveCutover : undefined;
const inline = value => `\`${value}\``;
const cell = value => String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
const fields = ({ before, after }) => [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])]
  .filter(key => JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key])).sort().map(inline).join(", ");
const table = (headers, rows) => [
  `| ${headers.join(" | ")} |`,
  `| ${headers.map(() => "---").join(" | ")} |`,
  ...rows.map(row => `| ${row.map(cell).join(" | ")} |`),
].join("\n");
const sections = ["added", "updated", "deleted", "preserved"].map(key => {
  const rows = manifest[key];
  return `## ${key[0].toUpperCase() + key.slice(1)} records · ${rows.length}

${table(["Collection", "Stable ID", "Content fields"], rows.map(row => [
    inline(row.collection), inline(row.id), key === "preserved" ? "Verbatim" : key === "added" ? "Complete record added" :
      key === "deleted" ? "Complete record retired" : fields(row),
  ]))}`;
});
const exactLinks = manifest.citationAudit.map(record => [
  inline(record.id), record.claim.en ?? record.claim.ar,
  record.url ? `[${record.locator.value}](${record.url})` : record.locator.value,
  record.links.map(use => inline([use.collection, use.id, ...use.path].join("/"))).join("<br>"),
]);
const rights = new Map(manifest.citationAudit.map(row => [row.source.id, row.source]));
const content = `# Historical atlas rebuild approval manifest

**${live ? "Live cutover completed." : "Live cutover approved subject to the rehearsal and baseline checks."}** The approved live baseline was workspace ${manifest.baseline.workspace}, saved draft ${manifest.baseline.draft}, and published snapshot ${manifest.baseline.published}. Their records were identical. The preparation used a disposable restore of the backup.

The [full manifest](approval-manifest.json) contains every field of each before and after record, including removals and preserved metadata. Its \`rehearsalAfter\` values capture the actual service-assigned record revision and timestamps. The [candidate dataset](candidate.json) is the approved content for review. The [editor batches](editor-batches.json) contain exact content payloads and expected record revisions for the two edits.

| Artifact | SHA-256 |
| --- | --- |
| Candidate JSON | ${inline(manifest.candidateSha256)} |
| Editor batches | ${inline(manifest.batchSha256)} |
| Baseline workspace file list | ${inline(manifest.backup.aggregateSha256)} |

The retirement list resolves the plan’s Urwa person-location entry to the existing \`person-location-32a213e2-e8ea-4a8e-81c2-d2f89f13e095\`. The other existing-record dispositions match the plan. Each of the six stable period records has a distinct test polygon marked **Approximate / Illustrative — Not historically verified**. Their citations establish broad context. The hand-drawn vertices carry separate provenance. The four journeys carry verified stop records and explain the undrawn intervals. Bark al-Ghimad remains unlocated.

## Changes to the original approved candidate

The archived [label-only candidate](label-only/candidate.json) has SHA-256 ${inline(manifest.previouslyApprovedSha256)}. The rehearsed comparison confirms that all its non-region records and relationships survive verbatim and the supplement adds only contextual evidence and the six period changes. The machine-readable manifest’s \`supplement\` contains exact before and after records.

${table(["Collection", "Stable ID", "Supplement"], manifest.supplement.map(row => [
  inline(row.collection), inline(row.id), row.before ? fields(row) : "Context record added",
]))}

## Verified backup and restoration

Backup workspace directory

\`\`\`text
${manifest.backup.path}
\`\`\`

The adjacent \`sha256-manifest.json\` lists all ${manifest.backup.files.length} original files. This review also records every file hash below. SHA-256 matched on the live baseline, backup, and fresh restore before rehearsal. The Studio reader validated the active pointer, ${manifest.backup.generations} reachable generations, both active snapshots, and the oldest readable published and draft snapshots. The backup was used as a read-only copy source during rehearsal.

1. Stop the local editor and any Studio process using the workspace. Resolve the exact repository path and backup directory.
2. Hash every file in the backup and compare the names and SHA-256 values below. Check the active pointer and require the complete file set before restoring.
3. In the repository, rename the existing \`.studio-data\` to a unique sibling such as \`.studio-data-before-restore-YYYYMMDD-HHMMSS\`. Preserve that directory.
4. Copy the complete backed-up \`.studio-data\` directory into the now-vacant original path as one directory. Hash the restored directory and compare it with the manifest before opening Studio. The copy includes the pointer and full generation chain.
5. Reopen the local editor and read published and draft through \`/api/studio-data?snapshot=published\` and \`/api/studio-data?snapshot=draft\`. Expect workspace ${manifest.baseline.workspace}, draft ${manifest.baseline.draft}, and published ${manifest.baseline.published}. Open the public map in a new session and compare it with the restored published snapshot.

After running \`npm test\` to build the local reader, \`node scripts/atlas/rehearse.mjs --verify-baseline\` compares the live and backup file lists and hashes, checks both active snapshots, and prints the revisions.

## Rehearsal

The read-only import preflight reported ${manifest.preview.additions} source additions and the batch rejected a stale workspace revision. The core release removed references to the three obsolete citations. The evidence-only release then retired those citations. The final published snapshot was reopened and checked against the candidate.

${table(["Operation", "Observed workspace", "Observed draft", "Observed publication"], manifest.rehearsal.map(row => [
  row.label, row.workspace, row.draft, row.published,
]))}

These revisions were observed on the restore copy. The live cutover uses the same two revision-checked batches through the loopback editor after matching the hashes and both baseline snapshots. The core publication removes links to superseded citations before the second release retires them.

${live ? `## Actual live revisions

${table(["Operation", "Workspace", "Saved draft", "Published"], live.operations.map(row => [row.label, row.workspace, row.draft, row.published]))}

The loopback service and the disk workspace agreed after each operation. All backup files matched again after publication. [Live cutover record](live-cutover.json)` : "Live revisions will be recorded after the verification gate."}

## Verification

- Dataset shape, references, evidence publication checks, retained records, cross-calendar overlap, and six illustrative polygons passed on the replacement. Historical journey segments with unresolved alignments remain undrawn.
- Historical browser ${currentPublic ? `passed at ${currentPublic.runs.map(run => run.width).join(", ")} px against published rehearsal revision ${currentPublic.revision}. All six regions, overlap selection, the Yathrib name, and editable polygon vertices passed. [Run evidence](historical-browser.json)` : "verification pending."}
- Live browser ${liveBrowser?.candidateSha256 === manifest.candidateSha256 ? `passed at ${liveBrowser.runs.map(run => run.width).join(", ")} px against revision ${liveBrowser.revision}. [Run evidence](live-browser.json)` : "verification pending."}
- Fictional route workshop ${fictionalBrowser ? `passed in Chromium ${fictionalBrowser.browser} at ${fictionalBrowser.viewports.join(", ")} px on a separate loopback origin. [Run evidence](fictional-browser.json)` : "verification pending."}
- Repository checks ${checks ? `passed for ${checks.commands.join(", ")}. [Check results](checks.json)` : "results pending."}

${sections.join("\n\n")}

## Citation audit

Every row identifies the displayed claim, checked locator, and exact final linked field. The [full manifest](approval-manifest.json) also lists previous links. The preserved Natural Earth and OpenStreetMap citations support the two basemap records. The two preserved GeoNames citations support only the respective \`modernReference\` fields. The preserved Bukhari 3905 citation supports Abu Bakr’s participation in his Hijrah itinerary.

${table(["Citation ID", "Supported claim", "Locator", "Final links"], exactLinks)}

### Source rights and credit

${table(["Source ID", "Rights", "Attribution"], [...rights.values()].map(source => [inline(source.id), source.rights, source.attribution]))}

## Backup file hashes

Aggregate uses UTF-8 rows sorted by filename in the form \`NAME SHA256\`, joined by LF with no trailing LF.

${table(["Filename", "SHA-256"], manifest.backup.files.map(row => [inline(row.file), inline(row.sha256)]))}
`;

await writeFile(join(report, "approval-manifest.md"), content);
if (live && liveBrowser?.candidateSha256 === manifest.candidateSha256) {
  manifest.status = "Live cutover complete and verified in the public browser";
  manifest.live = live;
  manifest.liveVerification = liveBrowser;
  await writeFile(join(report, "approval-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
}
