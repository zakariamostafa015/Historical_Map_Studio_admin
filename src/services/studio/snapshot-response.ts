import { validateDatasetShape } from "../../domain/data-validation";
import { StudioDataError } from "./data-error";

export function decodeSnapshot<Kind extends "draft" | "published", Snapshot extends {
  kind?: unknown; revision?: unknown; dataset?: unknown;
}>(snapshot: Snapshot | null, kind: Kind) {
  if (snapshot?.kind !== kind || typeof snapshot.revision !== "number" || !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
    throw new StudioDataError(502, "invalid_snapshot", `Expected a ${kind} snapshot.`);
  }
  const checked = validateDatasetShape(snapshot.dataset);
  if (!checked.ok) throw new StudioDataError(502, "invalid_snapshot", "The snapshot uses an invalid Studio data contract.", checked.issues);
  return { ...snapshot, kind, revision: snapshot.revision, dataset: checked.data };
}
