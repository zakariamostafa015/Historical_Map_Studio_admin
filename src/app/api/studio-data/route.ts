import { join } from "node:path";
import { createStudioHttp, editorOrigin } from "../../../services/studio/http";
import { studioSeed } from "../../../services/studio/seed";
import { StudioWorkspace } from "../../../services/studio/workspace";

export const runtime = "nodejs";

const globalEditor = globalThis as typeof globalThis & { studioWorkspace?: StudioWorkspace };
const origin = editorOrigin(process.env.NODE_ENV, process.env.STUDIO_LOCAL_EDITOR_PORT);
const workspace = origin
  ? (globalEditor.studioWorkspace ??= new StudioWorkspace(join(process.cwd(), ".studio-data"), studioSeed))
  : undefined;
const studio = createStudioHttp(studioSeed, origin && workspace ? {
  origin,
  read: (kind) => workspace.read(kind),
  run: (operation) => workspace.run(operation),
} : undefined);

export const GET = studio.read;
export const POST = studio.write;
