# Asset inventory

## Supplied source

The owner-provided local bundle is `NE1_HR_LC/` in the Studio root. Natural Earth's bundled README identifies the product as **Natural Earth I, land cover**. The version sidecar identifies release 2.0.0. Preserve these original files together outside Git and the web root.

| Original file | Bytes | Purpose |
| --- | ---: | --- |
| NE1_HR_LC.tif | 699,962,298 | Source raster |
| NE1_HR_LC.prj | 147 | Supplied WGS 84 projection definition |
| NE1_HR_LC.tfw | 173 | Supplied world file |
| NE1_HR_LC.VERSION.txt | 5 | Distribution version |
| NE1_HR_LC.README.html | 28,424 | Product description and download provenance |

Natural Earth publishes its raster data in the public domain. Suggested credit when an approved layer is displayed is “Made with Natural Earth.” [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)

The approved Phase 01 basemap is the official large **Natural Earth II with Shaded Relief, Water, and Drainages**. The local Natural Earth I bundle is kept as an original reference. See the [geospatial pipeline](geospatial-pipeline.md) for the approved archive checksum, the publisher version discrepancy, and the complete inventory.

## Bundled typography

IBM Plex Sans Arabic Regular and SemiBold are self-hosted WOFF2 files from the IBM package `@ibm/plex-sans-arabic@1.1.0`, with its complete SIL Open Font License. The font files were copied unmodified from the integrity-verified publisher archive. [IBM package release](https://registry.npmjs.org/@ibm/plex-sans-arabic/1.1.0) · [Bundled license](../src/app/fonts/OFL.txt)
