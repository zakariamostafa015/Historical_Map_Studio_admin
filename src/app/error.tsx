"use client";

export default function StudioError({ retry }: { retry: () => void }) {
  return (
    <main className="sheet">
      <div className="empty-state">
        <h1 role="alert">تعذّر عرض الصفحة</h1>
        <button className="retry" onClick={retry}>إعادة المحاولة</button>
      </div>
    </main>
  );
}
