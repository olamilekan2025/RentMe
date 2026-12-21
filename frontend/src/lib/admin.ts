
import { apiRequest } from "@/lib/api";

export interface QueueApplication {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: "LANDLORD" | "AGENT";
  status: string;
  submittedAt: string;
  application?: Record<string, unknown>;
}

export interface QueueIdentityVerification {
  id: string;
  user: string;
  provider: string;
  providerReference?: string;
  status: string;
  idType?: string;
  createdAt: string;
}

export interface QueuePropertyVerification {
  id: string;
  property: string;
  applicant: string;
  ownershipType: string;
  status: string;
  createdAt: string;
}

export interface QueueReport {
  id: string;
  reporter: string;
  reportedUser?: string;
  property?: string;
  category: string;
  status: string;
  createdAt: string;
}

export interface VerificationQueue {
  pendingApplications: QueueApplication[];
  identityVerifications: QueueIdentityVerification[];
  propertyVerifications: QueuePropertyVerification[];
  openReports: QueueReport[];
}

export interface ApplicationFormData {
  propertyOwnership?: string;
  state?: string;
  lga?: string;
  town?: string;
  residentialAddress?: string;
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
  idType?: string;
  ownershipType?: string;
  ownerFullName?: string;
  ownerContact?: string;
  companyName?: string;
  companyRegistration?: string;
  position?: string;
  otherExplanation?: string;
  initialProperty?: {
    title: string;
    address: string;
    town: string;
    lga?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    declarationAccepted: boolean;
  };
  declarations?: {
    items: string[];
    policyVersion: string;
    acceptedAt?: string;
  };
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string | { fullName?: string } | null;
  rejectionReason?: string;
  reviewNotes?: string;
  informationRequested?: string;
  informationRequestedAt?: string;
}

export interface AdminApplication {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: "LANDLORD" | "AGENT";
  status: string;
  application?: ApplicationFormData;
  identityVerificationStatus?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationHistoryEntry {
  id: string;
  action: string;
  targetType: string;
  previousStatus?: string;
  newStatus?: string;
  reason?: string;
  actorName?: string;
  createdAt: string;
}

export interface ApplicationDetail {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone?: string;
    role: string;
    status: string;
    emailVerifiedAt?: string;
    application?: ApplicationFormData;
    createdAt: string;
  };
  documents: Array<{
    id: string;
    category: string;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    status: string;
    rejectionReason?: string;
    createdAt: string;
  }>;
  identityVerification: {
    id: string;
    provider: string;
    providerReference?: string;
    status: string;
    idType?: string;
    verifiedAt?: string;
    expiresAt?: string;
    failureReason?: string;
    reviewNotes?: string;
  } | null;
  propertyVerifications: Array<{
    id: string;
    property: string;
    ownershipType: string;
    status: string;
    rejectionReason?: string;
    reviewNotes?: string;
    verifiedAt?: string;
    createdAt: string;
  }>;
}

export interface AdminReport {
  id: string;
  reporter: string;
  reporterName?: string;
  reportedUser?: string;
  reportedUserName?: string;
  property?: string;
  propertyTitle?: string;
  category: string;
  description: string;
  status: string;
  resolutionNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export async function getVerificationQueue(): Promise<VerificationQueue> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: VerificationQueue;
  }>("/admin/verifications");

  return response.data;
}

export async function getApplicationDetail(
  userId: string
): Promise<ApplicationDetail> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: ApplicationDetail;
  }>(`/admin/verifications/applications/${userId}`);

  return response.data;
}

export async function listAdminApplications(
  status?: string
): Promise<AdminApplication[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { applications: AdminApplication[] };
  }>(`/admin/applications${query}`);

  return response.data.applications;
}

export async function startApplicationReview(
  id: string
): Promise<void> {
  await apiRequest(`/admin/applications/${id}/start-review`, {
    method: "POST",
  });
}

