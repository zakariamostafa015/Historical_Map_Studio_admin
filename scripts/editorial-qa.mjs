import { createRequire } from "node:module";

const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const reviewer = "مراجع التحقق المحلي";

export async function approveInAdmin(page) {
  const queue = page.getByRole("region", { name: "المراجعة التحريرية" });
  await queue.getByLabel("اسم المراجع").fill(reviewer);
  const pending = queue.locator("[data-review-status]:not([data-review-status='approved'])");
  while (await pending.count()) {
    const item = pending.first();
    if (await item.getAttribute("open") === null) await item.locator(":scope > summary").click();
    if (await item.getAttribute("data-review-status") !== "in-review") await button(item, "إرسال للمراجعة").click();
    await item.getByLabel("راجعت التغيير ومصادره وعلاقاته").check();
    const previous = await pending.count();
    await button(item, "اعتماد المراجعة").click();
    await pending.nth(previous - 1).waitFor({ state: "detached" });
  }
}

export async function approveFixture(draft, published, run) {
  const require = createRequire(import.meta.url);
  const { datasetContentDiff } = require("../.tools/tests/src/domain/data-transfer.js");
  const { publicationEvidence } = require("../.tools/tests/src/domain/editorial.js");
  const changes = datasetContentDiff(published.dataset, draft.dataset);
  const targets = publicationEvidence(changes, published.dataset, draft.dataset).items.map(({ target }) => target);
  const submitted = await run({ operation: "review", baseRevision: draft.workspaceRevision, targets, reviewer, decision: "submit" });
  return run({ operation: "review", baseRevision: submitted.workspaceRevision, targets, reviewer, decision: "approve",
    checklistConfirmed: true });
}

export async function openAdminScope(page, collection, { actions = false } = {}) {
  const records = page.locator("#admin-browser");
  if (!await records.isVisible()) {
    const results = page.getByRole("button", { name: /^(العودة إلى|إظهار) نتائج البحث$/ });
    if (await results.isVisible()) await results.click();
    else await page.getByRole("navigation", { name: "مساحات الإدارة" }).getByRole("button", { name: "السجلات", exact: true }).click();
  }
  await records.getByLabel("المجموعة").selectOption(collection);
  await records.getByRole("searchbox").clear();
  if (actions) {
    const summary = records.getByText("إضافة وأدوات", { exact: true });
    if (!await summary.evaluate(element => element.parentElement.open)) await summary.click();
  }
  return records;
}


export async function openEditorSection(scope, title) {
  const section = scope.locator('[data-editor-section="' + title + '"]');
  if (await section.getAttribute("open") === null) {
    await scope.locator("[data-editor-menu]:visible").first().waitFor();
    const menu = scope.getByRole("navigation", { name: "أقسام تحرير السجل" });
    if (await menu.isVisible()) await menu.getByRole("button", { name: new RegExp("^" + title) }).click();
    else await scope.locator(".admin-section-chooser select:visible").selectOption(title);
  }
  return section;
}
