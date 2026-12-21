"use client";

import AdminUsersView from "@/components/dashboard/admin-users-view";

export default function AdminLandlordsPage() {
  return (
    <AdminUsersView
      title="Landlords"
      description="All landlord accounts on the platform, including verification and account status."
      role="LANDLORD"
    />
  );
}
