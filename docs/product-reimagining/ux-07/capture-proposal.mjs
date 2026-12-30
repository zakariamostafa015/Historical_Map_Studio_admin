import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [origin, output] = process.argv.slice(2);
assert.match(origin ?? "", /^http:\/\/127\.0\.0\.1:\d+$/u);
assert.ok(output);
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM });
const sizes = [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]];
const report = { browser: browser.version(), node: process.version, runs: [] };
await mkdir(output, { recursive: true });
try {
  for (const [width, height] of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar", hasTouch: width < 500,
      reducedMotion: "reduce", serviceWorkers: "block" });
    await context.route("**/*", route => route.request().method() === "GET" && new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const shot = async label => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: resolve(output, `proposed-${label}-${width}x${height}.png`), animations: "disabled" });
    };
    const eventCard = id => page.locator(`[data-record="${id}"]`);
    await page.goto(origin);
    await eventCard("event-hijrah-to-medina").waitFor();
    if (width === 1440 || width === 390) await shot("two");
    await page.goto(origin + "/?roster=four");
    await eventCard("event-hijrah-to-medina").waitFor();
    assert.equal(await eventCard("event-hijrah-to-medina").locator(".cell").count(), 4);
    await eventCard("event-hijrah-to-medina").getByText("لا يوجد دور مسجّل في هذا الحدث.", { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await shot("four");
    await page.locator("#kinship").scrollIntoViewIfNeeded();
    const roster = page.locator("#roster");
    assert.ok((await roster.boundingBox()).y >= 0);
    await page.getByRole("button", { name: /إدارة القائمة/ }).click();
    assert.ok(await page.getByRole("button", { name: "إضافة شخصية" }).isDisabled());
    await page.getByRole("button", { name: "استبدال", exact: true }).last().click();
    await page.getByRole("searchbox").fill("عمر");
    await page.getByRole("dialog").getByRole("button", { name: "عمر بن الخطاب", exact: true }).click();
    await roster.getByText("عمر بن الخطاب", { exact: true }).waitFor();
    if (width === 1440 || width === 390) {
      await page.goto(origin + "/?roster=abyssinia");
      const evidence = page.getByRole("button", { name: "شاهد الصلة", exact: true });
      await evidence.click();
      await page.getByRole("dialog").getByText("الشواهد والمصادر", { exact: true }).waitFor();
      await shot("relationship");
      await page.keyboard.press("Escape");
      assert.equal(await evidence.evaluate(button => button === document.activeElement), true);
      await page.goto(origin + "/?view=studio");
      const roles = eventCard("event-uthman-siege");
      await roles.locator('[data-edit="ux07-uthman-siege-ali"]').click();
      await page.getByRole("dialog").getByText(/٤٢٣/).waitFor();
      await page.getByRole("button", { name: "جرّب إزالة الشاهد من نسخة العمل" }).click();
      await page.getByText("تعديل محلي غير محفوظ · استشهاد واحد ناقص في دور علي.", { exact: true }).waitFor();
      await shot("studio");
      for (const name of ["المسودة المحفوظة", "النسخة المنشورة"]) {
        await page.getByRole("button", { name, exact: true }).click();
        await page.getByText(/هذا النطاق يستخدم الشاهد المسجّل/).waitFor();
      }
      await page.getByRole("button", { name: "نسخة العمل", exact: true }).click();
      await roles.locator('[data-edit="ux07-uthman-siege-ali"]').click();
      await page.getByRole("button", { name: "أعد الشاهد في نسخة العمل", exact: true }).click();
      assert.equal(await page.getByText(/استشهاد واحد ناقص/).count(), 0);
      await page.goto(origin + "/?case=error");
      await page.getByRole("alert").getByRole("button", { name: "أعد المحاولة" }).click();
      await eventCard("event-hijrah-to-medina").waitFor();
    }
    assert.deepEqual(errors, []);
    report.runs.push({ width, height, fourPersonLimit: true, replacement: true, errors });
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "proposal.json"), JSON.stringify(report, null, 2) + "\n");
}
