"use client";

import AdminUsersView from "@/components/dashboard/admin-users-view";

export default function AdminHouseSeekersPage() {
  return (
    <AdminUsersView
      title="House Seekers"
      description="All house seeker (user) accounts on the platform."
      role="USER"
    />
  );
}
