"use client";

import { createStudioClient } from "../services/studio/client";
import { AdminShell } from "./admin-shell";

const studio = createStudioClient();

export function AdminEntry({ isolatedDemo }: { isolatedDemo?: boolean }) {
  return <AdminShell studio={studio} isolatedDemo={isolatedDemo} />;
}
