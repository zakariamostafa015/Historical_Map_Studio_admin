import type { DataIssue } from "../../domain/data-validation";

export class StudioDataError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly issues?: DataIssue[]) {
    super(message);
  }
}

export function recordInputError(collection: NonNullable<DataIssue["collection"]>, recordId: string,
  issues: ReadonlyArray<{ path: readonly PropertyKey[]; code: string; message: string }>, message = "راجع الحقول المحدّدة.") {
  return new StudioDataError(422, "invalid_record_input", message, issues.map(issue => ({
    collection, recordId, code: issue.code, message: issue.message,
    path: issue.path.map(part => typeof part === "symbol" ? String(part) : part),
  })));
}
