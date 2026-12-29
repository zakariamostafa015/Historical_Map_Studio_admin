import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const origin = process.argv[2] ?? "http://127.0.0.1:4194";
const output = resolve(process.argv[3] ?? ".tools/ux-03/v7-browser");
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const require = createRequire(import.meta.url);
const { chromium } = require(resolve(".tools/phase-01-browser/node_modules/playwright"));
const { curationFixture } = require(resolve(".tools/tests/tests/fixtures/ux03-curation.js"));
const { createStudioHttp } = require(resolve(".tools/tests/src/services/studio/http.js"));
const { StudioWorkspace } = require(resolve(".tools/tests/src/services/studio/workspace.js"));
const root = await mkdtemp(join(tmpdir(), "hms-ux03-browser-"));
await mkdir(output, { recursive: true });
const seed = curationFixture();
const store = new StudioWorkspace(root, seed);
const studio = createStudioHttp(seed, { origin, read: (kind, revision) => store.read(kind, revision),
  checkWriterVersion: capability => store.checkWriterVersion(capability),
  run: async (operation, capability) => {
    if (operation.operation === "publish" || operation.operation === "rollback-publication" || operation.operation === "apply-import") {
      throw new Error("A release operation is outside this browser rehearsal.");
    }
    return store.run(operation, capability);
  },
});
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const widths = [[1440, 900], [390, 844], [320, 640], [375, 812], [430, 932], [768, 1024]];
const results = [];
const requests = [];
const consoleErrors = [];
let legacy;

