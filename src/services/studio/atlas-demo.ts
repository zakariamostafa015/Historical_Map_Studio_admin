import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { validateDataset } from "../../domain/data-validation";
import { StudioDataError } from "./data-error";
import type { StudioOperation } from "./protocol";

export function readAtlasDemo(origin: string | undefined) {
  const path = process.env.STUDIO_ATLAS_DEMO_ROOT;
  if (process.env.NODE_ENV !== "development" || !origin || !path) return;
  const directory = lstatSync(path);
  const real = realpathSync(path);
  if (!directory.isDirectory() || directory.isSymbolicLink() || dirname(real) !== realpathSync(tmpdir()) ||
      !/^hms-ux04-atlas-[a-zA-Z0-9]+$/.test(basename(real))) {
    throw new Error("Start the Atlas demo from its isolated loopback launcher.");
  }
  const source = join(process.cwd(), "docs", "product-reimagining", "ux-04", "data", "atlas-demo-v7.json");
  const checked = validateDataset(JSON.parse(readFileSync(source, "utf8")));
  if (!checked.ok || checked.data.schemaVersion !== 7) throw new Error("The UX-04 demo requires a valid v7 dataset.");
  return { directory: real, dataset: checked.data };
}

export function assertAtlasDemoOperation({ operation }: Pick<StudioOperation, "operation">) {
  if (operation === "publish" || operation === "rollback-publication" || operation === "apply-import") {
    throw new StudioDataError(403, "read_only", "This Atlas demonstration allows private edits and review only.");
  }
}
