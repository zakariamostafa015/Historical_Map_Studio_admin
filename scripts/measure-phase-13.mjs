import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3413").origin;
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));

function frames(page, duration) {
  return page.evaluate(duration => new Promise(resolve => {
    const first = performance.now();
    const intervals = [];
    let previous;
    function next(now) {
      if (previous !== undefined) intervals.push(now - previous);
      previous = now;
      if (now - first < duration) requestAnimationFrame(next);
      else {
        intervals.sort((a, b) => a - b);
        resolve(Math.round(intervals[Math.ceil(intervals.length * .95) - 1] * 10) / 10);
      }
    }
    requestAnimationFrame(next);
  }), duration);
}

async function measure(browser, origin, path, width, height, throttled) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "ar", isMobile: width < 500, hasTouch: width < 500 });
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  try {
    if (throttled) {
      await client.send("Network.enable");
      await client.send("Network.emulateNetworkConditions", { offline: false, latency: 80, downloadThroughput: 1_250_000, uploadThroughput: 250_000 });
      await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    await page.addInitScript(() => {
      const watch = new MutationObserver(() => {
        if (document.querySelector(".map-viewport[data-center]")) {
          performance.mark("studio-camera-ready");
          watch.disconnect();
        }
      });
      watch.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-center"] });
    });
    assert.ok((await page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 30_000 }))?.ok());
    await page.locator("[data-raster-status=ready]").waitFor();
    const load = await page.evaluate(() => {
      const resources = performance.getEntriesByType("resource");
      const tiles = resources.filter(entry => new URL(entry.name).pathname.includes("/maps/tiles/"));
      const scripts = resources.filter(entry => /\.(?:js|mjs)$/.test(new URL(entry.name).pathname));
      return { readyMs: Math.round(performance.now()), firstMapMs: Math.round(performance.getEntriesByName("studio-camera-ready")[0]?.startTime),
        tiles: tiles.length, tileBytes: tiles.reduce((sum, item) => sum + item.encodedBodySize, 0),
        jsTransfer: scripts.reduce((sum, item) => sum + item.transferSize, 0) };
    });
    if (path !== "/" || throttled) return load;

    const canvas = page.locator(".map-canvas canvas").first();
    await canvas.scrollIntoViewIfNeeded();
    await canvas.focus();
    const panFrames = frames(page, 1450);
    for (const key of ["ArrowRight", "ArrowRight", "ArrowDown", "+", "+"]) {
      await canvas.press(key);
      await page.waitForTimeout(125);
    }
    const panP95 = await panFrames;
    const mapFirst = await page.locator(".atlas").count() > 0;
    const time = mapFirst ? page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }) : page.locator(".map-region-filters summary");
    await time.click();
    const year = page.getByLabel("السنة", { exact: true });
    await year.fill("1");
    await year.press("Enter");
    await time.click();
    const play = page.getByRole("button", { name: "تشغيل الرحلات", exact: true });
    await play.click();
    await page.locator("[data-journey-status=playing]").waitFor();
    const journeyP95 = await frames(page, 1550);
    if (mapFirst) await page.getByRole("button", { name: "خيارات الرحلات", exact: true }).click();
    const follow = page.getByLabel("متابعة شخصية");
    await follow.selectOption("prophet-muhammad");
    if (mapFirst) await page.getByRole("button", { name: "إغلاق اللوحة", exact: true }).click();
    const followP95 = await frames(page, 1550);
    const heap = await client.send("Runtime.getHeapUsage");
    await client.send("HeapProfiler.collectGarbage");
    const retained = await client.send("Runtime.getHeapUsage");
    return { ...load, panP95, journeyP95, followP95, heapMiB: Math.round(heap.usedSize / 104857.6) / 10,
      retainedHeapMiB: Math.round(retained.usedSize / 104857.6) / 10 };
  } finally {
    await context.close();
  }
}

function median(runs) {
  return Object.fromEntries(Object.keys(runs[0]).map(key => [key, runs.map(run => run[key]).sort((a, b) => a - b)[1]]));
}

const targets = process.argv[3] ? [origin, new URL(process.argv[3]).origin] : [origin];
for (const [path, width, height, throttled] of [
  ["/", 390, 844, true], ["/", 1440, 900, false], ["/", 390, 844, false], ["/", 320, 640, false],
  ["/admin", 1440, 900, false], ["/admin", 390, 844, false],
]) {
  const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  try {
    const pairs = new Map(targets.map(target => [target, []]));
    for (let run = 0; run < 3; run++) {
      const order = run % 2 ? targets.toReversed() : targets;
      for (const target of order) pairs.get(target).push(await measure(browser, target, path, width, height, throttled));
    }
    for (const [origin, runs] of pairs) {
      console.log(JSON.stringify({ origin, chromium: browser.version(), path, width, height, throttled, median: median(runs), runs }));
    }
  } finally {
    await browser.close();
  }
}
