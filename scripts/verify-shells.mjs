import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// Keep browser tooling outside the application dependency tree.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/browser/node_modules/playwright"));
const origin = new URL(process.argv[2] || "http://127.0.0.1:3000").origin;
const output = process.argv[3] || ".tools/screenshots";
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const problems = [];
const mockTile = await readFile("processing/phase-01-proof/site/tiles/6/38/28.webp");
const osmTiles = "https://tile.openstreetmap.org/**";
const historicalMode = "الخريطة التاريخية";
const referenceMode = "الخريطة المرجعية";

async function inspect(page, path, width, label) {
  const admin = path === "/admin";
  const title = admin ? "مساحة الإدارة" : "معاينة الخريطة";
  await page.getByRole("heading", { level: 1, name: title }).waitFor();
  assert.equal(new URL(page.url()).pathname, path);
  const studio = "استوديو الخرائط التاريخية";
  const expectedTitle = admin ? `${title} | ${studio}` : studio;
  await page.waitForFunction(expected => document.title === expected, expectedTitle);
  assert.equal(await page.locator('nav a[aria-current="page"]').getAttribute("href"), path);
  assert.equal(await page.locator("main [role=alert], nextjs-dialog").count(), 0);
  await rasterStatus(page, "ready");
  assert.equal(await page.locator("canvas").count(), 1);
  if (width >= 500) await page.waitForFunction(() => document.getAnimations().every(animation => animation.playState !== "running"));
  const state = await page.evaluate(async () => {
    await document.fonts.ready;
    const root = document.documentElement;
    const nav = [...document.querySelectorAll("nav a")];
    return {
      lang: root.lang,
      direction: getComputedStyle(root).direction,
      fits: root.scrollWidth <= innerWidth,
      localFont: [...document.fonts].some(face => face.status === "loaded" && face.family.includes("plexArabic")),
      touchTargets: nav.every(link => link.offsetHeight >= 44 && link.offsetWidth >= 44),
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      animations: document.getAnimations().filter(animation => animation.playState === "running").length,
      touch: navigator.maxTouchPoints > 0,
    };
  });
  assert.deepEqual(state, { lang: "ar", direction: "rtl", fits: true, localFont: true, touchTargets: true,
    reduced: width < 500, animations: 0, touch: width < 500 });
  await page.screenshot({ path: join(output, `${label}-${admin ? "admin" : "map"}.png`) });
}

async function rasterStatus(page, status) {
  await page.locator(`.map-viewport[data-raster-status="${status}"]`).waitFor();
}

async function snapshotCamera(page) {
  const viewport = page.locator(".map-viewport");
  const attributes = await viewport.evaluate(element => [element.dataset.center, element.dataset.zoom, element.dataset.bearing,
    element.offsetTop, element.offsetLeft, element.offsetWidth, element.offsetHeight]);
  const marker = await page.locator(".selected-point").evaluate(element => element.style.transform);
  return { attributes, marker };
}

async function verifyCredit(page, name, href) {
  const credit = page.getByRole("link", { name, exact: true });
  await credit.waitFor();
  assert.equal(await credit.getAttribute("href"), href);
  assert.ok(await credit.evaluate(link => {
    const box = link.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth &&
      document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === link;
  }), name + " must be in the viewport and unobstructed");
  await credit.focus();
  assert.equal(await credit.evaluate(link => document.activeElement === link && window.scrollY === 0), true);
}

