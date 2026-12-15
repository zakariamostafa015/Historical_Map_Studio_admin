import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { StudioShell } from "../src/app/studio-shell";
import { PublicMapWorkspace } from "../src/public/public-map-workspace";
import { AdminShell } from "../src/admin/admin-shell";
import StudioError from "../src/app/error";

test("both shells expose the selected route and a skip target without error announcements", () => {
  const unused = async (): Promise<never> => { throw new Error("This shell render does not execute requests."); };
  for (const current of ["map", "admin"] as const) {
    const content = current === "map"
      ? <PublicMapWorkspace reader={{ readPublished: unused }} />
      : <AdminShell studio={{ read: unused, readDraftRevision: unused, mutate: unused, previewImport: unused, exportProposal: () => ({
        filename: "test.json", file: new Blob(),
      }) }} />;
    const html = renderToStaticMarkup(<StudioShell current={current}>{content}</StudioShell>);
    const path = current === "map" ? "/" : "/admin";
    const selectedLink = html.match(/<a\b[^>]*aria-current="page"[^>]*>/)?.[0];
    assert.ok(selectedLink?.includes(`href="${path}"`));
    assert.equal(html.match(/aria-current="page"/g)?.length, 1);
    assert.match(html, /href="#workspace"/);
    assert.match(html, /id="workspace"/);
    assert.match(html, /<h1/);
    assert.doesNotMatch(html, /role="alert"|<canvas|<iframe/);
  }
});

test("failure feedback announces a recoverable error in Arabic", () => {
  const html = renderToStaticMarkup(<StudioError retry={() => {}} />);
  assert.match(html, /role="alert"/);
  assert.match(html, /إعادة المحاولة/);
});