export async function updateApplicationReviewNotes(
  id: string,
  notes: string
): Promise<void> {
  await apiRequest(`/admin/applications/${id}/review-notes`, {
    method: "PATCH",
    body: JSON.stringify({ notes }),
  });
}

export async function getApplicationHistory(
  id: string
): Promise<ApplicationHistoryEntry[]> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { history: ApplicationHistoryEntry[] };
  }>(`/admin/applications/${id}/history`);

  return response.data.history;
}

export async function approveApplication(id: string): Promise<void> {
  await apiRequest(`/admin/applications/${id}/approve`, {
    method: "POST",
  });
}

export async function rejectApplication(
  id: string,
  reason: string
): Promise<void> {
  await apiRequest(`/admin/applications/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function requestApplicationInformation(
  id: string,
  message: string
): Promise<void> {
  await apiRequest(`/admin/applications/${id}/request-information`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export async function suspendAccount(
  id: string,
  reason: string
): Promise<void> {
  await apiRequest(`/admin/accounts/${id}/suspend`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function reactivateAccount(id: string): Promise<void> {
  await apiRequest(`/admin/accounts/${id}/reactivate`, {
    method: "POST",
  });
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: string;
  status: string;
  emailVerifiedAt?: string;
  lastLoginAt?: string;
  createdAt: string;
  publicSlug?: string;
}

export interface AdminProperty {
  id: string;
  slug?: string;
  title: string;
  town?: string;
  address?: string;
  price: number;
  bedrooms?: number;
  type?: string;
  status: string;
  verificationStatus: string;
  isSample?: boolean;
  isFeatured?: boolean;
  images?: string[];
  createdAt: string;
  owner?: {
    id: string;
    fullName?: string;
    email?: string;
    role?: string;
  } | null;
}

export async function listAdminUsers(filters?: {
  role?: string;
  status?: string;
  search?: string;
}): Promise<AdminUser[]> {
  const params = new URLSearchParams();
  if (filters?.role) params.set("role", filters.role);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.search) params.set("search", filters.search);
  const query = params.toString() ? `?${params.toString()}` : "";

  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { users: AdminUser[] };
  }>(`/admin/users${query}`);

  return response.data.users;
}

export async function listAdminProperties(filters?: {
  status?: string;
  verificationStatus?: string;
  search?: string;
}): Promise<AdminProperty[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set("status", filters.status);
  if (filters?.verificationStatus) {
    params.set("verificationStatus", filters.verificationStatus);
  }
  if (filters?.search) params.set("search", filters.search);
  const query = params.toString() ? `?${params.toString()}` : "";

  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { properties: AdminProperty[] };
  }>(`/admin/properties${query}`);

  return response.data.properties;
}

export async function updateIdentityStatus(
  id: string,
  status: "VERIFIED" | "REJECTED",
  notes?: string
): Promise<void> {
  await apiRequest(`/admin/verifications/identity/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, notes }),
  });
}

export async function updatePropertyVerificationStatus(
  id: string,
  status: "VERIFIED" | "REJECTED" | "SUSPENDED" | "UNDER_REVIEW",
  notes?: string
): Promise<void> {
  await apiRequest(`/admin/verifications/property/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, notes }),
  });
}

export async function updateDocumentStatus(
  id: string,
  status: "ACCEPTED" | "REJECTED" | "UNDER_REVIEW",
  rejectionReason?: string
): Promise<void> {
  await apiRequest(`/admin/verifications/documents/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, rejectionReason }),
  });
}

export async function getDocumentAccessUrl(
  id: string
): Promise<{ url: string }> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { url: string };
  }>(`/admin/documents/${id}/access-url`);

  return response.data;
}

export async function listAdminReports(
  status?: string
): Promise<AdminReport[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { reports: AdminReport[] };
  }>(`/admin/reports${query}`);

  return response.data.reports;
}

export async function updateReportStatus(
  id: string,
  status: string,
  resolutionNotes?: string
): Promise<void> {
  await apiRequest(`/admin/reports/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, resolutionNotes }),
  });
}
