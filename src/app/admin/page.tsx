import { AdminEntry } from "@/admin/admin-entry";
import { AdminEasy } from "@/redesign/admin-easy";
import { visitorData } from "@/redesign/dto";
import { StudioShell } from "../studio-shell";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/map/map-workspace.css";
import "@/admin/admin-workspace.css";

export const metadata = { title: "مكتب المؤرّخ" };

export default function AdminPage() {
  return (
    <StudioShell current="admin">
      <AdminEasy data={visitorData()} />
      <details>
        <summary style={{ padding: "14px 20px", fontWeight: 700, cursor: "pointer" }}>
          الاستوديو الكامل (السجلات والمراجعة والنشر)
        </summary>
        <AdminEntry />
      </details>
    </StudioShell>
  );
}
