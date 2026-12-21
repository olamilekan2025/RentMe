"use client";

import AdminReportsView from "@/components/dashboard/admin-reports-view";

export default function AdminFraudReportsPage() {
  return (
    <AdminReportsView
      title="Fraud Reports"
      description="Review reports submitted by users about suspicious listings, impersonation, payments and platform abuse."
    />
  );
}
