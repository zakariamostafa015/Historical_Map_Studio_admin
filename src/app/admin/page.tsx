import { AdminEntry } from "@/admin/admin-entry";
import { StudioShell } from "../studio-shell";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/map/map-workspace.css";
import "@/admin/admin-workspace.css";

export const metadata = { title: "مساحة الإدارة" };

export default function AdminPage() {
  return <StudioShell current="admin"><AdminEntry /></StudioShell>;
}
