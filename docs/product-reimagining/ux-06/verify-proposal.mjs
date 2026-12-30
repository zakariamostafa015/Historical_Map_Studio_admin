import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { openAdminScope, openEditorSection } from "../../../scripts/editorial-qa.mjs";

const origin = process.argv[2] ?? "http://127.0.0.1:4236";
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/u);
const require = createRequire(import.meta.url);
const playwrightPath = resolve(".tools/phase-01-browser/node_modules/playwright");
const { chromium } = require(playwrightPath);
const output = resolve("docs/evidence/product-reimagining/UX-06");
const proposal = pathToFileURL(resolve("docs/product-reimagining/ux-06/proposal.html")).href;
const { readCanonicalDataset } = await import("../../../scripts/canonical-dataset.mjs");
const fixtureText = JSON.stringify(readCanonicalDataset());
const packageResponse = await fetch(origin + "/api/studio-data?snapshot=published");
const packaged = await packageResponse.json();
assert.equal(packaged.kind, "published");
assert.equal(packaged.revision, 0);
assert.equal(packaged.writable, false);
assert.equal(packaged.dataset.schemaVersion, 7);
assert.equal((await fetch(origin + "/api/studio-data?snapshot=draft")).status, 403);
const fixture = JSON.parse(fixtureText);
assert.equal(fixture.schemaVersion, 7);
const receipt = { node:process.version, playwright:require(resolve(playwrightPath,"package.json")).version,
  published:{ revision:packaged.revision,schema:packaged.dataset.schemaVersion,writable:packaged.writable },
  staticFixtureSha256:createHash("sha256").update(fixtureText).digest("hex"), baseline:[], proposal:[], errors:[] };
const button = (view, name) => view.getByRole("button", {name, exact:true});
const widths = [[1440,900],[390,844],[320,640],[375,812],[430,932],[768,1024]];
await mkdir(output, { recursive:true });
const browser = await chromium.launch({executablePath:process.env.STUDIO_CHROMIUM,args:["--enable-unsafe-swiftshader"]});
receipt.browser = browser.version();

async function shot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path:resolve(output, name + ".png"),animations:"disabled"});
}

async function snapshot(page) {
  return page.evaluate(() => ({dir:document.documentElement.dir,
    overflow:document.documentElement.scrollWidth - innerWidth,
    reduced:matchMedia("(prefers-reduced-motion: reduce)").matches }));
}

async function baseline(page, suffix, kind) {
  const context = page.context();
  // Use only the loopback build. For the v7 layout, supply the existing static fixture in the browser.
  await context.route("**/*", async route => {
    const request = route.request();
    if (request.method() !== "GET" || new URL(request.url()).origin !== origin) return route.abort();
    const url = new URL(request.url());
    if (kind === "fixture" && url.pathname === "/api/studio-data" && url.searchParams.get("snapshot") === "published") {
      return route.fulfill({json:{...packaged,dataset:fixture}});
    }
    return route.continue();
  });
  const id = kind === "fixture" ? "asma-bint-abi-bakr" : "umar-ibn-al-khattab";
  if (kind === "packaged" && !packaged.dataset.collections.characters.some(person => person.id === id)) {
    await page.goto(origin + "/#family=abu-bakr-al-siddiq");
  } else await page.goto(origin + "/#family=" + id);
  const view = page.locator(".family-explorer:visible");
  await view.waitFor();
  if (kind === "fixture") {
    await view.locator('[data-person-id="abu-bakr-al-siddiq"]').waitFor();
    await shot(page, "baseline-family-" + suffix);
    await button(view, "عرض قائمة القرابة").click();
    assert.equal(await view.locator(".family-branches").getAttribute("data-family-layout"), "list");
    await view.locator(".family-branches .family-evidence summary").first().click();
    await view.locator(".family-branches .family-evidence[open]").first().waitFor();
    if (suffix === "390x844") await shot(page, "baseline-list-" + suffix);
    await page.goto(origin + "/admin");
    await button(page.getByRole("navigation", {name:"مساحات الإدارة"}), "السجلات").click();
    const records = await openAdminScope(page, "characters");
    await records.getByRole("button", {name:/أسماء بنت أبي بكر/u}).first().click();
    const panel = page.locator("#admin-inspector");
    const section = await openEditorSection(panel, "ادعاءات القرابة");
    await section.locator('[data-studio-record="abu-bakr-asma"] > summary').click();
    await section.locator('[data-studio-field="parentRole"]').waitFor();
    await shot(page, "baseline-editor-" + suffix);
  } else {
    await view.getByText("لا توجد روابط قرابة موثقة في سجل الشخصية.").waitFor();
  }
  receipt.baseline.push({suffix,kind,baselinePerson:kind === "fixture" ? id : "abu-bakr-al-siddiq",...await snapshot(page)});
}