async function verifyMap(page, context, width) {
  const mode = name => page.getByRole("button", { name, exact: true });
  const activate = async name => (width < 500 ? mode(name).tap() : mode(name).click());
  const retry = page.getByRole("button", { name: "إعادة تحميل الخلفية" });
  let referenceRequests = 0;
  let historicalFailure = false;
  let referenceFailure = "";
  let delayReference = false;

  await page.route(osmTiles, async route => {
    referenceRequests++;
    const failure = referenceFailure;
    if (delayReference) await new Promise(resolveDelay => setTimeout(resolveDelay, 750));
    if (failure === "offline") await route.abort("internetdisconnected");
    else if (failure === "404") await route.fulfill({ status: 404, body: "Missing" });
    else await route.fulfill({ contentType: "image/webp", body: mockTile });
  });
  await page.route("**/maps/tiles/natural-earth-ii/**", async route => {
    if (historicalFailure) await route.fulfill({ status: 404, body: "Missing" });
    else await route.continue();
  });

  assert.equal((await page.goto(origin))?.status(), 200);
  await rasterStatus(page, "ready");
  assert.equal(referenceRequests, 0);
  const historicalCredit = () => verifyCredit(page, "Made with Natural Earth", "https://www.naturalearthdata.com/about/terms-of-use/");
  await historicalCredit();
  await activate("إعدادات الخريطة");
  await historicalCredit();

  const canvas = page.locator("canvas");
  if (width < 500) {
    const before = Number(await page.locator(".map-viewport").getAttribute("data-zoom"));
    await page.getByRole("button", { name: "تكبير", exact: true }).tap();
    await page.waitForFunction(zoom => Number(document.querySelector(".map-viewport").dataset.zoom) > zoom, before);
    await canvas.tap({ position: { x: 180, y: 155 } });
  } else {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await canvas.click({ position: { x: 350, y: 230 } });
    await page.getByText("نُسخت الإحداثيات.").waitFor();
    const selected = await page.locator(".map-selection code").innerText();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), selected);
  }
  await page.locator(".selected-point").waitFor();

  await activate(referenceMode);
  await rasterStatus(page, "ready");
  await verifyCredit(page, "© OpenStreetMap contributors", "https://www.openstreetmap.org/copyright");
  const search = page.getByRole("searchbox");
  await search.fill("Makkah");
  await page.getByRole("button", { name: "مكة", exact: true }).click();
  assert.equal(await page.locator(".map-selection code").innerText(), "[39.830000, 21.420000]");
  await search.fill("جبل ثور");
  await page.getByRole("button", { name: "جبل ثور", exact: true }).click();
  assert.equal(await page.locator(".map-selection code").innerText(), "[39.850000, 21.380000]");
  assert.ok(referenceRequests > 0);

  if (width === 1440) {
    await canvas.focus();
    await page.keyboard.press("Shift+ArrowRight");
    await page.waitForFunction(() => Number(document.querySelector(".map-viewport").dataset.bearing) !== 0);
    while (Number(await page.locator(".map-viewport").getAttribute("data-zoom")) < 12) {
      const zoom = Number(await page.locator(".map-viewport").getAttribute("data-zoom"));
      await page.getByRole("button", { name: "تكبير", exact: true }).click();
      await page.waitForFunction(value => Number(document.querySelector(".map-viewport").dataset.zoom) > value, zoom);
    }
    await rasterStatus(page, "ready");
    const view = await snapshotCamera(page);
    for (let count = 0; count < 3; count++) {
      await activate(historicalMode);
      await rasterStatus(page, "ready");
      await page.getByText(/تضاريس مكبّرة/).waitFor();
      assert.deepEqual(await snapshotCamera(page), view);
      await activate(referenceMode);
      await rasterStatus(page, "ready");
      assert.deepEqual(await snapshotCamera(page), view);
    }

    historicalFailure = true;
    await activate(historicalMode);
    await rasterStatus(page, "unavailable");
    assert.deepEqual(await snapshotCamera(page), view);
    await page.screenshot({ path: join(output, "1440-background-unavailable.png") });
    historicalFailure = false;
    await retry.click();
    await rasterStatus(page, "ready");
    assert.deepEqual(await snapshotCamera(page), view);

    referenceFailure = "404";
    delayReference = true;
    await Promise.all([page.waitForRequest(osmTiles), activate(referenceMode)]);
    await rasterStatus(page, "loading");
    await activate(historicalMode);
    await rasterStatus(page, "ready");
    await page.waitForTimeout(800);
    assert.deepEqual(await snapshotCamera(page), view);
    assert.equal(await page.locator(".map-viewport").getAttribute("data-raster-status"), "ready");

    delayReference = false;
    referenceFailure = "offline";
    await activate(referenceMode);
    await rasterStatus(page, "unavailable");
    assert.deepEqual(await snapshotCamera(page), view);
    await search.fill("الإسكندرية");
    await page.getByRole("button", { name: "ساحل الإسكندرية", exact: true }).click();
    assert.equal(await page.locator(".map-selection code").innerText(), "[29.910000, 31.200000]");
    await rasterStatus(page, "unavailable");
    referenceFailure = "";
    await retry.click();
    await rasterStatus(page, "ready");
  }

  await activate(historicalMode);
  await page.getByRole("button", { name: "إعادة العرض الإقليمي" }).click();
  await rasterStatus(page, "ready");
  assert.equal(await page.locator(".map-viewport").getAttribute("data-bearing"), "0");
}

