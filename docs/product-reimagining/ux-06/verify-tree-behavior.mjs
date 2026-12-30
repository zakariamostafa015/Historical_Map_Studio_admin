import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const origin = process.argv[2];
assert.match(origin ?? "", /^http:\/\/127\.0\.0\.1:\d+$/u);
const endpoint = origin + "/api/studio-data";
const read = await (await fetch(endpoint + "?snapshot=published")).json();
assert.equal(read.kind, "published");
assert.equal(read.writable, false);
assert.equal((await fetch(endpoint + "?snapshot=draft")).status, 403);
const { readCanonicalDataset } = await import("../../../scripts/canonical-dataset.mjs");
const dataset = readCanonicalDataset();
const collections = dataset.collections;
const stamp = { schemaVersion:1, createdAt:"2026-12-30T00:00:00Z", updatedAt:"2026-12-30T00:00:00Z", revision:1, editorialStatus:"published" };
collections.sources.push({ ...stamp, id:"ux06-source", kind:"dataset", title:{ ar:"مصدر اصطناعي لاختبار النسب" }, authors:[], rights:"Synthetic QA" });
collections.citations.push({ ...stamp, id:"ux06-citation", sourceId:"ux06-source", claim:{ar:"صلة خيالية لاختبار النسب"}, locator:{kind:"page",value:"ورقة اختبار ١"} });
function person(id, ar) {
  collections.characters.push({ ...stamp, id, name:{ar}, color:"#50776a", aliases:[], citationIds:["ux06-citation"] });
}
person("ux06-shared", "الأصل المشترك التجريبي");
person("ux06-other", "الأصل المنفصل التجريبي");
for (const [branch, label, first] of [["a","الفرع ألف","ux06-shared"],["b","الفرع باء","ux06-shared"],["c","الفرع جيم","ux06-other"]]) {
  let parent = first;
  for (let level = 1; level <= 9; level++) {
    const child = `ux06-${branch}-${level}`;
    person(child, `${label} ${level}`);
    collections["relationship-claims"].push({ ...stamp, id:`${child}-edge`, kind:"parentage", confidence:"documented", parentRole:"father",
      fromPersonId:parent, toPersonId:child, citationIds:["ux06-citation"] });
    parent = child;
  }
}

