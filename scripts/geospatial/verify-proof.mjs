import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const tools = join(root, ".tools", "phase-01-browser", "node_modules");
const { chromium } = createRequire(import.meta.url)(join(tools, "playwright"));
const build = resolve(process.argv[2] || join(root, "processing", "phase-01-proof"));
const buildPath = relative(join(root, "processing"), build);
assert(buildPath && !buildPath.startsWith("..") && !isAbsolute(buildPath), "Use a build inside processing/");
const site = join(build, "site");
const evidence = join(build, "evidence");
const caddy = process.env.STUDIO_CADDY || join(root, ".tools", "geospatial", "Library", "bin", "caddy.exe");
const port = Number(process.env.STUDIO_PROOF_PORT || 3391);
assert(Number.isInteger(port) && port > 1023 && port < 65536, "Invalid loopback port");
const origin = `http://127.0.0.1:${port}`;
const archiveBytes = (await stat(join(site, "region.pmtiles"))).size;

await mkdir(join(site, "vendor"), { recursive: true });
await mkdir(evidence, { recursive: true });
await copyFile(join(here, "proof.html"), join(site, "index.html"));
for (const filename of ["maplibre-gl.mjs", "maplibre-gl-shared.mjs", "maplibre-gl-worker.mjs", "maplibre-gl.css"]) {
  await copyFile(join(root, "node_modules", "maplibre-gl", "dist", filename), join(site, "vendor", filename));
}
await copyFile(join(tools, "pmtiles", "dist", "pmtiles.js"), join(site, "vendor", "pmtiles.js"));

const server = spawn(caddy, ["run", "--config", join(here, "Caddyfile"), "--adapter", "caddyfile"], {
  env: { ...process.env, STUDIO_PROOF_PORT: String(port), STUDIO_PROOF_ROOT: site },
  windowsHide: true, stdio: ["ignore", "ignore", "pipe"],
});
let serverError = "";
server.on("error", error => { serverError += error.message; });
server.stderr.on("data", chunk => { serverError += chunk.toString(); });

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (server.exitCode !== null || serverError.includes("ENOENT")) break;
    const response = await fetch(`${origin}/profile.json`, { signal: AbortSignal.timeout(1000) }).catch(() => null);
    if (response?.ok) {
      const localProfile = await readFile(join(site, "profile.json"), "utf8");
      assert.equal(await response.text(), localProfile);
      return;
    }
    await delay(100);
  }
  throw new Error(`Proof server did not start: ${serverError}`);
}

