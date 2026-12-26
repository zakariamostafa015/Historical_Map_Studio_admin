"use client";

import { AdminShell } from "@/admin/admin-shell";
import { StudioDataError } from "@/services/studio/data-error";
import { exportStudioProposal, type StudioEditorPort } from "@/services/studio/editor-port";
import type { ErrorResponse, ImportReport, SnapshotKind, StudioOperation, StudioSnapshot } from "@/services/studio/protocol";

type BridgeRequest = { kind: SnapshotKind; revision?: number } | { operation: StudioOperation };
type BridgeReply = { value: StudioSnapshot | ImportReport } | { status: number; error: ErrorResponse };

declare global {
  interface Window {
    int10Editor(request: BridgeRequest): Promise<BridgeReply>;
  }
}

async function request(input: BridgeRequest, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const result = await window.int10Editor(input);
  signal?.throwIfAborted();
  if ("error" in result) {
    const { code, message, issues } = result.error;
    throw new StudioDataError(result.status, code, message, issues);
  }
  return result.value;
}

function snapshot(value: StudioSnapshot | ImportReport) {
  if (!("dataset" in value)) throw new Error("Expected a Studio snapshot from the extraction fixture.");
  return value;
}

const studio: StudioEditorPort = {
  async read(kind, signal) { return snapshot(await request({ kind }, signal)); },
  async readDraftRevision(revision, signal) { return snapshot(await request({ kind: "draft", revision }, signal)); },
  async mutate(operation) { return snapshot(await request({ operation })); },
  async previewImport(operation) {
    const report = await request({ operation });
    if (!("fingerprint" in report)) throw new Error("Expected an import report from the extraction fixture.");
    return report;
  },
  exportProposal: exportStudioProposal,
};

export function AdminEntry() {
  return <AdminShell studio={studio} />;
}
