import type { DataIssue } from "../../domain/data-validation";
import type { StudioDataset } from "../../domain/studio-data";
import { StudioDataError } from "./data-error";
import { publicDataset } from "./public-dataset";
import { operationSchema, snapshotKinds, workspaceRevision, type SnapshotKind, type StudioOperation, type ImportReport, type StudioSnapshot } from "./protocol";

type LocalEditor = {
  origin: string;
  read(kind: SnapshotKind, revision?: number): Promise<StudioSnapshot>;
  checkWriterVersion?(capability: number): Promise<void>;
  run(operation: StudioOperation, capability: number): Promise<StudioSnapshot | ImportReport>;
};

function json(data: unknown, status = 200, publicSeed = false, headers: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store",
    ...(publicSeed ? { "X-Studio-Public-Snapshot": "1" } : {}), ...headers } });
}

function capability(value: string | undefined, allowSix: boolean) {
  if (value === undefined || (allowSix && value === "6")) return 6;
  if (value === "7") return 7;
  throw new StudioDataError(400, "invalid_dataset_version", "Declare Dataset v7 support once.");
}

function readResponse(snapshot: StudioSnapshot, supported: number, cacheable = false, localAuthoring = false) {
  const { kind, dataset: exact } = snapshot;
  if (kind === "draft" && exact.schemaVersion > supported) {
    throw new StudioDataError(409, "unsupported_snapshot_version", "Upgrade to a Dataset v7 editor to open this draft.");
  }
  const dataset = kind === "published" && !localAuthoring ? publicDataset(exact, supported) : exact;
  const projected = dataset.schemaVersion !== exact.schemaVersion;
  return json({ ...snapshot, dataset, ...(projected && { writable: false }) }, 200, cacheable && !projected, {
    ...((supported === 7 || projected) && { "X-Studio-Dataset-Version": String(dataset.schemaVersion) }),
    ...(projected && { "X-Studio-Dataset-Projection": "v7-to-v6" }),
  });
}
function failure(error: unknown): Response {
  if (error instanceof StudioDataError) {
    return json({ code: error.code, message: error.message, issues: error.issues }, error.status);
  }
  console.error("Studio data handler failed.", error);
  return json({ code: "data_error", message: "The Studio data operation failed." }, 500);
}

function isLocal(request: Request, origin: string, write: boolean): boolean {
  const source = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  return request.headers.get("host") === new URL(origin).host
    && (site === null || site === "same-origin" || (!write && site === "none"))
    && (write ? source === origin : source === null || source === origin);
}

const bodyLimit = 4 * 1024 * 1024;

async function readBody(request: Request): Promise<unknown> {
  const mediaType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (mediaType !== "application/json") throw new StudioDataError(415, "invalid_content_type", "Send an application/json request.");
  const reader = request.body?.getReader();
  if (!reader) throw new StudioDataError(400, "invalid_json", "The request body is empty.");
  const decode = new TextDecoder("utf-8", { fatal: true });
  let contents = "";
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > bodyLimit) {
        await reader.cancel().catch(() => {});
        throw new StudioDataError(413, "oversize_request", "The JSON request exceeds 4 MiB.");
      }
      contents += decode.decode(value, { stream: true });
    }
    return JSON.parse(contents + decode.decode());
  } catch (error) {
    if (error instanceof StudioDataError) throw error;
    throw new StudioDataError(400, "invalid_json", "The request body is not valid UTF-8 JSON.");
  } finally {
    reader.releaseLock();
  }
}

export { editorOrigin } from "./editor-origin";

export function createStudioHttp(seed: StudioDataset, local?: LocalEditor) {
  return {
    async read(request: Request): Promise<Response> {
      try {
        const params = new URL(request.url).searchParams;
        const kind = snapshotKinds.safeParse(params.get("snapshot") ?? "published");
        if (!kind.success) throw new StudioDataError(400, "invalid_snapshot", "Choose the published or draft snapshot.");
        const revision = params.get("revision");
        const accepted = params.getAll("acceptDataset");
        const supported = capability(accepted.length ? accepted.join(",") : undefined, false);
        if (revision !== null) {
          if (!local || !isLocal(request, local.origin, false)) throw new StudioDataError(403, "read_only", "Revision history requires the local editing server.");
          if (kind.data !== "draft" || !/^\d+$/.test(revision) || !workspaceRevision.safeParse(Number(revision)).success) {
            throw new StudioDataError(400, "invalid_snapshot", "Choose a saved draft revision.");
          }
          return readResponse(await local.read("draft", Number(revision)), supported);
        }
        if (local && isLocal(request, local.origin, false)) return readResponse(await local.read(kind.data), supported, false,
          supported === 7 && request.headers.get("X-Studio-Writer-Dataset") === "7");
        if (kind.data === "draft") throw new StudioDataError(403, "read_only", "Draft access requires the local editing server.");
        const published: StudioSnapshot = { kind: "published", revision: 0, workspaceRevision: 0, writable: false, dataset: seed };
        return readResponse(published, supported, !local);
      } catch (error) {
        return failure(error);
      }
    },

    async write(request: Request): Promise<Response> {
      try {
        if (!local || !isLocal(request, local.origin, true)) {
          throw new StudioDataError(403, "read_only", "Writing requires the same-origin local editing server.");
        }
        const supported = capability(request.headers.get("X-Studio-Writer-Dataset") ?? undefined, true);
        await local.checkWriterVersion?.(supported);
        const parsed = operationSchema.safeParse(await readBody(request));
        if (!parsed.success) {
          const issues: DataIssue[] = parsed.error.issues.map(({ path, code, message }) => ({
            collection: null, recordId: null, path: path.map((part) => typeof part === "symbol" ? String(part) : part), code, message,
          }));
          throw new StudioDataError(400, "invalid_operation", "The editing request has invalid fields.", issues);
        }
        return json(await local.run(parsed.data, supported));
      } catch (error) {
        return failure(error);
      }
    },
  };
}
