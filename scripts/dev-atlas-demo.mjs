import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import "./geospatial/stage-map-worker.mjs";

const args = process.argv.slice(2);
const port = args.length === 0 ? "4196" : args[1];
if ((args.length !== 0 && (args.length !== 2 || args[0] !== "--port"))
    || !port || !/^\d{1,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) {
  console.error("Usage: node scripts/dev-atlas-demo.mjs [--port 1024-65535]");
  process.exit(1);
}

const workspace = mkdtempSync(join(tmpdir(), "hms-ux04-atlas-"));
console.log(`UX-04 isolated draft workspace: ${workspace}`);
const child = spawn(process.execPath, ["scripts/dev-edit.mjs", "--port", port], {
  env: { ...process.env, STUDIO_ATLAS_DEMO_ROOT: workspace },
  stdio: "inherit",
});
child.on("error", error => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on("exit", (code, signal) => { process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1); });