async function inspectMap(browser, mode, width, height) {
  const touch = width < 500;
  const context = await browser.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch,
    reducedMotion: "reduce", locale: "ar" });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  const messages = [];
  const tileResponses = [];
  const initialRequests = new Map();
  let initialLoad = true;
  await session.send("Network.enable");
  await session.send("Network.setCacheDisabled", { cacheDisabled: true });
  session.on("Network.requestWillBeSent", ({ requestId, request }) => {
    if (initialLoad && request.url.startsWith(origin)) initialRequests.set(requestId, 0);
  });
  session.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => {
    if (initialRequests.has(requestId)) initialRequests.set(requestId, encodedDataLength);
  });
  page.on("pageerror", error => messages.push(error.message));
  page.on("console", message => {
    if (["error", "warning"].includes(message.type())) messages.push(message.text());
  });
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.origin !== origin || /\.tiff?$/i.test(url.pathname)) messages.push(`Unexpected request ${url.href}`);
  });
  page.on("response", response => {
    if (response.status() >= 400) messages.push(`${response.status()} ${response.url()}`);
    const { pathname } = new URL(response.url());
    if (pathname.startsWith("/tiles/") || pathname === "/region.pmtiles") tileResponses.push(response);
  });

  try {
    assert.equal((await page.goto(`${origin}/?mode=${mode}`))?.status(), 200);
    assert.equal(await page.title(), "اختبار خريطة التضاريس");
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    await page.locator("#map[data-ready=true] canvas").waitFor({ timeout: 15000 });
    assert(await page.getByRole("link", { name: "Made with Natural Earth" }).isVisible());
    assert.equal(await page.getByRole("alert").count(), 0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (touch) assert(await page.evaluate(() => navigator.maxTouchPoints > 0));

    initialLoad = false;
    assert(tileResponses.length > 0, "No map imagery was requested");
    const initialTiles = [...tileResponses];
    let tileBytes = 0;
    let archiveTag;
    for (const response of initialTiles) {
      const headers = response.headers();
      const length = Number(headers["content-length"]);
      assert(length > 0);
      tileBytes += length;
      if (mode === "xyz") {
        assert.equal(response.status(), 200);
        assert.match(headers["content-type"], /^image\/(webp|png)/);
      } else {
        assert.equal(response.status(), 206);
        const requestHeaders = await response.request().allHeaders();
        const range = /^bytes=(\d+)-(\d+)$/.exec(requestHeaders.range);
        assert(range, "PMTiles request must send a byte range");
        assert.equal(headers["content-range"], `bytes ${range[1]}-${range[2]}/${archiveBytes}`);
        assert.equal(length, Number(range[2]) - Number(range[1]) + 1);
        assert(length < archiveBytes);
        assert(headers.etag, "PMTiles response must have an ETag");
        archiveTag ??= headers.etag;
        assert.equal(headers.etag, archiveTag);
      }
    }
    const initialWireBytes = [...initialRequests.values()].reduce((sum, bytes) => sum + bytes, 0);
    const screenshot = join(evidence, `${mode}-${width}.png`);
    await page.screenshot({ path: screenshot });
    const zoom = page.getByRole("button", { name: "تكبير" });
    const target = await zoom.boundingBox();
    assert(target && target.width >= 44 && target.height >= 44);
    const startZoom = Number(await page.locator("#map").getAttribute("data-zoom"));
    if (touch) {
      await zoom.tap();
    } else {
      await page.getByRole("link", { name: "مقارنة الترميز" }).focus();
      await page.keyboard.press("Tab");
      for (let stop = 0; stop < 3 && !(await zoom.evaluate(button => button === document.activeElement)); stop++) {
        await page.keyboard.press("Tab");
      }
      assert(await zoom.evaluate(button => button === document.activeElement));
      await page.keyboard.press("Enter");
    }
    await page.waitForFunction(previous => Number(document.querySelector("#map").dataset.zoom) > previous,
      startZoom);
    assert.deepEqual(messages, []);
    return { mode, width, height, tileRequests: initialTiles.length, tileBytes,
      initialRequests: initialRequests.size, initialWireBytes, interaction: touch ? "touch zoom" : "keyboard zoom" };
  } catch (error) {
    await page.screenshot({ path: join(evidence, `failed-${mode}-${width}.png`), timeout: 5000 }).catch(() => {});
    throw new Error(`${mode} at ${width} px: ${messages.join(" | ") || error.message}`, { cause: error });
  } finally {
    await context.close();
  }
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
    args: ["--enable-unsafe-swiftshader"] });
  const metrics = [];
  for (const [width, height] of [[1440, 900], [390, 844], [320, 640]]) {
    for (const mode of ["xyz", "pmtiles"]) {
      const result = await inspectMap(browser, mode, width, height);
      console.log(result);
      metrics.push(result);
    }
  }
  const samples = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await samples.goto(`${origin}/?mode=samples`);
  await samples.locator("#samples img").first().waitFor();
  await samples.locator("#samples img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await samples.screenshot({ path: join(evidence, "encoding-comparison.png"), fullPage: true });
  await writeFile(join(evidence, "browser-metrics.json"), JSON.stringify({ chromium: browser.version(), metrics }, null, 2) + "\n");
} finally {
  await browser?.close();
  server.kill();
}
