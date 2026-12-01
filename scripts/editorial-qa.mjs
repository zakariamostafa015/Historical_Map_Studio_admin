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
