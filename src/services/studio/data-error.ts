import type { DataIssue } from "../../domain/data-validation";

export class StudioDataError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly issues?: DataIssue[]) {
    super(message);
  }
}
