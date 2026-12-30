import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const output = resolve("docs/evidence/product-reimagining/UX-07/shared-tree");
const url = pathToFileURL(resolve("docs/product-reimagining/ux-07/shared-tree-proposal.html")).href;
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM });
const report = { browser: browser.version(), node: process.version, checks: [] };
await mkdir(output, { recursive: true });

try {
  for (const [width, height] of [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar", hasTouch: width < 500, reducedMotion: "reduce" });
    await context.route(/^https?:/u, route => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const screenshot = async label => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: resolve(output, `${label}-${width}x${height}.png`), animations: "disabled" });
    };
    await page.goto(url);
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    assert.equal(await page.locator("#roster .person").count(), 4);
    assert.equal(await page.locator(".cluster").count(), 2);
    assert.equal(await page.locator(".spouse button").count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await screenshot("historical");
    const marriage = page.getByRole("button", { name: "عثمان بن عفان ورقية بنت محمد", exact: true });
    if (width < 500) await marriage.tap();
    else await marriage.press("Enter");
    const proof = page.getByRole("dialog", { name: "شاهد الصلة", exact: true });
    await proof.getByText("ج ١، ص ٣٢١–٣٢٢ · أول الهجرة", { exact: true }).waitFor();
    if (width === 1440 || width === 390) await screenshot("evidence");
    await page.keyboard.press("Escape");
    assert.equal(await marriage.evaluate(button => button === document.activeElement), true);
    await page.getByRole("button", { name: "المسارات النصية", exact: true }).click();
    assert.equal(await page.locator(".text-routes li").count(), 3);
    await page.goto(url + "?case=ancestor");
    assert.equal(await page.locator(".node.ancestor").count(), 1);
    assert.equal(await page.locator(".branch").count(), 2);
    if (width === 1440 || width === 390) await screenshot("shared-ancestor");
    await page.goto(url + "?case=separate");
    assert.equal(await page.locator("[data-edge]").count(), 0);
    await page.getByText("لا يظهر مسار نسب مشترك بين عثمان وعلي في السجلات المتاحة.").waitFor();
    if (width === 1440 || width === 390) {
      await screenshot("separate");
      await page.goto(url + "?view=studio");
      await page.getByRole("button", { name: "النسخة المنشورة", exact: true }).click();
      await page.getByRole("button", { name: "قراءة الشاهد", exact: true }).click();
      await page.getByText("prophet-ruqayya", { exact: true }).waitFor();
      await screenshot("studio");
    }
    assert.deepEqual(errors, []);
    report.checks.push({ width, height, historicBranches: 2, ancestorNodes: 1, evidenceFocusReturn: true,
      textPaths: 3, independentBranches: true, errors });
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "review.json"), JSON.stringify(report, null, 2) + "\n");
}
