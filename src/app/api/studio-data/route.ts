import { join } from "node:path";
import { createStudioHttp, editorOrigin } from "../../../services/studio/http";
import { studioSeed } from "../../../services/studio/seed";
import { StudioWorkspace } from "../../../services/studio/workspace";

export const runtime = "nodejs";

const globalEditor = globalThis as typeof globalThis & { studioWorkspace?: StudioWorkspace };
const origin = editorOrigin(process.env.NODE_ENV, process.env.STUDIO_LOCAL_EDITOR_PORT);
// A development reload can replace the class while leaving its old instance cached.
if (origin && !(globalEditor.studioWorkspace instanceof StudioWorkspace)) {
  globalEditor.studioWorkspace = new StudioWorkspace(join(process.cwd(), ".studio-data"), studioSeed);
}
const workspace = origin ? globalEditor.studioWorkspace : undefined;
const studio = createStudioHttp(studioSeed, origin && workspace ? {
  origin,
  read: (kind, revision) => workspace.read(kind, revision),
  checkWriterVersion: capability => workspace.checkWriterVersion(capability),
  run: (operation, capability) => workspace.run(operation, capability),
} : undefined);

export const GET = studio.read;
export const POST = studio.write;
