# Phase 01 geospatial pipeline

## Source and coverage

Phase 00 was accepted by the owner. For Phase 01 the owner selected the official large Natural Earth II with Shaded Relief, Water, and Drainages and approved WGS 84 bounds `[24, 11, 62, 39]` in west, south, east, north order. The region covers Egypt, the Levant, Iraq, Yemen, and Oman. The archive is public-domain Natural Earth imagery, with “Made with Natural Earth” displayed in the proof. [Product listing](https://www.naturalearthdata.com/downloads/10m-natural-earth-2/10m-natural-earth-2-with-shaded-relief-water-and-drainages/) · [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)

The publisher lists the large download as **3.2.0**. The downloaded `NE2_HR_LC_SR_W_DR.VERSION.txt` reports **2.0.0**. The S3 object and the publisher CDN reported the same 325,795,333 byte length and `b4b39c23e153e1528f7d2f4e6044cefc` ETag. Use the recorded SHA-256 to identify the input. [Publisher archive](https://naturalearth.s3.amazonaws.com/10m_raster/NE2_HR_LC_SR_W_DR.zip)

| Original | Bytes | SHA-256 |
| --- | ---: | --- |
| Archive ZIP | 325,795,333 | `e4a6e27c121cab119835ac38f17695768011d12a2a7d9e57d5cddf65566fcec0` |
| Master TIFF | 699,970,146 | `159892945637db72fc2e004f9ded394971a6f054eed5ae4c19d86313c38bc2b6` |
| `.tfw` | 173 | `3f69f09374ddd5eb9a8ce94c4b08f4ff5fae947a20720684a2215ab0fae03cb2` |
| `.prj` | 147 | `3259f0e55290a82b1350646f604e8a7ee1e2136c0320a40fad838ab40819fff8` |
| `.VERSION.txt` | 5 | `f22abd6773ab232869321ad4b1e47ac0c908febf4f3a2bd10c8066140f741261` |
| `.README.html` | 31,413 | `bc8a0df3bebde20e585f7cdb009533eb59979995f4e54603adbb57d16b1bd4be` |

The uncompressed TIFF is 21,600 × 10,800 pixels with three 8-bit RGB bands, full image coverage, and no embedded ICC profile. The GeoTIFF and projection sidecar agree on geographic WGS 84. Pixel registration is area-based. The upper-left outer corner is `[-180, 90]`. The world file stores the first pixel center at `[-179.9916666667, 89.9916666667]`, with zero rotation and 1 arc minute increments.

## Reproduce on Windows x64

Set up the pinned Node and app dependencies using the [README](../README.md). The [GIS environment](../scripts/geospatial/environment-win-64.txt) pins the exact Windows packages for GDAL 3.12.4, Python 3.13.18, PROJ 9.9.0, libwebp 1.6.0, PMTiles 3.8.1, and Caddy 2.11.9. Playwright 1.63.0 and the PMTiles browser client 4.5.0 live in a separate npm prefix. The proof uses the app’s existing MapLibre 6.18.0 bundle.

For a fresh local setup, run from the workspace root.

```powershell
$ErrorActionPreference = 'Stop'
$env:MAMBA_ROOT_PREFIX = Join-Path (Get-Location) '.tools/mamba-root'
New-Item -ItemType Directory -Force '.tools/micromamba', 'processing/source' | Out-Null
$mambaArchive = '.tools/micromamba/micromamba.tar.bz2'
curl.exe -fL --retry 3 'https://conda.anaconda.org/conda-forge/win-64/micromamba-2.10.0-0.tar.bz2' -o $mambaArchive
if ($LASTEXITCODE -ne 0 -or (Get-FileHash $mambaArchive).Hash -ne '6283f25f8142606d86e81a43c7103b5d4f1d5c2027e3f9d7326eff23b33930d8') {
  throw 'Micromamba download failed verification'
}
tar.exe -xf $mambaArchive -C '.tools/micromamba' Library/bin/micromamba.exe
if ($LASTEXITCODE -ne 0) { throw 'Micromamba extraction failed' }
$mamba = '.tools/micromamba/Library/bin/micromamba.exe'
& $mamba create -p '.tools/geospatial' -f 'scripts/geospatial/environment-win-64.txt' --yes
if ($LASTEXITCODE -ne 0) { throw 'GIS environment setup failed' }
npm.cmd install --prefix .tools/phase-01-browser --no-fund --no-audit --ignore-scripts --save-exact playwright@1.63.0 pmtiles@4.5.0
if ($LASTEXITCODE -ne 0) { throw 'Browser tooling setup failed' }

$archive = 'processing/source/NE2_HR_LC_SR_W_DR.zip'
$source = 'processing/source/NE2_HR_LC_SR_W_DR'
if (!(Test-Path -LiteralPath $archive)) {
  curl.exe -fL --retry 3 'https://naturalearth.s3.amazonaws.com/10m_raster/NE2_HR_LC_SR_W_DR.zip' -o "$archive.part"
  if ($LASTEXITCODE -ne 0) { throw 'Natural Earth download failed' }
  Move-Item -LiteralPath "$archive.part" -Destination $archive
}
if ((Get-FileHash -LiteralPath $archive).Hash -ne 'e4a6e27c121cab119835ac38f17695768011d12a2a7d9e57d5cddf65566fcec0') {
  throw 'Natural Earth archive checksum differs from the approved download'
}
Expand-Archive -LiteralPath $archive -DestinationPath $source
```

Generate and verify two fresh builds.

```powershell
$env:MAMBA_ROOT_PREFIX = Join-Path (Get-Location) '.tools/mamba-root'
$mamba = '.tools/micromamba/Library/bin/micromamba.exe'
$source = 'processing/source/NE2_HR_LC_SR_W_DR'
foreach ($output in @('processing/phase-01-proof', 'processing/phase-01-rebuild')) {
  & $mamba run -p '.tools/geospatial' python 'scripts/geospatial/build-proof.py' $source $output
  if ($LASTEXITCODE -ne 0) { throw "Basemap build failed at $output" }
}
if ((Get-FileHash 'processing/phase-01-proof/manifest.json').Hash -ne (Get-FileHash 'processing/phase-01-rebuild/manifest.json').Hash) {
  throw 'Basemap manifests differ'
}
$env:STUDIO_CHROMIUM = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node 'scripts/geospatial/verify-proof.mjs' 'processing/phase-01-proof'
```

Select fresh output directory names for later runs. Each build writes its warped raster under `work/`, and writes only display tiles, comparison crops, profile metadata, and a PMTiles archive inside `site/`. Browser verification adds local viewer files and saves screenshots and network metrics in `evidence/`. `STUDIO_PROOF_PORT` can select an available loopback port. The verification process closes the local server on exit.

To open the prepared proof again, set `$env:STUDIO_PROOF_ROOT = (Resolve-Path 'processing/phase-01-proof/site').Path` and run `& '.tools/geospatial/Library/bin/caddy.exe' run --config 'scripts/geospatial/Caddyfile' --adapter caddyfile`. Open the [local proof](http://127.0.0.1:3391/). For the Studio map, run `npm run stage:terrain` to verify and stage the same XYZ tiles over the Studio's own origin.

## Processing, resolution, and comparison

- Cut the approved WGS 84 polygon and warp to EPSG:3857 with cubic resampling and exact coordinate transforms. Align the output to the z6 grid. Preserve valid RGB values, including black. Alpha defines coverage at the cutline. Build 256 px top-origin XYZ tiles with nearest sampling on the already-aligned z6 grid and average resampling for lower zooms. [GDAL raster tile](https://gdal.org/en/stable/programs/gdal_raster_tile.html)
- Around Mecca and Mount Thawr, a native source pixel covers about 1.73 km east–west by 1.85 km north–south. The z6 Mercator grid is about 2.28 km per pixel on the ground there. At z7 the same grid would sample at about 1.14 km per pixel, upsampling the source. Use XYZ z3–6 as the regional overview and plan higher-resolution, independently verified imagery or a DEM for local Thawr terrain. On a MapLibre camera with 512 px zoom units and a 256 px tile source, camera zoom 5 corresponds to XYZ tile zoom 6.
- Lossless WebP preserved visible RGB and alpha at every tile and used **3,723,320 bytes** across 78 tiles, versus **5,234,833 bytes** in PNG. The PMTiles archive contains those same tile payloads and is **3,723,857 bytes**. Two fresh builds produced matching tile manifests and PMTiles SHA-256 `6f505df99f4a737288f28315e7e5d948373456739f6aa0b89e3faf15b72043e6`.

| Sample | PNG | WebP lossless | WebP quality 90 | JPEG quality 90 |
| --- | ---: | ---: | ---: | ---: |
| Jeddah coast `6/38/28` | 103,170 B | 73,654 B | 13,664 B | 16,753 B |
| Asir mountains `6/39/28` | 104,096 B | 73,952 B | 13,590 B | 16,781 B |

Mean absolute RGB error versus PNG was zero for lossless WebP. For the coast and mountains it was 1.970 and 1.895 for quality-90 WebP, and 2.150 and 2.072 for quality-90 JPEG. JPEG was evaluated on opaque tiles. Alpha coverage is required at the regional crop edge.

## Tile hosting decision

| | XYZ directory | Raster PMTiles |
| --- | --- | --- |
| MapLibre access | Raster source with WebP tile URL template | PMTiles protocol and a single archive URL |
| HTTP behavior | One HTTP `200` per tile, independently cacheable | HTTP `206` with correct `Content-Range` and stable `ETag`, plus CORS support for a separate origin |
| Local proof | Use for Phase 02. Fits ordinary static serving and has no extra client protocol. | Keep as a working option for a future single-file distribution. Verify ranges and CORS on any public host before adopting it. |

The chosen local hosting model is same-origin static file serving over loopback. No production host has been selected. [MapLibre raster sources](https://maplibre.org/maplibre-style-spec/sources/) · [PMTiles for MapLibre](https://docs.protomaps.com/pmtiles/maplibre) · [PMTiles cloud hosting](https://docs.protomaps.com/pmtiles/cloud-storage)

Phase 13 keeps the verified XYZ assets and applies an immutable cache policy to requests versioned with the verified archive checksum prefix. Stage terrain and run `npm run build` before packaging the app and its `public` assets. The postbuild step emits the release-specific offline worker under `public/maps/vendor`. Serve it with `Service-Worker-Allowed: /` and a revalidation cache policy. Serve the prerendered public document with its original bytes so the worker can verify the release digest. The worker prepares the public map after it loads and retains only viewed, manifest-listed Natural Earth tiles. OpenStreetMap Standard continues to use the provider’s interactive HTTPS service and normal browser caching. [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/)

## Phase 01 verification

Seven controls across Alexandria, Jeddah, Mecca, Mount Thawr, Asir, Aden, and Muscat matched the projected source pixels. The greatest distance from a sampled tile pixel center was **0.501 output pixels**. All 71 checked interior borders matched the continuous warp, and crop edges contained transparent pixels. Side-by-side source crops and decoded tiles showed continuous shorelines and terrain. The control locations verify the processing registration of the publisher raster. [Tile and alignment manifest](evidence/phase-01/tile-manifest.json) · [Visual comparison](evidence/phase-01/encoding-comparison.png)

Cold loads used Chrome 157.0.8103.80 and Playwright 1.63.0 with cache disabled. The tile bytes below are response payload sizes. PMTiles includes the 16 KiB initial archive range.

| Viewport | XYZ tile requests / bytes | PMTiles range requests / bytes | Interaction |
| --- | ---: | ---: | --- |
| 1440 × 900 | 16 / 779,470 | 17 / 795,854 | Keyboard zoom |
| 390 × 844 | 4 / 209,074 | 5 / 225,458 | Touch zoom |
| 320 × 640 | 2 / 55,844 | 3 / 72,228 | Touch zoom |

Both previews passed the Arabic RTL, layout, attribution, console, and interaction checks at all three widths. PMTiles returned HTTP `206`, exact ranges, and a stable `ETag`. Neither preview requested the source TIFF. The separate production Studio shell smoke test passed on `/` and `/admin` at all three widths. [Desktop XYZ proof](evidence/phase-01/xyz-1440.png) · [Mobile PMTiles proof](evidence/phase-01/pmtiles-320.png) · [Browser metrics](evidence/phase-01/browser-metrics.json)

With Node 26.13.1 and npm 11.20.0, `npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit` reproduced the app lockfile. `npm test` passed 3/3. `npm run validate:data`, `npm run lint`, `npm run typecheck`, and `npm run build` passed. The pinned ESLint maintenance notice remains recorded in the issue register. The phase is ready for the owner’s manual PR.
## Phase 09 ocean-crossing advisory

The route editor uses a small modern ocean reference clipped to the existing map camera bounds, from longitude 20 to 66 and latitude 8 to 43. The reference provides a coarse advisory for land or unknown travel modes. It has no effect on saved geometry, validation of sea travel, or the basemap. [Natural Earth 1:110m Ocean](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-ocean/) · [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)

Download `ne_110m_ocean.zip` from the Natural Earth [distribution bucket](https://naturalearth.s3.amazonaws.com/110m_physical/ne_110m_ocean.zip) into the ignored processing directory. The download’s version file says 4.1.0 and its SHA-256 is `69DEFC462D126F2DCA698F14DA6771F491254B23BA81FBB7C5AE5FBE0BCE3FA0`. The publisher page lists 4.0.0. Extract it and run the checked GDAL environment’s `ogr2ogr -f GeoJSON -clipsrc 20 8 66 43 -nlt MULTIPOLYGON -select featurecla -lco RFC7946=YES route-ocean.geojson ne_110m_ocean.shp`. The clipped file has SHA-256 `556D95E064050D06EBF7403E95293CE01B4DC67D26E85776F7D95EBFB568FCE4` and is served from `public/maps/route-ocean.geojson`.

