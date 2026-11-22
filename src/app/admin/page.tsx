import { AdminShell } from "@/admin/admin-shell";
import { StudioShell } from "../studio-shell";

export const metadata = { title: "مساحة الإدارة" };

export default function AdminPage() {
  return <StudioShell current="admin"><AdminShell /></StudioShell>;
}
