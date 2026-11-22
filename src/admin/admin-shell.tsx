import { Layers } from "lucide-react";

export function AdminShell() {
  return (
    <section className="sheet" aria-labelledby="admin-title">
      <div className="empty-state">
        <Layers className="state-icon" aria-hidden="true" />
        <h1 id="admin-title">مساحة الإدارة</h1>
        <p>أدوات تحرير الخرائط قيد الإعداد.</p>
      </div>
    </section>
  );
}
