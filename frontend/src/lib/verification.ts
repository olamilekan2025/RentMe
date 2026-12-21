
import { apiRequest } from "@/lib/api";

export type DocumentCategory =
  | "IDENTITY"
  | "OWNERSHIP"
  | "MANAGEMENT_AGREEMENT"
  | "AUTHORIZATION_LETTER"
  | "COMPANY_REGISTRATION"
  | "AGENCY_AFFILIATION"
  | "PROFESSIONAL_REFERENCE"
  | "PROPERTY_EVIDENCE"
  | "OTHER";

export interface VerificationDocument {
  id: string;
  category: DocumentCategory;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  status: "UPLOADED" | "UNDER_REVIEW" | "ACCEPTED" | "REJECTED";
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface VerificationHistoryEntry {
  id: string;
  action: string;
  targetType: string;
  previousStatus?: string;
  newStatus?: string;
  reason?: string;
  createdAt: string;
}

export interface VerificationApplication {
  agencyName?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  agencyRegistration?: string;
  professionalAssociation?: string;
  operatingLocation?: string;
  yearsOfExperience?: number;
  specialization?: string;
  languages?: string[];
  biography?: string;
  informationRequested?: string;
  rejectionReason?: string;
  reviewNotes?: string;
}

export interface VerificationProfileInput {
  agencyName?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  agencyRegistration?: string;
  professionalAssociation?: string;
  operatingLocation?: string;
  yearsOfExperience?: number;
  specialization?: string;
  languages?: string[];
  biography?: string;
}

export interface VerificationStatus {
  account: { status: string; role: string };
  identity: {
    status:
      | "NOT_SUBMITTED"
      | "PENDING"
      | "UNDER_REVIEW"
      | "VERIFIED"
      | "REJECTED"
      | "EXPIRED";
    provider?: string;
    verifiedAt?: string;
    expiresAt?: string;
    failureReason?: string;
  };
  professional: { status: string };
  documents: Array<{
    id: string;
    category: string;
    status: string;
    createdAt: string;
  }>;
  properties: Array<{
    id: string;
    propertyId: string;
    status: string;
    ownershipType: string;
    createdAt: string;
  }>;
  application?: VerificationApplication;
}

export async function uploadVerificationDocument(
  file: File,
  category: DocumentCategory,
  applicationType?: "LANDLORD" | "AGENT"
): Promise<VerificationDocument> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("category", category);

  if (applicationType) {
    formData.append("applicationType", applicationType);
  }

  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { document: VerificationDocument };
  }>("/verification/documents", {
    method: "POST",
    body: formData,
  });

  return response.data.document;
}

export async function listMyDocuments(): Promise<VerificationDocument[]> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { documents: VerificationDocument[] };
  }>("/verification/documents/me");

  return response.data.documents;
}

export async function deleteMyDocument(id: string): Promise<void> {
  await apiRequest(`/verification/documents/${id}`, {
    method: "DELETE",
  });
}

export async function getVerificationStatus(): Promise<VerificationStatus> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: VerificationStatus;
  }>("/verification/status/me");

  return response.data;
}

export async function submitIdentityVerification(
  idType: string
): Promise<{ status: string; provider: string }> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { status: string; provider: string };
  }>("/verification/identity/submit", {
    method: "POST",
    body: JSON.stringify({ idType, consent: true }),
  });

  return response.data;
}

export async function getVerificationHistory(): Promise<
  VerificationHistoryEntry[]
> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { history: VerificationHistoryEntry[] };
  }>("/verification/history/me");

  return response.data.history;
}

export async function updateVerificationProfile(
  input: VerificationProfileInput
): Promise<VerificationApplication> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { application: VerificationApplication };
  }>("/verification/profile/me", {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data.application;
}

export async function submitPropertyVerification(input: {
  propertyId: string;
  ownershipType: "OWNER" | "PROPERTY_MANAGER" | "COMPANY_REPRESENTATIVE" | "OTHER";
  evidenceDocumentIds: string[];
}): Promise<{ id: string; status: string }> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { id: string; status: string };
  }>("/verification/property/submit", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}
