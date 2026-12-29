import { createServer } from "node:http";
import { readFile, realpath } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, ChevronDown, ChevronUp, CircleAlert,
  Compass, Flag, Layers, Map as MapIcon, MapPin, Minus, Mountain, Plus, Route, Search, UserRound, Users, X,
} from "lucide-react";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../..");
const port = Number(process.argv[2] ?? 4193);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Choose an unprivileged port.");

const origin = "127.0.0.1:" + port;
const assets = join(root, "docs/product-reimagining/ux-01/prototype/assets");
const vendor = join(root, "node_modules/maplibre-gl/dist");
const terrain = await realpath(join(root, "public/maps/tiles/natural-earth-ii"));
const html = "text/html; charset=utf-8";
const js = "text/javascript; charset=utf-8";
const css = "text/css; charset=utf-8";
const files = new Map([
  ["/", [join(here, "index.html"), html]],
  ["/studio", [join(here, "index.html"), html]],
  ["/preview.css", [join(here, "preview.css"), css]],
  ["/app.mjs", [join(here, "app.mjs"), js]],
  ["/studio.mjs", [join(here, "studio.mjs"), js]],
  ["/content.mjs", [join(here, "content.mjs"), js]],
  ["/map.mjs", [join(here, "map.mjs"), js]],
  ["/vendor/maplibre-gl.css", [join(vendor, "maplibre-gl.css"), css]],
  ["/vendor/maplibre-gl.mjs", [join(vendor, "maplibre-gl.mjs"), js]],
  ["/vendor/maplibre-gl-shared.mjs", [join(vendor, "maplibre-gl-shared.mjs"), js]],
  ["/vendor/maplibre-gl-worker.mjs", [join(root, "public/maps/vendor/maplibre-gl-worker.mjs"), js]],
  ["/assets/mark.svg", [join(assets, "mark-compact.svg"), "image/svg+xml"]],
  ...["Regular", "SemiBold"].map(weight => ["/assets/plex-" + weight + ".woff2",
    [join(assets, "IBMPlexSansArabic-" + weight + ".woff2"), "font/woff2"]]),
]);

const iconComponents = {
  arrow: ArrowLeft, back: ArrowRight, book: BookOpen, calendar: CalendarDays, check: Check,
  down: ChevronDown, up: ChevronUp, alert: CircleAlert, compass: Compass, flag: Flag, layers: Layers,
  map: MapIcon, pin: MapPin, minus: Minus, mountain: Mountain, plus: Plus, route: Route, search: Search,
  user: UserRound, users: Users, close: X,
};
const iconModule = "export const icons = " + JSON.stringify(Object.fromEntries(
  Object.entries(iconComponents).map(([name, component]) => [
    name, renderToStaticMarkup(createElement(component, { "aria-hidden": true, focusable: false, size: 20 })),
  ]),
)) + ";";

createServer(async (request, response) => {
  const send = (status, body, type = "text/plain; charset=utf-8") => {
    response.writeHead(status, { "Content-Type": type });
    response.end(request.method === "HEAD" ? undefined : body);
  };
  response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; worker-src 'self' blob:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Cache-Control", "no-store");
  if (request.headers.host !== origin || !["GET", "HEAD"].includes(request.method)) {
    return send(403, "Read-only loopback design proposal.");
  }
  const path = request.url.split("?", 1)[0];
  if (path === "/icons.mjs") return send(200, iconModule, js);
  const tile = /^\/tiles\/([3-6]\/\d{1,2}\/\d{1,2}\.webp)$/.exec(path);
  try {
    let asset = files.get(path);
    if (tile) {
      const resolved = await realpath(join(terrain, tile[1]));
      if (!resolved.startsWith(terrain + sep)) return send(404, "Unavailable");
      asset = [resolved, "image/webp"];
    }
    if (!asset) return send(404, "Unavailable");
    return send(200, await readFile(asset[0]), asset[1]);
  } catch (error) {
    if (error.code !== "ENOENT") console.error(error);
    return send(404, "Unavailable");
  }
}).listen(port, "127.0.0.1", () => console.log("UX-03 review at http://" + origin + "/"));
