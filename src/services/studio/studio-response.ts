import { StudioDataError } from "./data-error";
import type { ErrorResponse } from "./protocol";

export async function readStudioResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error: Partial<ErrorResponse> = await response.json().catch(() => ({}));
    throw new StudioDataError(response.status, error.code ?? "request_failed",
      error.message ?? "The request failed.", error.issues);
  }
  return response.json();
}
