import { openEditorSection } from "./editorial-qa.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3413").origin;
const editor = process.argv[3] && new URL(process.argv[3]).origin;
const checks = new Set((process.env.STUDIO_PHASE_13_CHECKS || "ui,recovery,scale,offline,upgrade,editorial").split(","));
for (const target of [origin, editor].filter(Boolean)) assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/);
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const output = process.env.STUDIO_PHASE_13_EVIDENCE || join(tmpdir(), "studio-phase-13-evidence");
await mkdir(output, { recursive: true });
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const story = page => page.locator(".map-journey-story");
const storyToggle = page => button(page, "قصة الرحلات");
const mapSettings = page => button(page, "إعدادات الخريطة");
const discovery = page => button(page, "البحث في الأطلس");
const viewport = page => page.locator(".map-viewport[data-center]");
const atlas = page => viewport(page).locator("canvas.maplibregl-canvas");
const status = (page, kind) => page.locator(`[data-raster-status="${kind}"]`).waitFor();
const samePage = page => page.evaluate(() => document.documentElement.dir === "rtl" && document.documentElement.scrollWidth <= innerWidth + 1);
const published = await fetch(origin + "/api/studio-data?snapshot=published").then(response => response.json());

async function testPage(width, height, motion, fn, serviceWorkers = "block") {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500,
    reducedMotion: motion, locale: "ar", serviceWorkers });
  const page = await context.newPage();
  page.setDefaultTimeout(18_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await fn(page, context);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

async function beginJourney(page) {
  const play = button(page, "تشغيل الرحلات");
  await play.press("Enter");
  await storyToggle(page).waitFor();
}

async function observeRoutes(page) {
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    window.studioRouteFrame = [];
    Worker.prototype.postMessage = function (message, ...args) {
      if (message?.data?.source === "historical-route-lines" && message.data.data?.type === "FeatureCollection") {
        window.studioRouteFrame = message.data.data.features;
      }
      return post.call(this, message, ...args);
    };
  });
}

async function verifyStory(width, height, motion) {
  await testPage(width, height, motion, async page => {
    await observeRoutes(page);
    assert.ok((await page.goto(origin))?.ok());
    await status(page, "ready");
    assert.ok(await samePage(page));
    await beginJourney(page);
    const controls = page.getByRole("region", { name: "تشغيل الرحلات" });
    const toggle = storyToggle(page);
    await button(controls, "إيقاف مؤقت").click();
    if (motion === "reduce") {
      assert.equal(await controls.getByLabel("متابعة شخصية").count(), 0);
      await button(controls, "الخطوة التالية").press("Enter");
    } else {
      const seek = controls.getByRole("slider");
      await seek.fill("9");
      await page.waitForFunction(() => window.studioRouteFrame.filter(item => item.geometry.type === "Point").length === 2);
      const state = await seek.inputValue();
      await toggle.press("Enter");
      assert.equal(await toggle.getAttribute("aria-expanded"), "true");
      await story(page).waitFor();
      assert.equal(await controls.getAttribute("data-journey-status"), "paused");
      await toggle.press("Enter");
      assert.equal(await seek.inputValue(), state);

      await mapSettings(page).click();
      await button(page, "طبقة المسارات").click();
      await page.waitForFunction(() => window.studioRouteFrame.length === 2 && window.studioRouteFrame.every(item => item.geometry.type === "Point"));
      await button(page, "طبقة المسارات").click();
      await page.getByLabel("مؤشرات الشخصيات", { exact: true }).uncheck();
      await page.waitForFunction(() => window.studioRouteFrame.length > 0 && window.studioRouteFrame.every(item => item.geometry.type === "LineString"));
      await page.getByLabel("مؤشرات الشخصيات", { exact: true }).check();
      await page.getByLabel("العناصر التوضيحية", { exact: true }).uncheck();
      await page.waitForFunction(() => window.studioRouteFrame.length === 0);
      await storyToggle(page).click();
      await story(page).locator("[data-journey-active]").first().waitFor();
      await mapSettings(page).click();
      await page.getByLabel("العناصر التوضيحية", { exact: true }).check();
      await mapSettings(page).click();
    }
    const selected = await viewport(page).getAttribute("data-center");
    await mapSettings(page).click();
    await page.getByLabel("حدود الأقاليم", { exact: true }).uncheck();
    assert.equal(await page.getByLabel("تسميات الأقاليم", { exact: true }).isChecked(), true);
    await page.getByLabel("تسميات الأقاليم", { exact: true }).uncheck();
    assert.equal(await viewport(page).getAttribute("data-center"), selected);
    await mapSettings(page).click();

    await button(controls, "استئناف").click();
    await toggle.press("Enter");
    assert.equal(await controls.getAttribute("data-journey-status"), "playing");
    await toggle.press("Enter");
    assert.equal(await controls.getAttribute("data-journey-status"), "playing");
    await button(controls, "إيقاف مؤقت").click();
    assert.ok(await samePage(page));
    await page.screenshot({ path: join(output, `story-${width}-${motion}.png`), fullPage: true });
  });
}

