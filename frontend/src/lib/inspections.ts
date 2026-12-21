import { apiRequest } from "@/lib/api";

export type InspectionStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export const INSPECTION_STATUSES: InspectionStatus[] = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

export type InspectionHistoryAction =
  | "CREATED"
  | "CONFIRMED"
  | "RESCHEDULED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW"
  | "OUTCOME_RECORDED"
  | "UPDATED";

export type InterestLevel = "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";

export interface InspectionOutcome {
  clientFeedback?: string;
  interestLevel?: InterestLevel;
  wantsToProceed?: boolean;
  followUpRequired?: boolean;
  followUpAt?: string;
  notes?: string;
}

export interface InspectionHistoryEntry {
  action: InspectionHistoryAction;
  reason?: string;
  previousScheduledAt?: string;
  newScheduledAt?: string;
  actor: string;
  createdAt: string;
}

export interface InspectionPropertyDetails {
  title?: string;
  slug?: string;
  town?: string;
  address?: string;
  price?: number;
  type?: string;
  images?: string[];
}

export interface Inspection {
  id: string;
  agent: string;
  property: string;
  client?: string;
  enquiry?: string;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  scheduledAt: string;
  durationMinutes: number;
  location?: string;
  instructions?: string;
  internalNotes?: string;
  status: InspectionStatus;
  outcome?: InspectionOutcome;
  history: InspectionHistoryEntry[];
  propertyDetails?: InspectionPropertyDetails;
  clientDetails?: { fullName?: string; email?: string; phone?: string };
  createdAt: string;
  updatedAt: string;
}

export interface CreateInspectionInput {
  propertyId: string;
  clientId?: string;
  enquiryId?: string;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  scheduledAt: string;
  durationMinutes?: number;
  location?: string;
  instructions?: string;
  internalNotes?: string;
}

export interface MyInspection {
  id: string;
  status: InspectionStatus;
  scheduledAt: string;
  durationMinutes: number;
  location?: string;
  instructions?: string;
  agentName?: string;
  property: {
    id: string;
    title?: string;
    slug?: string;
    town?: string;
    address?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    price?: number;
    rentPeriod?: string;
    images?: string[];
    status?: string;
  } | null;
  createdAt: string;
}

export async function listMyInspections(): Promise<MyInspection[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { inspections: MyInspection[] };
  }>("/inspections/mine");

  return response.data.inspections;
}

export async function listInspections(): Promise<Inspection[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { inspections: Inspection[] };
  }>("/inspections/mine");

  return response.data.inspections;
}

export async function getInspection(id: string): Promise<Inspection> {
  const response = await apiRequest<{
    success: boolean;
    data: { inspection: Inspection };
  }>(`/inspections/${id}`);

  return response.data.inspection;
}

export async function createInspection(
  input: CreateInspectionInput
): Promise<Inspection> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { inspection: Inspection };
  }>("/inspections", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data.inspection;
}

export async function updateInspectionDetails(
  id: string,
  input: {
    internalNotes?: string;
    instructions?: string;
    location?: string;
    outcome?: Partial<InspectionOutcome>;
  }
): Promise<Inspection> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { inspection: Inspection };
  }>(`/inspections/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data.inspection;
}

export async function updateInspectionStatus(
  id: string,
  action: "CONFIRM" | "COMPLETE" | "CANCEL" | "NO_SHOW",
  reason?: string,
  outcome?: Partial<InspectionOutcome>
): Promise<Inspection> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { inspection: Inspection };
  }>(`/inspections/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ action, reason, outcome }),
  });

  return response.data.inspection;
}

export async function rescheduleInspection(
  id: string,
  scheduledAt: string,
  reason: string
): Promise<Inspection> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { inspection: Inspection };
  }>(`/inspections/${id}/reschedule`, {
    method: "POST",
    body: JSON.stringify({ scheduledAt, reason }),
  });

  return response.data.inspection;
}
