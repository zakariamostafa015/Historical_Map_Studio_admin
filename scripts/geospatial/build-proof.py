import argparse
import hashlib
import json
import math
import subprocess
from importlib.metadata import version
from pathlib import Path

import numpy as np
from osgeo import gdal, osr
from pmtiles.tile import Compression, TileType, zxy_to_tileid
from pmtiles.writer import Writer


BOUNDS = (24, 11, 62, 39)
SOURCE = "NE2_HR_LC_SR_W_DR"
TIFF_SHA256 = "159892945637db72fc2e004f9ded394971a6f054eed5ae4c19d86313c38bc2b6"
SIZE = 256
MIN_ZOOM = 3
HALF_WORLD = math.pi * 6378137
ATTRIBUTION = "Made with Natural Earth"
CONTROLS = {
    "Alexandria coast": (29.91, 31.20),
    "Jeddah coast": (39.17, 21.51),
    "Mecca": (39.83, 21.42),
    "Mount Thawr": (39.85, 21.38),
    "Asir mountains": (42.50, 18.22),
    "Aden coast": (45.03, 12.79),
    "Muscat coast": (58.41, 23.61),
}


def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def inspect_source(directory):
    raster = directory / f"{SOURCE}.tif"
    world_file = directory / f"{SOURCE}.tfw"
    dx, ry, rx, dy, cx, cy = map(float, world_file.read_text().split())
    transform = (cx - (dx + rx) / 2, dx, rx, cy - (ry + dy) / 2, ry, dy)
    expected = (-180, 1 / 60, 0, 90, 0, -1 / 60)
    if not np.allclose(transform, expected, atol=1e-8, rtol=0):
        raise ValueError(f"Unexpected Natural Earth II world file: {transform}")

    dataset = gdal.Open(str(raster))
    if (dataset.RasterXSize, dataset.RasterYSize, dataset.RasterCount) != (21600, 10800, 3):
        raise ValueError("Expected the large, three-band Natural Earth II TIFF")
    if not np.allclose(dataset.GetGeoTransform(), transform, atol=1e-8, rtol=0):
        raise ValueError("GDAL georeferencing disagrees with the world file")

    wgs84 = osr.SpatialReference()
    wgs84.ImportFromEPSG(4326)
    projections = sorted(directory.glob("*.prj"))
    if projections:
        sidecar_crs = osr.SpatialReference()
        sidecar_crs.SetFromUserInput(projections[0].read_text().strip())
        if not sidecar_crs.IsSameGeogCS(wgs84):
            raise ValueError("Projection sidecar disagrees with WGS 84")
    crs = dataset.GetSpatialRef()
    if crs and (not crs.IsGeographic() or not crs.IsSameGeogCS(wgs84)):
        raise ValueError("Expected geographic WGS 84 coordinates")
    if not crs and not projections:
        raise ValueError("Missing source CRS in TIFF and projection sidecar")

    bands = [dataset.GetRasterBand(i) for i in (1, 2, 3)]
    if [band.GetColorInterpretation() for band in bands] != [gdal.GCI_RedBand, gdal.GCI_GreenBand, gdal.GCI_BlueBand]:
        raise ValueError("Expected RGB bands in display order")
    if any(band.DataType != gdal.GDT_Byte or band.GetNoDataValue() is not None for band in bands):
        raise ValueError("Expected byte samples with full RGB coverage")

    profile = dataset.GetMetadata("COLOR_PROFILE")
    # The browser image formats use sRGB. Refuse to silently discard an embedded profile.
    if profile.get("SOURCE_ICC_PROFILE"):
        raise ValueError("The source has an embedded ICC profile and needs an explicit sRGB conversion")

    internal = gdal.OpenEx(str(raster), open_options=["GEOREF_SOURCES=INTERNAL"])
    internal_transform = internal.GetGeoTransform(can_return_null=True)
    if internal_transform and not np.allclose(internal_transform, transform, atol=1e-8, rtol=0):
        raise ValueError("Internal TIFF georeferencing disagrees with the world file")
    inventory = {
        "files": {p.name: {"bytes": p.stat().st_size, "sha256": sha256(p)}
                  for p in sorted(directory.iterdir()) if p.is_file() and p.suffix != ".xml"},
        "dimensions": [dataset.RasterXSize, dataset.RasterYSize],
        "bands": "8-bit RGB",
        "crs": "EPSG:4326",
        "transform": transform,
        "internal_transform": internal_transform,
        "internal_crs": bool(internal.GetSpatialRef()),
        "compression": dataset.GetMetadataItem("COMPRESSION", "IMAGE_STRUCTURE") or "NONE",
        "color_metadata": profile,
        "pixel_reference": dataset.GetMetadataItem("AREA_OR_POINT") or "Area (GDAL default)",
    }
    if inventory["files"][raster.name]["sha256"] != TIFF_SHA256:
        raise ValueError("Source TIFF checksum differs from the approved bundle")
    return raster, transform, inventory