async function verifyProposal(page, suffix, width) {
  const touch = width <= 430;
  const pair = width === 1440 || width === 390;
  const choose = control => touch ? control.tap() : control.click();
  async function fit() { assert.deepEqual(await snapshot(page), {dir:"rtl",overflow:0,reduced:true}); }
  await page.goto(proposal);
  await fit();
  assert.equal(await button(page, touch ? "القائمة" : "الشجرة").getAttribute("aria-pressed"), "true");
  const branch = button(page, "توسيع فرع الخطاب");
  const initialEvidence = button(page, "عرض دليل الخطاب بن نفيل");
  assert.ok((await initialEvidence.boundingBox()).height >= 44);
  await shot(page, "proposal-family-" + suffix);
  await choose(branch);
  assert.equal(await button(page, "طي فرع الخطاب").getAttribute("aria-expanded"), "true");
  await page.locator("#node-ancestor").waitFor();
  await choose(button(page, "الشجرة"));
  await choose(button(page, "ملاءمة العرض"));
  assert.equal(await button(page, "ملاءمة العرض").getAttribute("aria-pressed"), "true");
  await choose(button(page, "توسيط"));
  assert.ok(await page.locator("#node-ur").evaluate(node => node === document.activeElement));
  if (pair) await shot(page, "proposal-expanded-" + suffix);
  await choose(button(page, "القائمة"));
  const search = page.getByRole("searchbox", {name:"ابحث في العائلة"});
  await search.fill("نُفَيل");
  await search.press("ArrowDown");
  await page.locator('[data-result="ancestor"]').waitFor();
  if (touch) await choose(page.locator('[data-result="ancestor"]'));
  else await page.keyboard.press("Enter");
  assert.ok(await page.locator("#node-ancestor").evaluate(node => node === document.activeElement));
  const dispute = button(page.locator(".list"), "قولان حول والد حنتمة");
  await choose(dispute);
  const detail = page.getByRole("dialog");
  await detail.getByText("هشام بن المغيرة", {exact:true}).waitFor();
  assert.equal(await detail.locator("article a").count(), 2);
  await fit();
  if (pair) await shot(page, "proposal-dispute-" + suffix);
  if (touch) await choose(button(detail,"العودة"));
  else await page.keyboard.press("Escape");
  await detail.waitFor({state:"hidden"});
  assert.ok(await dispute.evaluate(node => node === document.activeElement));
  await choose(button(page, "المسار إلى نفيل"));
  assert.equal(await detail.locator("article").count(), 2);
  await page.goBack();
  await detail.waitFor({state:"hidden"});
  assert.equal(await search.inputValue(), "نُفَيل");
  await page.locator("#scenario").selectOption("restricted");
  await page.getByText("شارة اسمية · الوسيط مقيّد ولا تُضمّن صورته.").waitFor();
  assert.equal(await page.locator("img").count(), 0);
  if (pair) await shot(page, "proposal-restricted-" + suffix);
  await choose(button(page,"تغيير الشخصية"));
  await choose(button(page,"سعد بن عبادة · مثال فجوة البيانات"));
  await page.getByText("لا توجد صلة والدية موثّقة في بيانات المثال").waitFor();
  await page.locator("#scenario").selectOption("loading");
  await page.getByText("جارٍ تحميل صلات القرابة…").waitFor();
  await page.locator("#scenario").selectOption("error");
  await choose(button(page,"إعادة المحاولة"));
  await page.locator("#scenario").selectOption("offline");
  await page.getByText(/تُعرض نسخة محفوظة/).waitFor();
  await page.locator("#scenario").selectOption("ready");

  await choose(button(page,"الاستوديو"));
  await fit();
  if (pair) await shot(page, "proposal-editor-" + suffix);
  await page.locator("#to").selectOption("azim");
  await page.getByRole("alert").getByText(/تُنشئ هذه الصلة حلقة نسب/).waitFor();
  assert.equal(await button(page,"حفظ المسودة").isEnabled(), false);
  if (pair) {
    await page.locator("#cycle").scrollIntoViewIfNeeded();
    await shot(page, "proposal-cycle-" + suffix);
  }
  await page.locator("#to").selectOption("salim");
  await page.locator("#locator").fill("");
  assert.equal(await page.locator("#locator").getAttribute("aria-invalid"), "true");
  await page.locator("#locator").fill("ص ١٧، السطر ٤");
  await choose(button(page,"معاينة الأثر"));
  assert.match(await page.locator("#scope-label").innerText(), /غير محفوظة/u);
  assert.equal(await page.locator(".preview-person").count(), 2);
  assert.match(await page.locator("#preview-content").innerText(), /ص ١٧، السطر ٤/u);
  await choose(button(page,"المسودة المحفوظة"));
  assert.match(await page.locator("#preview-content").innerText(), /ص ١٧، السطر ٣/u);
  await choose(button(page,"المنشورة"));
  assert.match(await page.locator("#preview-content").innerText(), /ص ١٧، السطر ٢/u);
  if (pair) await shot(page, "proposal-preview-" + suffix);
  if (width <= 950) {
    await choose(button(page,"العودة إلى الحقل"));
    assert.ok(await button(page,"معاينة الأثر").evaluate(node => node === document.activeElement));
  }
  await choose(button(page,"حفظ المسودة"));
  await page.getByText("حُفظت المسودة في هذه المعاينة.").waitFor();
  await choose(button(page,"إزالة الادعاء"));
  await detail.getByText("يختفي مسار سالم إلى عاصم عبر زيد.").waitFor();
  if (pair) await shot(page, "proposal-removal-" + suffix);
  await choose(button(detail,"إزالة من نسخة العمل"));
  await detail.waitFor({state:"hidden"});
  await choose(button(page,"إلغاء التعديلات"));
  await page.getByText("أُعيدت الحقول إلى المسودة المحفوظة.").waitFor();
  await page.locator("#scenario").selectOption("conflict");
  await page.locator("#locator").fill("ص ١٧، السطر ٥");
  await choose(button(page,"حفظ المسودة"));
  await detail.getByText(/احتُفظ بتغييراتك للمقارنة/).waitFor();
  if (pair) await shot(page, "proposal-conflict-" + suffix);
  await choose(button(detail,"العودة"));
  await detail.waitFor({state:"hidden"});
  assert.equal(await page.locator("#locator").inputValue(), "ص ١٧، السطر ٥");
  await fit();
  receipt.proposal.push({suffix,touch,zeroOverflow:true,checks:"branch, list/tree, focus, search, dispute, derived path, states, cycle, locator, three scopes, removal, stale conflict"});
}

try {
  for (const [width,height] of widths) {
    const suffix = `${width}x${height}`;
    const pageOptions = {viewport:{width,height},locale:"ar",reducedMotion:"reduce",hasTouch:width <= 430,serviceWorkers:"block"};
    if (width === 1440 || width === 390) {
      for (const kind of ["packaged","fixture"]) {
        const page = await browser.newPage(pageOptions);
        await baseline(page, suffix, kind);
        await page.context().close();
      }
    }
    const page = await browser.newPage(pageOptions);
    page.on("pageerror", error => receipt.errors.push(error.message));
    await verifyProposal(page, suffix, width);
    await page.context().close();
  }
  assert.deepEqual(receipt.errors, []);
} finally {
  await browser.close();
  await writeFile(resolve(output,"proposal-receipt.json"), JSON.stringify(receipt,null,2) + "\n");
}
console.log(`Verified ${receipt.baseline.length} baseline and ${receipt.proposal.length} proposal runs.`);
