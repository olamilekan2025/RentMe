"use client";

import NotificationsView from "@/components/dashboard/notifications-view";

export default function AdminNotificationsPage() {
  return (
    <NotificationsView
      role="SUPER_ADMIN"
      title="Notifications"
      description="Stay updated on applications, verifications, reviews and platform activity."
      accountRequiredLabel="Super admin access is required to view these notifications."
    />
  );
}