def mercator(lon, lat):
    return HALF_WORLD * lon / 180, 6378137 * math.asinh(math.tan(math.radians(lat)))


def pixel_size(zoom):
    return 2 * HALF_WORLD / (SIZE * 2**zoom)


def world_pixel(lon, lat, zoom):
    x, y = mercator(lon, lat)
    return (x + HALF_WORLD) / pixel_size(zoom), (HALF_WORLD - y) / pixel_size(zoom)


def warp_region(raster, output, zoom):
    west, south, east, north = BOUNDS
    x_min, y_min = mercator(west, south)
    x_max, y_max = mercator(east, north)
    step = pixel_size(zoom)
    edges = (math.floor(x_min / step) * step, math.floor(y_min / step) * step,
             math.ceil(x_max / step) * step, math.ceil(y_max / step) * step)
    cutline = f"POLYGON (({west} {south}, {east} {south}, {east} {north}, {west} {north}, {west} {south}))"
    warped = gdal.Warp(str(output), str(raster), srcSRS="EPSG:4326", dstSRS="EPSG:3857",
                       outputBounds=edges, xRes=step, yRes=step, resampleAlg="cubic",
                       cutlineWKT=cutline, cutlineSRS="EPSG:4326", dstAlpha=True,
                       errorThreshold=0, creationOptions=["COMPRESS=DEFLATE", "TILED=YES"])
    warped.Close()


def generate_pngs(warped, tiles, zoom):
    subprocess.run([
        "gdal", "raster", "tile", "--tiling-scheme", "WebMercatorQuad", "--convention", "xyz",
        "--tile-size", str(SIZE), "--min-zoom", str(MIN_ZOOM), "--max-zoom", str(zoom),
        "--resampling", "nearest", "--overview-resampling", "average", "--num-threads", "1",
        "--config", "GDAL_PAM_ENABLED=NO", "--skip-blank", "--quiet", str(warped), str(tiles),
    ], check=True)


def rgba(dataset):
    pixels = dataset.ReadAsArray()
    if dataset.RasterCount == 3:
        return np.concatenate((pixels, np.full((1, *pixels.shape[1:]), 255, dtype=np.uint8)))
    if dataset.RasterCount != 4:
        raise ValueError("Expected RGB or RGBA tile")
    return pixels


def encode_tile(source, destination, driver, options, opaque=False):
    dataset = gdal.Translate(str(destination), str(source), format=driver, creationOptions=options,
                             bandList=[1, 2, 3] if opaque else None)
    dataset.Close()


def choose_tiles(pngs, webps):
    identical = True
    for png in pngs:
        webp = webps / png.parent.parent.name / png.parent.name / f"{png.stem}.webp"
        webp.parent.mkdir(parents=True, exist_ok=True)
        encode_tile(png, webp, "WEBP", ["LOSSLESS=YES"])
        source, encoded = rgba(gdal.Open(str(png))), rgba(gdal.Open(str(webp)))
        visible = source[3] > 0
        identical &= np.array_equal(source[3], encoded[3]) and np.array_equal(source[:3, visible], encoded[:3, visible])
    png_bytes = sum(p.stat().st_size for p in pngs)
    webp_bytes = sum(p.stat().st_size for p in webps.glob("*/*/*.webp"))
    return {
        "selected": "webp" if identical and webp_bytes < png_bytes else "png",
        "png_bytes": png_bytes,
        "webp_bytes": webp_bytes,
        "lossless_webp_matches_visible_pixels_and_alpha": bool(identical),
    }


def compare_samples(raster, png_root, output, zoom):
    samples = {}
    for name, control in [("coast", "Jeddah coast"), ("mountains", "Asir mountains")]:
        px, py = world_pixel(*CONTROLS[control], zoom)
        x, y = int(px) // SIZE, int(py) // SIZE
        png = png_root / str(zoom) / str(x) / f"{y}.png"
        original = rgba(gdal.Open(str(png)))
        (output / name).mkdir(parents=True)
        reference = output / name / "reference.png"
        reference.write_bytes(png.read_bytes())
        degrees_per_tile = 360 / 2**zoom
        west = x * degrees_per_tile - 180
        east = west + degrees_per_tile
        north = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / 2**zoom))))
        south = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y + 1) / 2**zoom))))
        native = output / name / "source-crop.png"
        crop = gdal.Translate(str(native), str(raster), format="PNG", projWin=[west, north, east, south])
        crop.Close()
        formats = [("webp-lossless.webp", "WEBP", ["LOSSLESS=YES"]),
                   ("webp-q90.webp", "WEBP", ["QUALITY=90"])]
        opaque = bool(np.all(original[3] == 255))
        if opaque:
            formats.append(("jpeg-q90.jpg", "JPEG", ["QUALITY=90"]))
        results = {reference.name: {"bytes": reference.stat().st_size, "rgb_mae": 0}}
        for filename, driver, options in formats:
            sample = output / name / filename
            encode_tile(png, sample, driver, options, opaque=driver == "JPEG")
            decoded = rgba(gdal.Open(str(sample)))
            error = np.abs(original[:3].astype(np.int16) - decoded[:3])
            results[filename] = {"bytes": sample.stat().st_size, "rgb_mae": round(float(np.mean(error)), 3)}
        samples[name] = {"tile": [zoom, x, y], "native_crop": native.name, "encodings": results}
    return samples


