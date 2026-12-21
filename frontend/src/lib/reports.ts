
import { apiRequest } from "@/lib/api";
import { FRAUD_REPORT_CATEGORIES } from "./report-types";

export { FRAUD_REPORT_CATEGORIES };

export interface FraudReport {
  id: string;
  category: string;
  description: string;
  status:
    | "SUBMITTED"
    | "UNDER_INVESTIGATION"
    | "ACTION_REQUIRED"
    | "RESOLVED"
    | "DISMISSED";
  reportedUser?: string;
  property?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export async function submitFraudReport(input: {
  category: string;
  description: string;
  reportedUserId?: string;
  propertyId?: string;
  contactInfo?: string;
}): Promise<{ id: string }> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { id: string };
  }>("/reports", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function listMyReports(): Promise<FraudReport[]> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { reports: FraudReport[] };
  }>("/reports/me");

  return response.data.reports;
}