async function verifyOffline() {
  await testPage(390, 844, "reduce", async (page, context) => {
    assert.ok((await page.goto(origin))?.ok());
    await status(page, "ready");
    await mapSettings(page).click();
    await page.locator("[data-offline-ready=true]").waitFor({ timeout: 40_000 });
    const names = await page.evaluate(async () => {
      const names = (await caches.keys()).filter(name => name.startsWith("studio-public-"));
      const resources = await Promise.all(names.map(async name => (await (await caches.open(name)).keys()).map(request => request.url)));
      return resources.flat();
    });
    assert.ok(names.some(url => url.includes("/maps/tiles/natural-earth-ii/")));
    assert.ok(names.every(url => new URL(url).origin === origin && !/\/admin\b|snapshot=draft|openstreetmap/.test(url)));
    await context.setOffline(true);
    const reopened = await context.newPage();
    assert.ok((await reopened.goto(origin, { timeout: 12_000 }))?.ok());
    await status(reopened, "ready");
    await discovery(reopened).click();
    await button(reopened, "الشخصيات").click();
    const people = reopened.getByRole("region", { name: "البحث في الأطلس", exact: true });
    const search = people.getByRole("searchbox");
    await search.fill("أبو بكر");
    await people.getByRole("button", { name: /أبو بكر/ }).first().waitFor();
    await button(reopened, "إغلاق اللوحة").click();
    await beginJourney(reopened);
    const draft = await reopened.evaluate(() => fetch("/api/studio-data?snapshot=draft").then(() => "unexpected", () => "offline"));
    assert.equal(draft, "offline");
    await reopened.screenshot({ path: join(output, "offline-reopen-390.png"), fullPage: true });
    await context.setOffline(false);
    const admin = await context.newPage();
    assert.ok((await admin.goto(origin + "/admin"))?.ok());
    await status(admin, "ready");

    await page.evaluate(async () => {
      for (const name of (await caches.keys()).filter(name => name.startsWith("studio-public-"))) {
        const cache = await caches.open(name);
        for (const request of await cache.keys()) if (request.url.includes("/maps/tiles/natural-earth-ii/")) await cache.delete(request);
      }
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.clearBrowserCache");
    await context.setOffline(true);
    const neutral = await context.newPage();
    assert.ok((await neutral.goto(origin))?.ok());
    await status(neutral, "unavailable");
    assert.equal(await discovery(neutral).isEnabled(), true);
  }, "allow");
  await testPage(320, 640, "reduce", async (page, context) => {
    await context.setOffline(true);
    await assert.rejects(page.goto(origin), /ERR_INTERNET_DISCONNECTED|ERR_FAILED/);
  }, "allow");
}

async function verifyOfflineUpgrade() {
  let release = "first";
  const local = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, origin);
      assert.equal(url.origin, origin);
      const upstream = await fetch(url, { headers: { "accept-encoding": "identity" } });
      let body = Buffer.from(await upstream.arrayBuffer());
      for (const [key, value] of upstream.headers) {
        if (!["content-length", "content-encoding", "transfer-encoding", "connection", "keep-alive", "etag"].includes(key)) {
          response.setHeader(key, value);
        }
      }
      if (url.pathname.endsWith("/studio-offline-worker.js")) {
        const source = body.toString("utf8");
        const line = source.indexOf("\n");
        const config = JSON.parse(source.slice("const studioRelease = ".length, line - 1));
        if (release !== "first") config.build += "-upgrade";
        if (release === "interrupted") config.shell = "0".repeat(64);
        body = Buffer.from(`const studioRelease = ${JSON.stringify(config)};\n${source.slice(line + 1)}`);
      }
      response.writeHead(upstream.status);
      response.end(body);
    } catch {
      response.writeHead(502).end();
    }
  });
  await new Promise(resolve => local.listen(0, "127.0.0.1", resolve));
  const upgradeOrigin = `http://127.0.0.1:${local.address().port}`;
  try {
    await testPage(390, 844, "reduce", async (page, context) => {
      await page.goto(upgradeOrigin);
      await mapSettings(page).click();
      await page.locator("[data-offline-ready=true]").waitFor({ timeout: 40_000 });
      release = "interrupted";
      await page.reload();
      await mapSettings(page).click();
      await page.getByText("النسخة السابقة متاحة دون اتصال. تعذّر تجهيز التحديث.", { exact: true }).waitFor({ timeout: 40_000 });
      await context.setOffline(true);
      const offline = await context.newPage();
      assert.ok((await offline.goto(upgradeOrigin))?.ok());
      await status(offline, "ready");
      await offline.close();

      release = "restored";
      await context.setOffline(false);
      await page.reload();
      await mapSettings(page).click();
      await page.locator("[data-offline-ready=true]").waitFor({ timeout: 40_000 });
      const names = await page.evaluate(() => caches.keys());
      assert.equal(names.filter(name => name.startsWith("studio-public-")).length, 2);
      assert.ok(names.some(name => name.endsWith("-upgrade")));
    }, "allow");
  } finally {
    local.closeAllConnections();
    await new Promise(resolve => local.close(resolve));
  }
}

