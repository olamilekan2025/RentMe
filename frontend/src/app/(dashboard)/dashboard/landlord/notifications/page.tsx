"use client";

import NotificationsView from "@/components/dashboard/notifications-view";

export default function LandlordNotificationsPage() {
  return (
    <NotificationsView
      role="LANDLORD"
      title="Notifications"
      description="Stay updated on your properties, enquiries, inspections and rental activities."
      accountRequiredLabel="Sign in with a landlord account to view your notifications."
    />
  );
}
