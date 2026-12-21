"use client";

import NotificationsView from "@/components/dashboard/notifications-view";

export default function UserNotificationsPage() {
  return (
    <NotificationsView
      role="USER"
      title="Notifications"
      description="Stay updated on your property enquiries, applications, inspections and rental activities."
      accountRequiredLabel="Sign in with a renter account to view your notifications."
    />
  );
}