async function verifyRecovery() {
  await testPage(390, 844, "reduce", async (page, context) => {
    const snapshot = "**/api/studio-data?snapshot=published&acceptDataset=7";
    const tiles = "**/maps/tiles/natural-earth-ii/**";
    await context.route(snapshot, route => route.abort());
    await context.route(tiles, route => route.fulfill({ status: 404 }));
    await page.goto(origin);
    await button(page, "إعادة تحميل السجلات").waitFor();
    await status(page, "unavailable");
    await context.unroute(snapshot);
    await button(page, "إعادة تحميل السجلات").click();
    await page.locator(".atlas-search:enabled").waitFor();
    await context.unroute(tiles);
    const before = await viewport(page).getAttribute("data-center");
    await button(page, "إعادة تحميل الخلفية").click();
    await status(page, "ready");
    assert.equal(await viewport(page).getAttribute("data-center"), before);
  });
  await testPage(390, 844, "reduce", async page => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      window.allowStudioWebGL = false;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (kind.startsWith("webgl") && !window.allowStudioWebGL) return null;
        return getContext.call(this, kind, ...args);
      };
    });
    await page.goto(origin);
    const retry = button(page, "إعادة تشغيل الخريطة");
    await retry.waitFor();
    await page.locator(".atlas-search:enabled").waitFor();
    await page.evaluate(() => { window.allowStudioWebGL = true; });
    await retry.click();
    await status(page, "ready");
  });
}

