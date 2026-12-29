import { AdminEntry } from "@/admin/admin-entry";
import { StudioShell } from "../studio-shell";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/map/map-workspace.css";
import "@/admin/admin-workspace.css";

export const metadata = { title: "مساحة الإدارة" };

export default function AdminPage() {
  const isolatedDemo = process.env.NODE_ENV === "development" && !!process.env.STUDIO_ATLAS_DEMO_ROOT;
  return <StudioShell current="admin"><AdminEntry isolatedDemo={isolatedDemo} /></StudioShell>;
}
