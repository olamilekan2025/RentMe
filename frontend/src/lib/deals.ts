import { apiRequest } from "@/lib/api";

export type DealStatus =
  | "LEAD"
  | "NEGOTIATION"
  | "AGREEMENT_PENDING"
  | "PAYMENT_PENDING"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED";

export const DEAL_STATUSES: DealStatus[] = [
  "LEAD",
  "NEGOTIATION",
  "AGREEMENT_PENDING",
  "PAYMENT_PENDING",
  "COMPLETED",
  "CANCELLED",
  "FAILED",
];

export type DealType = "NEW_RENTAL" | "LEASE_RENEWAL" | "LEASE_TRANSFER";

export const DEAL_TYPES: { value: DealType; label: string }[] = [
  { value: "NEW_RENTAL", label: "New rental" },
  { value: "LEASE_RENEWAL", label: "Lease renewal" },
  { value: "LEASE_TRANSFER", label: "Lease transfer" },
];

export type PaymentPeriod = "MONTHLY" | "QUARTERLY" | "YEARLY";

export const PAYMENT_PERIODS: { value: PaymentPeriod; label: string }[] = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "YEARLY", label: "Yearly" },
];

export type DealHistoryAction =
  | "CREATED"
  | "STATUS_CHANGED"
  | "PRICE_UPDATED"
  | "NEGOTIATION_RECORDED"
  | "TERMS_UPDATED"
  | "UPDATED";

export interface DealNegotiationEntry {
  proposedPrice?: number;
  counterOffer?: number;
  landlordResponse?: string;
  agreedPrice?: number;
  notes?: string;
  date: string;
  actor: string;
}

export interface DealHistoryEntry {
  action: DealHistoryAction;
  previousStatus?: DealStatus;
  newStatus?: DealStatus;
  previousRent?: number;
  newRent?: number;
  reason?: string;
  actor: string;
  createdAt: string;
}

export interface DealPropertyDetails {
  title?: string;
  slug?: string;
  town?: string;
  address?: string;
  price?: number;
  type?: string;
  images?: string[];
}

export interface Deal {
  id: string;
  reference: string;
  agent: string;
  property: string;
  client?: string;
  enquiry?: string;
  inspection?: string;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  dealType: DealType;
  agreedRent?: number;
  paymentPeriod?: PaymentPeriod;
  proposedStartDate?: string;
  expectedCompletionDate?: string;
  terms?: string;
  internalNotes?: string;
  status: DealStatus;
  commissionRate: number;
  expectedCommission?: number;
  negotiations: DealNegotiationEntry[];
  history: DealHistoryEntry[];
  propertyDetails?: DealPropertyDetails;
  clientDetails?: { fullName?: string; email?: string; phone?: string };
  createdAt: string;
  updatedAt: string;
}

export interface CreateDealInput {
  propertyId: string;
  clientId?: string;
  enquiryId?: string;
  inspectionId?: string;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  dealType: DealType;
  agreedRent?: number;
  paymentPeriod?: PaymentPeriod;
  proposedStartDate?: string;
  expectedCompletionDate?: string;
  terms?: string;
  internalNotes?: string;
}

export interface UpdateDealInput {
  agreedRent?: number | null;
  paymentPeriod?: PaymentPeriod | null;
  proposedStartDate?: string | null;
  expectedCompletionDate?: string | null;
  terms?: string;
  internalNotes?: string;
}

export interface NegotiationInput {
  proposedPrice?: number;
  counterOffer?: number;
  landlordResponse?: string;
  agreedPrice?: number;
  notes?: string;
  date?: string;
}

export async function listDeals(): Promise<Deal[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { deals: Deal[] };
  }>("/deals/mine");

  return response.data.deals;
}

export async function getDeal(id: string): Promise<Deal> {
  const response = await apiRequest<{
    success: boolean;
    data: { deal: Deal };
  }>(`/deals/${id}`);

  return response.data.deal;
}

export async function createDeal(input: CreateDealInput): Promise<Deal> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { deal: Deal };
  }>("/deals", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data.deal;
}

export async function updateDeal(
  id: string,
  input: UpdateDealInput
): Promise<Deal> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { deal: Deal };
  }>(`/deals/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data.deal;
}

export async function updateDealStatus(
  id: string,
  status: DealStatus,
  reason?: string
): Promise<Deal> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { deal: Deal };
  }>(`/deals/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, reason }),
  });

  return response.data.deal;
}

export async function addDealNegotiation(
  id: string,
  input: NegotiationInput
): Promise<Deal> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { deal: Deal };
  }>(`/deals/${id}/negotiations`, {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data.deal;
}
