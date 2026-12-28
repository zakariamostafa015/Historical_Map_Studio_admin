import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const output = process.argv[2];
assert.ok(output, "Supply a local evidence directory.");
await mkdir(output, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM });
const report = { browser: browser.version(), proposal: "v0.1", viewports: [], functional: [] };
const sizes = [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]];
const button = (page, name) => page.getByRole("button", { name, exact: true });

async function show(page, view, state = "") {
  await page.goto(new URL(`./proposal.html?view=${view}&state=${state}`, import.meta.url).href);
  await page.evaluate(() => document.fonts.ready);
  const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, rtl: document.dir === "rtl",
    overflow: document.documentElement.scrollWidth - innerWidth,
    mapHeight: document.querySelector(".map").getBoundingClientRect().height }));
  assert.equal(viewport.rtl, true);
  assert.equal(viewport.overflow, 0, `Reflow at ${viewport.width} for ${view} ${state}`);
  return viewport;
}
async function shot(page, name, fullPage = false) {
  await page.screenshot({ path: resolve(output, `${name}.png`), animations: "disabled", fullPage });
}

try {
  for (const [width, height] of sizes) {
    const phone = width <= 430;
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar", hasTouch: phone,
      isMobile: phone, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("requestfailed", request => errors.push(request.url()));
    const key = `${width}x${height}`;
    try {
      const view = await show(page, "atlas");
      report.viewports.push({ ...view, view: "atlas" });
      assert.ok(view.mapHeight >= height * .7, `Terrain at ${key}`);
      await shot(page, `proposal-atlas-${key}`);

      const studio = await show(page, "studio");
      report.viewports.push({ ...studio, view: "studio" });
      if (width !== 390 && width !== 1440) continue;
      await shot(page, `proposal-studio-${key}`, true);
      const locator = page.getByRole("textbox", { name: "موضع الاستشهاد" });
      await locator.fill("");
      await button(page, "حفظ المسودة").click();
      assert.equal(await locator.getAttribute("aria-invalid"), "true");
      await locator.fill("ص. ٤٣");
      await button(page, "حفظ المسودة").click();
      assert.equal(await page.locator("#conflict").isVisible(), true);
      await shot(page, `proposal-conflict-${key}`, true);
      await button(page, "قارن مع ر٨").click();
      await page.keyboard.press("Escape");
      assert.equal(await locator.inputValue(), "ص. ٤٣");
      await page.locator("#asset").selectOption("restricted");
      assert.match(await page.locator("#preview-asset").innerText(), /الصورة مقيّدة/);
      await shot(page, `proposal-private-working-${key}`, true);
      await button(page, "المسودة").click();
      assert.match(await page.locator("#preview-state").innerText(), /ر٧ بانتظار المراجعة/);
      await shot(page, `proposal-private-saved-${key}`, true);
      await button(page, "المنشور").click();
      assert.match(await page.locator("#preview-state").innerText(), /ر٤ لم يتغير/);
      assert.equal(await button(page, "نشر").isDisabled(), true);
      await shot(page, `proposal-published-${key}`, true);

      await show(page, "media");
      assert.equal(await page.locator(".media-stage img").evaluate(image => image.complete && image.naturalWidth > 0), true);
      await shot(page, `proposal-media-${key}`, true);
      await show(page, "atlas", "pending");
      await shot(page, `proposal-pending-${key}`);
      const query = page.getByRole("searchbox", { name: "شخصية أو مكان أو حدث أو رحلة" });
      await query.fill("غير متصل");
      await button(page, "إعادة المحاولة").waitFor();
      await query.fill("نتيجة غير موجودة");
      await page.getByText("لم نجد سجلات مطابقة.").waitFor();
      await query.fill("أبو بكر");
      const result = button(page, "أبو بكر الصدّيق الشخصيات · الاسم والشواهد");
      await result.waitFor();
      if (phone) await result.tap();
      else await result.press("Enter");
      assert.equal(await page.getByText("pp. 28–56", { exact: true }).isVisible(), true);
      await shot(page, `proposal-evidence-${key}`);
      await button(page, "العودة").press("Enter");
      assert.equal(await result.evaluate(element => document.activeElement === element), true);
      assert.equal(await query.inputValue(), "أبو بكر");
      await page.keyboard.press("Escape");
      assert.equal(await button(page, "البحث في الأطلس").evaluate(element => document.activeElement === element), true);
      await button(page, "كيف أستخدم الأطلس؟").click();
      assert.equal(await page.getByRole("dialog").isVisible(), true);
      await page.keyboard.press("Escape");
      assert.equal(await button(page, "كيف أستخدم الأطلس؟").evaluate(element => document.activeElement === element), true);
      report.functional.push({ width, search: ["pending", "offline", "empty", "result", "return"], editor: ["invalid", "conflict", "retained input", "restricted fallback", "three previews", "release disabled"], helpFocusReturn: true });
    } finally {
      await page.close();
    }
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "proposal.json"), JSON.stringify(report, null, 2) + "\n");
}
