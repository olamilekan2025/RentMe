import { apiRequest } from "@/lib/api";

export type CommissionStatus =
  | "PENDING"
  | "APPROVED"
  | "PROCESSING"
  | "PAID"
  | "REJECTED"
  | "REVERSED";

export const COMMISSION_STATUSES: CommissionStatus[] = [
  "PENDING",
  "APPROVED",
  "PROCESSING",
  "PAID",
  "REJECTED",
  "REVERSED",
];

export type CommissionArrangementType = "PERCENTAGE" | "FIXED" | "CUSTOM";

export interface CommissionPropertyDetails {
  title?: string;
  slug?: string;
  town?: string;
  address?: string;
  price?: number;
  type?: string;
  images?: string[];
}

export interface CommissionPayment {
  method?: string;
  reference?: string;
  transactionReference?: string;
  paidAt?: string;
  notes?: string;
}

export interface CommissionHistoryEntry {
  action: "ASSIGNED" | "STATUS_CHANGED" | "PAYMENT_RECORDED" | "UPDATED";
  previousStatus?: CommissionStatus;
  newStatus?: CommissionStatus;
  amount?: number;
  reason?: string;
  actor: string;
  createdAt: string;
}

export interface Commission {
  id: string;
  reference: string;
  agent: string;
  agentDetails?: { fullName?: string; email?: string };
  deal: string;
  dealReference?: string;
  dealStatus?: string;
  dealType?: string;
  agreedRent?: number;
  paymentPeriod?: string;
  clientName?: string;
  propertyDetails?: CommissionPropertyDetails;
  arrangementType: CommissionArrangementType;
  percentage?: number;
  fixedAmount?: number;
  arrangementDescription?: string;
  basisAmount?: number;
  amount: number;
  currency: string;
  status: CommissionStatus;
  assignedBy: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedReason?: string;
  reversedReason?: string;
  payment?: CommissionPayment;
  history: CommissionHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export async function listMyCommissions(): Promise<Commission[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { commissions: Commission[] };
  }>("/commissions/mine");

  return response.data.commissions;
}

export async function getMyCommission(id: string): Promise<Commission> {
  const response = await apiRequest<{
    success: boolean;
    data: { commission: Commission };
  }>(`/commissions/mine/${id}`);

  return response.data.commission;
}