async function verifyDenseLocations() {
  await testPage(1440, 900, "reduce", async (page, context) => {
    const fixture = structuredClone(published);
    const source = fixture.dataset.collections.locations[0];
    fixture.dataset.collections.locations.push(...Array.from({ length: 5000 }, (_, index) => ({
      ...source, id: `qa-location-${index}`, name: { ar: `اختبار ${index}`, en: `QA point ${index}` },
      geometry: { type: "Point", coordinates: [42, 24] }, uncertaintyArea: undefined, uncertaintyRadiusMeters: undefined,
    })));
    fixture.dataset.collections.settings = [{ atlasDisplay: { title: { ar: "اختبار الكثافة", en: "Density test" },
      initialCamera: { center: [42, 24], zoom: 5 } } }];
    await context.route("**/api/studio-data?snapshot=published&acceptDataset=7", route => route.fulfill({ json: fixture }));
    await page.goto(origin);
    await status(page, "ready");
    // A fully coincident group at the initial camera centre cannot be visually split.
    await atlas(page).click();
    const chooser = page.getByRole("region", { name: "اختيار موقع", exact: true });
    await chooser.waitFor();
    await button(chooser, "الصفحة التالية").press("Enter");
    await chooser.getByText("51–100 / 5000").waitFor();
    await chooser.getByRole("searchbox").fill("QA point 4999");
    await chooser.getByText("اختبار 4999", { exact: true }).click();
    await page.getByRole("heading", { name: "اختبار 4999", exact: true }).waitFor();
  });
}

async function verifyAdmin(width, height) {
  await testPage(width, height, "reduce", async page => {
    assert.ok((await page.goto(origin + "/admin"))?.ok());
    await status(page, "ready");
    const browse = button(page, "السجلات");
    await browse.press("Enter");
    const records = page.locator("#admin-browser");
    await records.getByLabel("المجموعة").selectOption("locations");
    await records.getByText("إضافة وأدوات", { exact: true }).click();
    await button(records, "إضافة موقع").click();
    const panel = page.locator("#admin-inspector");
    await panel.getByRole("heading", { name: "موقع جديد", exact: true }).waitFor();
    await panel.getByLabel("اسم الموقع بالعربية").fill("اختبار واجهة التحرير");
    await openEditorSection(panel, "الموضع التاريخي");
    await panel.getByLabel("نوع الهندسة التاريخية").selectOption("point");
    const lng = panel.getByLabel("خط الطول (شرق / غرب)").last();
    await lng.fill("200");
    assert.equal(await lng.getAttribute("aria-invalid"), "true");
    assert.ok(await lng.getAttribute("aria-describedby"));
    await openEditorSection(panel, "الاسم والفئة");
    await openEditorSection(panel, "الموضع التاريخي");
    assert.equal(await lng.inputValue(), "200");
    const stage = button(panel, "مراجعة وحفظ الموقع");
    const sticky = await stage.evaluate((element) => getComputedStyle(element.parentElement).position);
    assert.equal(sticky, "sticky");
    assert.equal(await panel.locator("[data-editorial-state=draft]").count(), 1);
    if (width === 320) {
      await panel.getByLabel("نوع الهندسة التاريخية").selectOption("unknown");
      await openEditorSection(panel, "الأسماء البديلة والفترة والملاحظات");
      await panel.getByLabel("نوع الفترة").selectOption("point");
      const year = panel.locator("[data-studio-field=year]");
      await year.fill("0");
      await openEditorSection(panel, "الاسم والفئة");
      await stage.click();
      const jump = button(page, "انتقال إلى الحقل").first();
      await jump.click();
      assert.equal(await year.evaluate(element => element === document.activeElement), true);
      assert.equal(await year.evaluate(element => {
        const field = element.getBoundingClientRect();
        const body = element.closest(".admin-panel-body").getBoundingClientRect();
        const actions = element.closest("form").querySelector(".admin-primary-actions").getBoundingClientRect();
        return field.top >= body.top && field.bottom <= Math.min(body.bottom, actions.top);
      }), true);
    }
    assert.ok(await samePage(page));
    await page.screenshot({ path: join(output, `admin-${width}.png`), fullPage: true });
  });
}

