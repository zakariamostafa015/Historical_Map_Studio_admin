import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { StudioShell } from "../src/app/studio-shell";
import { MapShell } from "../src/map/map-shell";
import { AdminShell } from "../src/admin/admin-shell";
import StudioError from "../src/app/error";

test("both shells expose the selected route and a skip target without error announcements", () => {
  for (const current of ["map", "admin"] as const) {
    const content = current === "map" ? <MapShell /> : <AdminShell />;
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
