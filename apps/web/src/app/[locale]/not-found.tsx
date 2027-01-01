import Link from "next/link";

export default function CatalogNotFound() {
  return <main id="main" className="wrap page-section">
    <h1 className="text-4xl font-semibold">Page unavailable</h1>
    <p lang="ar" dir="rtl" className="mt-3 text-start text-2xl">الصفحة غير متاحة</p>
    <div className="mt-5 flex flex-wrap gap-4">
      <Link className="action action-outline" href="/en/destinations">Browse destinations</Link>
      <Link className="action action-outline" href="/ar/destinations" lang="ar">تصفّح الوجهات</Link>
    </div>
  </main>;
}