def verify_alignment(warped_path, png_root, zoom, source_transform):
    warped = gdal.Open(str(warped_path))
    gx, gy = gdal.InvGeoTransform(warped.GetGeoTransform())[1::4]
    step = pixel_size(zoom)
    if not math.isclose(gx, 1 / step) or not math.isclose(gy, -1 / step):
        raise ValueError("Warp grid does not match XYZ pixel resolution")
    inverse = gdal.InvGeoTransform(warped.GetGeoTransform())
    wgs84 = osr.SpatialReference()
    wgs84.ImportFromEPSG(4326)
    wgs84.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    to_grid = osr.CoordinateTransformation(wgs84, warped.GetSpatialRef())
    from_source = gdal.InvGeoTransform(source_transform)
    controls = {}
    for name, (lon, lat) in CONTROLS.items():
        px, py = world_pixel(lon, lat, zoom)
        x, y = int(px) // SIZE, int(py) // SIZE
        tile_column, tile_row = int(px) % SIZE, int(py) % SIZE
        tile = gdal.Open(str(png_root / str(zoom) / str(x) / f"{y}.png"))
        sx, sy = gdal.ApplyGeoTransform(from_source, lon, lat)
        lon, lat = gdal.ApplyGeoTransform(source_transform, sx, sy)
        mx, my, _ = to_grid.TransformPoint(lon, lat)
        column, row = gdal.ApplyGeoTransform(inverse, mx, my)
        warped_pixel = warped.ReadAsArray(int(column), int(row), 1, 1).ravel()
        tile_pixel = rgba(tile)[:, tile_row, tile_column]
        tile_center = (-HALF_WORLD + (int(px) + 0.5) * step, HALF_WORLD - (int(py) + 0.5) * step)
        offset = math.dist(tile_center, (mx, my)) / step
        if offset > 1 or not np.array_equal(tile_pixel, warped_pixel) or tile_pixel[3] != 255:
            raise ValueError(f"Source-to-tile alignment failed at {name}")
        controls[name] = {"source_pixel": [round(sx, 4), round(sy, 4)], "tile": [zoom, x, y],
                          "tile_pixel": [tile_column, tile_row], "offset_pixels": round(offset, 4)}

    # Check both sides of every interior same-zoom border against the continuous warp.
    border_checks = 0
    transparent_pixels = 0
    for path in png_root.glob(f"{zoom}/*/*.png"):
        x, y = int(path.parent.name), int(path.stem)
        tile = rgba(gdal.Open(str(path)))
        transparent_pixels += int(np.count_nonzero(tile[3] == 0))
        column, row = gdal.ApplyGeoTransform(inverse, -HALF_WORLD + x * SIZE * step,
                                             HALF_WORLD - y * SIZE * step)
        column, row = round(column), round(row)
        if (path.parent.parent / str(x + 1) / path.name).is_file() and 0 <= row <= warped.RasterYSize - SIZE:
            expected = warped.ReadAsArray(column + SIZE - 1, row, 2, SIZE)
            neighbor = rgba(gdal.Open(str(path.parent.parent / str(x + 1) / path.name)))
            if not np.array_equal(expected, np.concatenate((tile[:, :, -1:], neighbor[:, :, :1]), axis=2)):
                raise ValueError(f"Vertical seam mismatch at {zoom}/{x}/{y}")
            border_checks += 1
        if (path.parent / f"{y + 1}.png").is_file() and 0 <= column <= warped.RasterXSize - SIZE:
            expected = warped.ReadAsArray(column, row + SIZE - 1, SIZE, 2)
            neighbor = rgba(gdal.Open(str(path.parent / f"{y + 1}.png")))
            if not np.array_equal(expected, np.concatenate((tile[:, -1:, :], neighbor[:, :1, :]), axis=1)):
                raise ValueError(f"Horizontal seam mismatch at {zoom}/{x}/{y}")
            border_checks += 1
    if not border_checks or not transparent_pixels:
        raise ValueError("Expected both verified interior seams and transparent crop edges")
    return {"controls": controls, "interior_borders_checked": border_checks, "transparent_pixels": transparent_pixels}


