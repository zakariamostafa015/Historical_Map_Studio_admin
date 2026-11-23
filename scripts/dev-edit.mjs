import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const port = args.length === 0 ? "3000" : args[1];
if ((args.length !== 0 && (args.length !== 2 || args[0] !== "--port"))
    || !port || !/^\d{1,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) {
  console.error("Usage: npm run dev:edit -- [--port 1024-65535]");
  process.exit(1);
}

const server = spawn(process.execPath, [
  require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", port,
], {
  stdio: "inherit",
  env: { ...process.env, STUDIO_LOCAL_EDITOR_PORT: port },
});
server.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
server.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1);
});
