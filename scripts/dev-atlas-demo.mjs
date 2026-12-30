import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import "./geospatial/stage-map-worker.mjs";

const { values } = parseArgs({ options: { port: { type: "string", default: "4196" }, biographies: { type: "boolean" } } });
const { port, biographies } = values;
if (!/^\d{1,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) {
  console.error("Usage: node scripts/dev-atlas-demo.mjs [--port 1024-65535] [--biographies]");
  process.exit(1);
}

const phase = biographies ? "UX-05" : "UX-04";
const workspace = mkdtempSync(join(tmpdir(), biographies ? "hms-ux05-biographies-" : "hms-ux04-atlas-"));
console.log(`${phase} isolated draft workspace: ${workspace}`);
const child = spawn(process.execPath, ["scripts/dev-edit.mjs", "--port", port], {
  env: { ...process.env, STUDIO_ATLAS_DEMO_ROOT: workspace },
  stdio: "inherit",
});
child.on("error", error => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on("exit", (code, signal) => { process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1); });
