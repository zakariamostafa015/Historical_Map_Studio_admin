import { AdminEntry } from "@/admin/admin-entry";
import { AdminEasy } from "@/journey/admin-easy";
import { journeyData } from "@/journey/server-data";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/map/map-workspace.css";
import "@/admin/admin-workspace.css";

export const metadata = { title: "إدارة الخريطة التاريخية" };

// Simplified admin first; the previous full admin stays reachable inside
// «الأدوات المتقدمة» (not deleted) — see docs/journey-2027/.
export default function AdminPage() {
  return <AdminEasy data={journeyData()} advanced={<AdminEntry />} />;
}
