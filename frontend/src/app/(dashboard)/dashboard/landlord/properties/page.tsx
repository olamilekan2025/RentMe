
"use client";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import PropertyManager from "@/components/dashboard/property-manager";

export default function LandlordPropertiesPage() {
  return (
    <DashboardShell
      title="My Properties"
      description="Create listings and track verification status."
      role="LANDLORD"
    >
      <PropertyManager />
    </DashboardShell>
  );
}
