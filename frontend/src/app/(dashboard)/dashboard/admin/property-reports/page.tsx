"use client";

import AdminReportsView from "@/components/dashboard/admin-reports-view";

export default function AdminPropertyReportsPage() {
  return (
    <AdminReportsView
      title="Property Reports"
      description="Review reports that reference a specific property — fake listings, misleading prices, fake photos and related issues."
      propertyScoped
    />
  );
}
