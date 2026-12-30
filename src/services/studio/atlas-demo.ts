import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { z } from "zod";
import { validateDataset } from "../../domain/data-validation";
import { recordSchemas, type StudioDataset } from "../../domain/studio-data";
import { StudioDataError } from "./data-error";
import type { StudioOperation } from "./protocol";

const biographyAdditions = z.strictObject({
  people: z.array(recordSchemas.characters.pick({ id: true, aliases: true, citationIds: true, profile: true })),
  citations: z.array(recordSchemas.citations),
});

function withBiographies(dataset: StudioDataset) {
  const path = join(process.cwd(), "docs", "product-reimagining", "ux-05", "data", "biography-additions.json");
  const additions = biographyAdditions.parse(JSON.parse(readFileSync(path, "utf8")));
  const people = new Map(additions.people.map(person => [person.id, person]));
  const rows = dataset.collections;
  if (people.size !== additions.people.length || additions.people.some(person => !rows.characters.some(row => row.id === person.id))) {
    throw new Error("Biography additions must reference distinct existing people.");
  }
  return {
    ...dataset,
    collections: {
      ...rows,
      citations: [...rows.citations, ...additions.citations],
      characters: rows.characters.map(row => {
        const addition = people.get(row.id);
        return addition ? { ...row, profile: addition.profile ?? row.profile,
          aliases: [...row.aliases, ...addition.aliases], citationIds: [...new Set([...row.citationIds, ...addition.citationIds])] } : row;
      }),
    },
  };
}

export function readAtlasDemo(origin: string | undefined) {
  const path = process.env.STUDIO_ATLAS_DEMO_ROOT;
  if (process.env.NODE_ENV !== "development" || !origin || !path) return;
  const directory = lstatSync(path);
  const real = realpathSync(path);
  const biographies = /^hms-ux05-biographies-[a-zA-Z0-9]+$/.test(basename(real));
  if (!directory.isDirectory() || directory.isSymbolicLink() || dirname(real) !== realpathSync(tmpdir()) ||
      (!biographies && !/^hms-ux04-atlas-[a-zA-Z0-9]+$/.test(basename(real)))) {
    throw new Error("Start the Atlas demo from its isolated loopback launcher.");
  }
  const source = join(process.cwd(), "docs", "product-reimagining", "ux-04", "data", "atlas-demo-v7.json");
  const checked = validateDataset(JSON.parse(readFileSync(source, "utf8")));
  if (!checked.ok || checked.data.schemaVersion !== 7) throw new Error("The UX-04 demo requires a valid v7 dataset.");
  if (!biographies) return { directory: real, dataset: checked.data };
  const extended = validateDataset(withBiographies(checked.data));
  if (!extended.ok) throw new Error("The biography demo requires valid v7 additions.");
  return { directory: real, dataset: extended.data };
}

export function assertAtlasDemoOperation({ operation }: Pick<StudioOperation, "operation">) {
  if (operation === "publish" || operation === "rollback-publication" || operation === "apply-import") {
    throw new StudioDataError(403, "read_only", "This Atlas demonstration allows private edits and review only.");
  }
}
