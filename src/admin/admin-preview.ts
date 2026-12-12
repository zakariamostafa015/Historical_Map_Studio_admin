import type { StudioDataset } from "../domain/studio-data";
import type { StudioSnapshot } from "../services/studio/protocol";

export type AdminPreviewMode = "working" | "saved" | "published";

type PreviewInputs = {
  dataset?: StudioDataset;
  confirmed?: StudioSnapshot;
  published?: StudioSnapshot;
};

export function adminMapPreview(mode: AdminPreviewMode, { dataset, confirmed, published }: PreviewInputs) {
  if (mode === "working") return { dataset };
  const snapshot = mode === "saved" ? confirmed : published;
  const expectedKind = mode === "saved" ? "draft" : "published";
  return snapshot?.kind === expectedKind ? { dataset: snapshot.dataset, revision: snapshot.revision } : {};
}
