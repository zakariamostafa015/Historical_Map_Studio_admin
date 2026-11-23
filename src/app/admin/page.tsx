import { AdminShell } from "@/admin/admin-shell";
import { StudioShell } from "../studio-shell";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/map/map-workspace.css";
import "@/admin/admin-workspace.css";

export const metadata = { title: "مساحة الإدارة" };

export default function AdminPage() {
  return <StudioShell current="admin"><AdminShell /></StudioShell>;
}