try {
  for (const [width, height] of widths) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1000, isMobile: width < 1000,
      reducedMotion: width < 1000 ? "reduce" : "no-preference", serviceWorkers: "block" });
    await context.route("**/*", async route => {
      const incoming = route.request();
      const url = new URL(incoming.url());
      if (url.origin !== origin) {
        requests.push(url.origin + url.pathname);
        return route.abort();
      }
      if (url.pathname !== "/api/studio-data") return route.continue();
      const incomingHeaders = await incoming.allHeaders();
      // Browser and adapter share this test-only origin. Browser headers still
      // determine locality. Playwright's request API does not preserve Host.
      const request = new Request(url, { method: incoming.method(), headers: { ...incomingHeaders, host: url.host },
        body: incoming.postData() ?? undefined });
      const response = await (incoming.method() === "POST" ? studio.write(request) : studio.read(request));
      return route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
    });
    const page = await context.newPage();
    page.on("pageerror", error => consoleErrors.push(error.message));
    const size = `${width}x${height}`;
    await page.goto(origin);
    const home = page.getByRole("list", { name: "مختارات الأطلس" });
    await home.getByRole("heading", { name: "مسار استكشاف للاختبار" }).waitFor();
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    await page.locator("canvas.maplibregl-canvas").waitFor({ state: "attached" });
    assert.equal(await page.locator("canvas.maplibregl-canvas").count(), 1);
    await page.screenshot({ path: join(output, `atlas-home-${size}.png`) });
    await home.getByRole("button", { name: /ابدأ الاستكشاف/ }).click();
    assert.match(page.url(), /#path=ux03-test-path&step=ux03-start$/);
    await page.getByRole("button", { name: "الخطوة التالية" }).click();
    assert.match(page.url(), /step=ux03-end$/);
    await page.goBack();
    await page.getByRole("heading", { name: "الشخصية المختارة", exact: true }).waitFor();
    await page.getByRole("button", { name: "افتح السجل", exact: true }).click();
    const mini = page.locator(".character-profile .mini-genealogy");
    await mini.locator("summary").waitFor();
    assert.equal(await mini.getAttribute("open"), null);
    if (width === 1440) {
      await mini.locator("summary").focus();
      await page.keyboard.press("Enter");
    } else await mini.locator("summary").tap();
    assert.equal(await mini.locator("ol > li").count(), 4);
    assert.equal(await mini.locator("ol > li").last().locator("strong").textContent(), "الشخصية المختارة");
    await mini.locator("summary").evaluate(element => element.scrollIntoView({ block: "start" }));
    await page.screenshot({ path: join(output, `mini-genealogy-${size}.png`) });
    await mini.getByRole("button", { name: "عرض نص الاستشهاد" }).last().click();
    await page.goBack();
    await mini.locator("ol").waitFor();
    await mini.getByRole("button", { name: "افتح شجرة الأنساب الكاملة" }).click();
    await page.getByRole("region", { name: "شجرة القرابة" }).waitFor();
    await page.goBack();
    await mini.getByRole("button", { name: "افتح شجرة الأنساب الكاملة" }).waitFor();
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-family-opener")), true);
    await page.reload();
    await mini.locator("summary").waitFor();
    assert.equal(await mini.getAttribute("open"), null);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    results.push({ size, public: "single map, curated path and Back, citation, exact ancestry, focus return and reload" });

    await page.goto(origin + "/admin");
    await page.getByRole("button", { name: "مختارات الأطلس", exact: true }).first().click();
    const curation = page.locator(".admin-curation-workspace");
    await curation.getByText("المختارات وترتيب ظهورها", { exact: true }).waitFor();
    const row = curation.locator('[data-home-row="ux03-test-path"]');
    await row.locator("summary").first().click();
    const field = row.getByRole("textbox", { name: /^العنوان \(/ });
    const value = await field.inputValue();
    await field.fill("عنوان خاص لا يظهر للزائر");
    if (width <= 768) await curation.getByRole("button", { name: "معاينة الزائر", exact: true }).click();
    const preview = curation.locator(".admin-curation-preview");
    await preview.getByRole("heading", { name: "عنوان خاص لا يظهر للزائر" }).waitFor();
    await preview.getByRole("combobox", { name: "المعاينة", exact: true }).selectOption("saved");
    await preview.getByRole("heading", { name: value, exact: true }).waitFor();
    await preview.getByRole("combobox", { name: "المعاينة", exact: true }).selectOption("review");
    await preview.getByText("لا توجد مراجعة متاحة لهذا العرض.").waitFor();
    await preview.getByRole("combobox", { name: "المعاينة", exact: true }).selectOption("published");
    await preview.getByRole("heading", { name: "مسار استكشاف للاختبار", exact: true }).waitFor();
    if (width <= 768) await curation.getByRole("button", { name: "التحرير", exact: true }).click();
    await page.screenshot({ path: join(output, `studio-curation-${size}.png`) });
    if (width === 768) {
      await curation.getByRole("button", { name: "أضف إلى التغييرات" }).click();
      await curation.getByRole("button", { name: "حفظ المسودة" }).click();
      await page.getByText("حُفظت المسودة محليًا.").waitFor();
      const published = await store.read("published");
      const saved = await store.read("draft");
      assert.equal(published.revision, 0);
      assert.equal(saved.dataset.collections["home-curations"][0].items[0].title.ar, "عنوان خاص لا يظهر للزائر");
      await curation.getByRole("button", { name: "التغييرات والمراجعة" }).click();
      await page.getByRole("textbox", { name: "اسم المراجع" }).fill("مراجع تجربة مختارات الأطلس");
      const review = page.locator('[data-review-record="home-curations:atlas-home"][data-review-status]');
      await review.locator("summary").first().click();
      await review.getByRole("button", { name: "إرسال للمراجعة" }).click();
      await page.locator('[data-review-record="home-curations:atlas-home"][data-review-status="in-review"]').waitFor();
      await page.getByRole("button", { name: "الخريطة", exact: true }).first().click();
      await page.getByRole("button", { name: "مختارات الأطلس", exact: true }).first().click();
      await curation.getByRole("button", { name: "معاينة الزائر", exact: true }).click();
      await preview.getByRole("combobox", { name: "المعاينة", exact: true }).selectOption("review");
      await preview.getByRole("heading", { name: "عنوان خاص لا يظهر للزائر", exact: true }).waitFor();
      const inReview = await store.read("draft");
      assert.equal(inReview.revision, saved.revision);
      assert.equal(inReview.reviews.find(row => row.target.collection === "home-curations").status, "in-review");
      assert.equal((await store.read("published")).revision, 0);
      results.push({ size, review: "saved curation submitted at its exact revision and previewed privately" });
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    results.push({ size, admin: "working, saved, published and unavailable review previews with private input" });
    await context.close();
  }
  assert.ok(!requests.some(url => url.includes("private.example.org")), "restricted media must never be requested");
  assert.deepEqual(consoleErrors, []);
  const compiled = resolve(".tools/ux-03/legacy-v6/src/services/studio");
  const { createStudioClient } = require(join(compiled, "client.js"));
  const { StudioWorkspace: LegacyWorkspace } = require(join(compiled, "workspace.js"));
  const inventory = async () => Promise.all((await readdir(root)).sort().map(async name => [name, await readFile(join(root, name), "utf8")]));
  const before = await inventory();
  const readOnly = async path => studio.read(new Request(new URL(path, origin), { headers: { host: new URL(origin).host } }));
  const oldClient = createStudioClient(readOnly);
  const compatible = await oldClient.read("published");
  assert.equal(compatible.revision, 0);
  assert.equal(compatible.dataset.schemaVersion, 6);
  assert.equal(compatible.writable, false);
  assert.equal(compatible.dataset.collections["home-curations"], undefined);
  await assert.rejects(oldClient.read("draft"), { code: "unsupported_snapshot_version" });
  await assert.rejects(new LegacyWorkspace(root, curationFixture(6)).read("draft"), { code: "corrupt_workspace" });
  assert.deepEqual(await inventory(), before);
  legacy = { client: "compatible v6 published revision 0; private v7 refused",
    writer: "pre-v7 generation reader refused a v7 fixture initialized for private editing", preserved: true };
} finally {
  await browser.close();
  await writeFile(join(output, "results.json"), JSON.stringify({ browser: browser.version(), origin, results, requests, consoleErrors, legacy }, null, 2));
}