async function verifyEditorial() {
  const readPublished = () => fetch(editor + "/api/studio-data?snapshot=published").then(response => response.json());
  const initial = await readPublished();
  assert.equal(initial.writable, true);
  const place = initial.dataset.collections.locations.find(record => record.geometry?.type === "Point");
  assert.ok(place);
  const nameOfPlace = snapshot => snapshot.dataset.collections.locations.find(record => record.id === place.id).name.ar;
  const label = "موضع التحقق من المرحلة";
  await testPage(390, 844, "reduce", async page => {
    await page.goto(editor + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await status(page, "ready");
    await button(page, "السجلات").press("Enter");
    const records = page.locator("#admin-browser");
    await records.getByLabel("المجموعة").selectOption("locations");
    await records.getByRole("searchbox").fill(place.id);
    await records.getByText(place.name.ar, { exact: true }).click();
    const panel = page.locator("#admin-inspector");
    await panel.locator("[data-editorial-state=published]").waitFor();
    await panel.getByLabel("اسم الموقع بالعربية", { exact: true }).fill(label);
    await panel.getByText("تعديلات غير محفوظة").waitFor();
    await button(panel, "مراجعة وحفظ الموقع").click();
    await button(panel, "حفظ المسودة").click();
    await page.getByText("حُفظت المسودة محليًا.", { exact: true }).waitFor();
    await button(panel, "انتقل إلى المراجعة").click();
    const queue = panel.getByRole("region", { name: "المراجعة التحريرية" });
    await queue.getByLabel("اسم المراجع").fill("مراجع اختبار المرحلة");
    const item = queue.locator("[data-review-status=draft]");
    if (await item.getAttribute("open") === null) await item.locator(":scope > summary").click();
    await button(queue, "إرسال للمراجعة").click();
    await queue.locator("[data-review-status=in-review]").waitFor();
    assert.equal(await button(panel, "نشر المسودة").isDisabled(), true);
    await queue.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("سبب رفض في بيئة التحقق");
    await button(queue, "رفض المراجعة").click();
    await queue.locator("[data-review-status=rejected]").waitFor();
    await button(queue, "إرسال للمراجعة").click();
    await queue.locator("[data-review-status=in-review]").waitFor();
    await queue.getByLabel("راجعت التغيير ومصادره وعلاقاته").check();
    await button(queue, "اعتماد المراجعة").click();
    await queue.locator("[data-review-status=approved]").waitFor();
    assert.equal(nameOfPlace(await readPublished()), place.name.ar);
    page.once("dialog", dialog => dialog.accept());
    await button(panel, "نشر المسودة").click();
    await page.getByText("نُشرت المسودة محليًا.", { exact: true }).waitFor();
    assert.equal(nameOfPlace(await readPublished()), label);
    await page.screenshot({ path: join(output, "editorial-390.png"), fullPage: true });
    const rollback = panel.getByRole("button", { name: /استعادة النشر السابق/ });
    page.once("dialog", dialog => dialog.accept());
    await rollback.click();
    await page.getByText("استُعيدت النسخة المنشورة السابقة.", { exact: true }).waitFor();
    assert.equal(nameOfPlace(await readPublished()), place.name.ar);
  });
}

try {
  if (checks.has("ui")) for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 640]]) {
    for (const motion of ["no-preference", "reduce"]) await verifyStory(width, height, motion);
    await verifyAdmin(width, height);
    console.log(`Story, layers and Admin passed at ${width} × ${height}.`);
  }
  if (checks.has("recovery")) { await verifyRecovery(); console.log("Snapshot and terrain retry passed."); }
  if (checks.has("scale")) { await verifyDenseLocations(); console.log("The 5,000-point chooser passed."); }
  if (checks.has("offline")) { await verifyOffline(); console.log("Offline reopening passed."); }
  if (checks.has("upgrade")) { await verifyOfflineUpgrade(); console.log("Interrupted cache update and recovery passed."); }
  if (editor && checks.has("editorial")) {
    await verifyEditorial();
    console.log("Draft, rejection, approval, publication and rollback passed on the disposable editor.");
  }
} finally {
  await browser.close();
}