def write_archive(path, tile_root, tiles, encoding, zoom):
    west, south, east, north = BOUNDS
    entries = []
    for tile in tiles:
        z, x, y = int(tile.parent.parent.name), int(tile.parent.name), int(tile.stem)
        entries.append((zxy_to_tileid(z, x, y), tile))
    tile_type = TileType.WEBP if encoding == "webp" else TileType.PNG
    with path.open("wb") as stream:
        archive = Writer(stream)
        for tile_id, tile in sorted(entries):
            archive.write_tile(tile_id, tile.read_bytes())
        archive.finalize({
            "tile_type": tile_type, "tile_compression": Compression.NONE,
            "min_lon_e7": west * 10_000_000, "min_lat_e7": south * 10_000_000,
            "max_lon_e7": east * 10_000_000, "max_lat_e7": north * 10_000_000,
            "center_lon_e7": (east + west) * 5_000_000, "center_lat_e7": (north + south) * 5_000_000,
            "center_zoom": MIN_ZOOM,
        }, {"name": "Natural Earth II regional proof", "format": encoding, "attribution": ATTRIBUTION,
            "bounds": ",".join(map(str, BOUNDS)), "minzoom": MIN_ZOOM, "maxzoom": zoom})
    return {"sha256": sha256(path), "bytes": path.stat().st_size,
            "tiles": {tile.relative_to(tile_root).as_posix(): sha256(tile) for tile in tiles}}


def main():
    parser = argparse.ArgumentParser(description="Generate an offline Natural Earth II tile proof")
    parser.add_argument("source", type=Path, help="Extracted publisher bundle directory")
    parser.add_argument("output", type=Path, help="New directory under processing/")
    args = parser.parse_args()
    processing = (Path(__file__).resolve().parents[2] / "processing").resolve()
    output = args.output.resolve()
    if output == processing or not output.is_relative_to(processing):
        parser.error("output must be a new directory inside processing/")
    if output.exists():
        parser.error("output already exists; use a fresh directory")
    if not args.source.resolve().is_relative_to(processing):
        parser.error("source must be inside processing/")

    gdal.UseExceptions()
    gdal.SetConfigOption("GDAL_PAM_ENABLED", "NO")
    raster, transform, inventory = inspect_source(args.source)
    degrees_per_pixel = transform[1]
    zoom = math.floor(math.log2(360 / (degrees_per_pixel * SIZE)))
    work = output / "work"
    served = output / "site"
    work.mkdir(parents=True)
    served.mkdir()
    warped = work / "region.tif"
    png_root = work / "png"
    webp_root = work / "webp"
    warp_region(raster, warped, zoom)
    generate_pngs(warped, png_root, zoom)
    pngs = sorted(png_root.glob("*/*/*.png"))
    if {int(p.parent.parent.name) for p in pngs} != set(range(MIN_ZOOM, zoom + 1)):
        raise ValueError("Missing one or more expected XYZ zoom levels")
    comparison = choose_tiles(pngs, webp_root)
    encoding = comparison["selected"]
    chosen = webp_root if encoding == "webp" else png_root
    tile_root = served / "tiles"
    tile_root.mkdir()
    tiles = []
    for source in sorted(chosen.glob(f"*/*/*.{encoding}")):
        tile = tile_root / source.relative_to(chosen)
        tile.parent.mkdir(parents=True, exist_ok=True)
        tile.write_bytes(source.read_bytes())
        tiles.append(tile)

    samples = compare_samples(raster, png_root, served / "samples", zoom)
    verification = verify_alignment(warped, png_root, zoom, transform)
    archive = write_archive(served / "region.pmtiles", tile_root, tiles, encoding, zoom)
    write_json(served / "profile.json", {"bounds": BOUNDS, "minzoom": MIN_ZOOM, "maxzoom": zoom,
               "tileSize": SIZE, "encoding": encoding, "attribution": ATTRIBUTION, "samples": samples})
    write_json(output / "manifest.json", {"source": inventory, "tools": {"gdal": gdal.VersionInfo("RELEASE_NAME"),
               "pmtiles": version("pmtiles")}, "bounds_wgs84": BOUNDS, "xyz_zooms": [MIN_ZOOM, zoom],
               "xyz_tile_size": SIZE, "encoding_comparison": comparison, "samples": samples,
               "alignment": verification, "archive": archive})
    print(f"Generated {len(tiles)} {encoding} tiles, z{MIN_ZOOM}–{zoom}. See {output / 'manifest.json'}")


if __name__ == "__main__":
    main()