const require = createRequire(import.meta.url);
const harness = resolve(".tools/phase-01-browser/node_modules/playwright");
const { chromium } = require(harness);
const output = resolve("docs/evidence/product-reimagining/UX-06/visual-fit");
await mkdir(output,{recursive:true});
const browser = await chromium.launch({ executablePath:process.env.STUDIO_CHROMIUM, args:["--enable-unsafe-swiftshader"] });
const receipt = {node:process.version,playwright:require(resolve(harness,"package.json")).version,browser:browser.version(),fixtureSize:collections.characters.length,runs:[]};
try {
  for (const [width,height] of [[1440,900],[390,844],[320,640],[375,812],[430,932],[768,1024]]) {
    const touch = width < 500;
    const context = await browser.newContext({viewport:{width,height},locale:"ar",hasTouch:touch,reducedMotion:"reduce",serviceWorkers:"block"});
    const page = await context.newPage();
    const errors = [];
    let serveFixture = true;
    page.on("pageerror",error => errors.push(error.message));
    await context.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() !== "GET" || url.origin !== origin) return route.abort();
      if (serveFixture && url.pathname === "/api/studio-data" && url.searchParams.get("snapshot") === "published") {
        return route.fulfill({json:{...read,dataset}});
      }
      return route.continue();
    });
    await page.goto(origin + "/#family=ux06-a-7");
    const family = page.locator(".family-overview:visible");
    const tree = family.getByRole("region", {name:"الشجرة الكاملة"});
    await tree.waitFor();
    const suffix = `${width}x${height}`;
    const shot = name => page.screenshot({path:resolve(output,`${name}-${suffix}.png`),animations:"disabled"});
    const choose = id => {
      const button = tree.locator(`[data-person-id="${id}"]`);
      return touch ? button.tap() : button.press("Enter");
    };
    const readFit = () => tree.evaluate(async element => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const view = element.getBoundingClientRect();
      const nodes = [...element.querySelectorAll("[data-person-id]")].map(node => node.getBoundingClientRect());
      return {
        nodes:nodes.length,
        allVisible:nodes.every(node => node.width > 0 && node.height > 0 &&
          node.left >= Math.max(0,view.left) && node.top >= Math.max(0,view.top) &&
          node.right <= Math.min(innerWidth,view.right) && node.bottom <= Math.min(innerHeight,view.bottom)),
        hasScroll:element.scrollWidth - element.clientWidth > 1 || element.scrollHeight - element.clientHeight > 1,
        fit: element.dataset.familyFit === "true",
      };
    });
    const verifyFit = async () => assert.deepEqual(await readFit(),{
      nodes:collections.characters.length,allVisible:true,hasScroll:false,fit:true,
    });
    // Verify both axes of the live layout, including the bounds of individual nodes.
    await tree.locator("[data-person-id]").first().waitFor();
    await verifyFit();
    assert.equal(await tree.locator("[data-person-id]").count(), collections.characters.length);
    assert.equal(await tree.locator('[aria-pressed="true"]').count(),0);
    await shot("default");
    await choose("ux06-a-7");
    assert.equal(await tree.locator('[aria-pressed="true"]').count(),1);
    assert.equal(await tree.locator('[data-person-id="ux06-c-9"]').getAttribute("data-family-dimmed"),"true");
    await verifyFit();
    const pair = width === 1440 || width === 390;
    if (pair) await shot("one-selected");
    await choose("ux06-b-9");
    const result = family.getByRole("region",{name:"نتيجة مقارنة النسب"});
    await result.getByText(/الأصل المشترك التجريبي.*الدرجة ٦.*فارق ٢/u).waitFor();
    assert.ok(await result.evaluate(node => node === document.activeElement));
    await result.getByText(/على بُعد ٧/u).waitFor();
    await result.getByText(/على بُعد ٩/u).waitFor();
    assert.equal(await tree.locator("[data-person-id]").count(), collections.characters.length);
    assert.equal(await tree.locator('path[data-path="true"]').count(),16);
    await verifyFit();
    if (pair) await shot("shared-ancestor");
    await family.getByRole("button",{name:/إلغاء اختيار الفرع باء 9/u}).click();
    await choose("ux06-c-9");
    await result.getByText(/لم يظهر سلف مشترك/u).waitFor();
    assert.equal(await result.locator('[data-family-generation="8"]').count(),1);
    assert.equal(await result.locator('[data-family-generation="9"]').count(),0);
    await result.getByRole("combobox").selectOption("10");
    assert.equal(await result.locator('[data-family-generation="9"]').count(),1);
    await verifyFit();
    if (pair) await shot("separate-ancestries");
    await family.getByRole("button",{name:/إلغاء اختيار الفرع جيم 9/u}).click();
    await family.getByRole("button",{name:/إلغاء اختيار الفرع ألف 7/u}).click();
    const search = family.getByRole("searchbox",{name:"ابحث في شجرة القرابة"});
    await search.fill("الفرع باء 9");
    await search.press("Enter");
    assert.equal(await tree.locator('[data-person-id="ux06-b-9"]').getAttribute("aria-pressed"), "true");
    await tree.locator('[data-person-id="ux06-b-9"]').evaluate(node => node.getBoundingClientRect().width).then(cardWidth =>
      assert.ok(cardWidth >= 100, `${suffix}: measured search result card width ${cardWidth}`));
    await family.getByRole("button",{name:"تكبير الشجرة"}).click();
    assert.equal((await readFit()).fit,false);
    await family.getByRole("button",{name:"ملاءمة العرض"}).click();
    await verifyFit();
    await family.getByRole("button",{name:"القائمة",exact:true}).click();
    const list = family.getByRole("list",{name:"قائمة القرابة الكاملة"});
    assert.equal(await list.locator("[data-person-id]").count(),collections.characters.length);
    assert.equal(await list.locator('[data-person-id="ux06-b-9"] .family-person').getAttribute("aria-pressed"),"true");
    const branch = list.locator('[data-person-id="ux06-a-1"]');
    await branch.locator(':scope > details > summary').click();
    await branch.getByText(/الأصل المشترك التجريبي.*أب/u).click();
    await branch.locator("details[open] details[open]").getByText("ورقة اختبار ١",{exact:true}).waitFor();
    await family.getByLabel("نطاق القائمة").selectOption("ancestors");
    assert.equal(await family.getByRole("list",{name:"فروع الأسلاف"}).locator("[data-person-id]").count(),8);
    await family.getByRole("button",{name:"الشجرة",exact:true}).click();
    await verifyFit();
    if (width === 390) {
      serveFixture = false;
      await page.goto(origin + "/?qa=packaged#family=abu-bakr-al-siddiq");
      await tree.locator("[data-person-id]").first().waitFor();
      assert.deepEqual(await readFit(), {nodes:read.dataset.collections.characters.length,allVisible:true,hasScroll:false,fit:true});
      assert.equal(await tree.locator("path[data-kind]").count(),0);
      await shot("packaged-v1");
    }
    assert.deepEqual(errors,[]);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width);
    receipt.runs.push({suffix,touch,allNodes:collections.characters.length,allNodesFit:true,closestGenerations:[7,9],fallbackDepths:[8,10],fitReset:true,listParity:true});
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(resolve(output,"receipt.json"),JSON.stringify(receipt,null,2)+"\n");
}
