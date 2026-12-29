import { join } from "node:path";
import { createStudioHttp, editorOrigin } from "../../../services/studio/http";
import { studioSeed } from "../../../services/studio/seed";
import { StudioWorkspace } from "../../../services/studio/workspace";
import { assertAtlasDemoOperation, readAtlasDemo } from "../../../services/studio/atlas-demo";

export const runtime = "nodejs";

const globalEditor = globalThis as typeof globalThis & { studioWorkspace?: StudioWorkspace };
const origin = editorOrigin(process.env.NODE_ENV, process.env.STUDIO_LOCAL_EDITOR_PORT);
const demo = readAtlasDemo(origin);
const seed = demo?.dataset ?? studioSeed;
// A development reload can replace the class while leaving its old instance cached.
if (origin && !(globalEditor.studioWorkspace instanceof StudioWorkspace)) {
  globalEditor.studioWorkspace = new StudioWorkspace(demo?.directory ?? join(process.cwd(), ".studio-data"), seed);
}
const workspace = origin ? globalEditor.studioWorkspace : undefined;
const studio = createStudioHttp(studioSeed, origin && workspace ? {
  origin,
  read: (kind, revision) => workspace.read(kind, revision),
  checkWriterVersion: capability => workspace.checkWriterVersion(capability),
  run: (operation, capability) => {
    if (demo) assertAtlasDemoOperation(operation);
    return workspace.run(operation, capability);
  },
} : undefined);

export const GET = studio.read;
export const POST = studio.write;
