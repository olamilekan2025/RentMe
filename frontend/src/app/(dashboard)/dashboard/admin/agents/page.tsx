"use client";

import AdminUsersView from "@/components/dashboard/admin-users-view";

export default function AdminAgentsPage() {
  return (
    <AdminUsersView
      title="Agents"
      description="All agent accounts on the platform, including verification and account status."
      role="AGENT"
    />
  );
}