async function verifyWebGLRetry() {
  const context = await browser.newContext({ viewport: { width: 900, height: 720 } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, options) {
      if (kind.startsWith("webgl") && !sessionStorage.getItem("allow-webgl")) return null;
      return getContext.call(this, kind, options);
    };
  });
  await page.goto(origin);
  await page.getByRole("alert").getByText(/WebGL/).waitFor();
  await page.evaluate(() => sessionStorage.setItem("allow-webgl", "true"));
  await page.getByRole("button", { name: "إعادة تشغيل الخريطة" }).press("Enter");
  await rasterStatus(page, "ready");
  assert.equal(await page.locator("canvas").count(), 1);
  await context.close();
  console.log("Passed WebGL startup fallback and keyboard retry");
}

try {
  await mkdir(output, { recursive: true });
  console.log("Chromium", browser.version());
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 640]]) {
    const touch = width < 500;
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch,
      reducedMotion: touch ? "reduce" : "no-preference", locale: "ar", serviceWorkers: "block" });
    const page = await context.newPage();
    const workers = [];
    page.on("worker", worker => workers.push(worker.url()));
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => {
      if (["warning", "error"].includes(message.type()) &&
          message.text() !== "Service Worker registration blocked by Playwright" &&
          !/Failed to load resource: (the server responded with a status of 404|net::ERR_(INTERNET_DISCONNECTED|ABORTED))/.test(message.text())) {
        problems.push(`${message.location().url} ${message.text()}`);
      }
    });
    page.on("request", request => {
      const url = new URL(request.url());
      if ((url.origin !== origin && url.origin !== "https://tile.openstreetmap.org") || /\.tiff?$|\.pmtiles$/i.test(url.pathname)) {
        problems.push(`Unexpected request: ${url.href}`);
      }
    });
    page.on("response", response => {
      if (response.status() >= 400 && !/tile\.openstreetmap\.org|\/maps\/tiles\/natural-earth-ii\//.test(response.url())) {
        problems.push(`${response.status()} ${response.url()}`);
      }
    });
    await verifyMap(page, context, width);
    assert.ok(workers.some(url => new URL(url).pathname === "/maps/vendor/maplibre-gl-worker.mjs"));
    await inspect(page, "/", width, String(width));
    if (touch) {
      await page.getByRole("link", { name: "الإدارة", exact: true }).tap();
    } else {
      await page.reload();
      await page.keyboard.press("Tab");
      assert.ok(await page.locator(".skip-link:focus-visible").count());
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("main:focus").count(), 1);
      await page.keyboard.press("Shift+Tab");
      assert.equal(await page.locator("nav a:focus").getAttribute("href"), "/admin");
      await page.keyboard.press("Enter");
    }
    await inspect(page, "/admin", width, String(width));
    await page.getByRole("link", { name: "الخريطة", exact: true }).click();
    await page.getByRole("heading", { name: "معاينة الخريطة" }).waitFor();
    console.log(`Passed ${width} × ${height}: basemaps, selection, reset, and map → administration → map`);

    if (width === 1440) {
      const admin = await context.newPage();
      const mapRequests = [];
      admin.on("request", request => {
        if (/tile\.openstreetmap\.org|\/maps\/(tiles|vendor)\//.test(request.url())) mapRequests.push(request.url());
      });
      await admin.goto(`${origin}/admin`);
      await rasterStatus(admin, "ready");
      assert.ok(mapRequests.some(url => url.includes("/maps/vendor/maplibre-gl-worker.mjs")));
      assert.ok(mapRequests.some(url => url.includes("/maps/tiles/natural-earth-ii/")));
      assert.ok(mapRequests.every(url => new URL(url).origin === origin));
      await admin.close();
    }
    await context.close();
  }
  assert.deepEqual(problems, []);
  await verifyWebGLRetry();
} finally {
  await browser.close();
}
