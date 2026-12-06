# وادي السيرة / Valley of the Narrative

**بيانات اختبار خيالية / Fictional QA data.** This scenario exercises the Studio’s linked historical records. The canonical seed is independent of the fixture. Run the fixture in a disposable loopback workspace.

## Stable scenario records

| ID | Record and links |
| --- | --- |
| `region-22813203-de1c-4b71-83f7-04844cd9075e` | Experimental Foundation Era, approximately 1–50 AH. The alternate name **اسم ثاني** applies in 5–7 AH. |
| `region-73ba8f1a-2cf9-4a63-ae42-6abb564042c9` | Experimental Expansion Era, approximately 51–100 AH, grouped under the Foundation period. The alternate name **اسم ثالث** applies in 60–62 AH. |
| `qa-valley-narrator` | راوي الوادي participates in the Foundation record as narrator and has an approximate, 5–7 AH association with the test archive. |
| `qa-valley-scribe` | كاتبة السجل participates in both events as scribe and has a disputed, 60–62 AH association with the unlocated site. Search for the alias كاتبة الوادي. |
| `qa-valley-founding-record` | Approximate 5–7 AH Foundation event with both characters and two approximate sites. Includes separate citations for the date, summary, narrative, roles, and locations. |
| `qa-valley-expansion-record` | Disputed 60–62 AH Expansion event with the scribe and one site with unknown geometry. |
| `qa-valley-archive`, `qa-valley-courtyard`, `qa-valley-unlocated` | Synthetic map points for the archive and courtyard, and an independently browsable unlocated site. |
| `qa-valley-scenario-guide`, `qa-valley-media-register` | Fictional source with section locators and one media reference with recorded rights and attribution. Its restrictions disallow a public media link. |

The [fixture](tests/fixtures/valley-of-the-narrative.json) holds the stable participant, location, character-location, and citation IDs. Reuse them when adding Routes, Timeline, and Journey scenarios.

## Prepare a disposable copy on Windows

Run these commands from the repository root. Use Node 26.13.1 and npm 11.20.0 on PATH. Stage the configured terrain first if the source copy has no tiles.

```powershell
$scenarioCopy = Join-Path ([IO.Path]::GetTempPath()) ('studio-phase08-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $scenarioCopy | Out-Null
Copy-Item -LiteralPath 'package.json','package-lock.json','.npmrc','.nvmrc','tsconfig.json','tsconfig.test.json','eslint.config.mjs','next.config.ts','postcss.config.mjs' -Destination $scenarioCopy
Copy-Item -LiteralPath 'src','scripts','docs','tests','public' -Destination $scenarioCopy -Recurse
$scenarioSeed = Join-Path $scenarioCopy 'data'
New-Item -ItemType Directory -Path $scenarioSeed | Out-Null
$scenarioConfig = 'schema-version.json','maps.json','map-styles.json','label-styles.json','settings.json','sources.json','citations.json'
Get-ChildItem -LiteralPath 'data' -Filter '*.json' -File | ForEach-Object {
  if ($_.Name -in $scenarioConfig) {
    Copy-Item -LiteralPath $_.FullName -Destination $scenarioSeed
  } else {
    Set-Content -LiteralPath (Join-Path $scenarioSeed $_.Name) -Value '[]' -Encoding ascii
  }
}
Push-Location -LiteralPath $scenarioCopy
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
node scripts/geospatial/stage-map-worker.mjs
Pop-Location
```

The disposable seed retains the Studio configuration and source catalog and starts without people, events, places, or routes so the first public visit can verify draft privacy.

For browser verification, set `STUDIO_PLAYWRIGHT` to the absolute path of an installed Playwright package and `STUDIO_CHROMIUM` to a Chromium executable. Run the verifier from the repository root. It starts and checks its own loopback server and stores screenshots in the temporary copy’s `qa-output` directory.

```powershell
node scripts/verify-history-workbench.mjs $scenarioCopy
```

For manual verification, use a separate fresh copy and start `npm run dev:edit -- --port 3498` from that copy. From another terminal, load the fixture through the copied workspace’s import preview. The require-fresh check protects an already edited workspace.

```powershell
$scenarioOrigin = 'http://127.0.0.1:3498'
$scenarioEndpoint = "$scenarioOrigin/api/studio-data"
$scenarioHeaders = @{ Origin = $scenarioOrigin }
$scenarioDraft = Invoke-RestMethod ($scenarioEndpoint + '?snapshot=draft')
if (-not $scenarioDraft.writable -or $scenarioDraft.workspaceRevision -ne 0) { throw 'A fresh disposable Studio workspace is required.' }
$scenarioFixture = Get-Content -LiteralPath "$scenarioCopy/tests/fixtures/valley-of-the-narrative.json" -Raw -Encoding UTF8 | ConvertFrom-Json -AsHashtable
$scenarioPreviewBody = @{ operation = 'preview-import'; baseRevision = 0; dataset = $scenarioFixture }
$scenarioPreview = Invoke-RestMethod $scenarioEndpoint -Method Post -Headers $scenarioHeaders -ContentType 'application/json; charset=utf-8' -Body ($scenarioPreviewBody | ConvertTo-Json -Depth 100)
$scenarioApply = @{ operation = 'apply-import'; baseRevision = 0; dataset = $scenarioFixture; fingerprint = $scenarioPreview.fingerprint }
Invoke-RestMethod $scenarioEndpoint -Method Post -Headers $scenarioHeaders -ContentType 'application/json; charset=utf-8' -Body ($scenarioApply | ConvertTo-Json -Depth 100) | Out-Null
```

## Verify the scenario

1. In **السجلات → الأحداث**, open both events and confirm their source calendar, ranges, confidence, region periods, participant roles, and location links. In **الشخصيات**, find the scribe by the Arabic alias and open the dated location association.
2. Open the workbench from the public map before publication and verify that the fictional records are still private. Remove a summary’s citation from the saved draft. The Changes panel identifies the field and disables publication. Restore the citation, [review the saved records](docs/phase-guide.md#phase-12--review-changes-and-maintain-the-dataset) and publish.
3. In the public event list, open the Foundation record. Verify the two participants, two locations, formatted narrative, and linked claim locators. Open the scribe and confirm the Foundation event appears once and the Expansion event is available. The latter’s unlocated site has a details panel without a map-focus control.
4. Follow each linked region period in both directions. The Foundation and Expansion periods list their own events. Set the region year to 6 or 61 AH and inspect the cited alternate name for that period.
5. In **المصادر والوسائط**, make a replacement for the Foundation summary citation and select only the summary claim. Save, review and publish, then confirm the new locator on that summary and the original citation in the catalog. Use **استعادة النشر السابق** to restore the earlier publication while keeping the replacement in the saved draft.
6. Repeat discovery and cross-navigation using keyboard and touch at 390 px and 320 px with reduced motion. Check that opening details focuses the heading and closing returns focus to the browse action.
