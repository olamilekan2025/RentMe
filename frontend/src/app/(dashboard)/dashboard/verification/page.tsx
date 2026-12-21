
"use client";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import ApplicantVerificationPanel from "@/components/dashboard/applicant-verification";
import { useAuth } from "@/context/auth-context";

export default function VerificationPage() {
  const { user } = useAuth();
  const role = user?.role === "AGENT" ? "AGENT" : "LANDLORD";

  return (
    <DashboardShell
      title="Verification"
      description="Manage your identity, professional and property verifications."
      role={role}
    >
      <ApplicantVerificationPanel />
    </DashboardShell>
  );
}
