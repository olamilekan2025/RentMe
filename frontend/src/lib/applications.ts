import { apiRequest } from "@/lib/api";

export const APPLICATION_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const ACTIVE_APPLICATION_STATUSES: ApplicationStatus[] = [
  "PENDING",
  "UNDER_REVIEW",
];

export interface RentalApplication {
  id: string;
  reference: string;
  status: ApplicationStatus;
  message?: string;
  responseNote?: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
  property: {
    id: string;
    title: string;
    slug: string;
    town: string;
    address?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    price?: number;
    rentPeriod?: string;
    images?: string[];
    status?: string;
    isSample?: boolean;
  } | null;
  owner: {
    id: string;
    fullName: string;
    role: string;
  } | null;
}

interface RawApplication {
  _id: string;
  reference: string;
  status: ApplicationStatus;
  message?: string;
  responseNote?: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
  property: {
    _id: string;
    title: string;
    slug: string;
    town: string;
    address?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    price?: number;
    rentPeriod?: string;
    images?: string[];
    status?: string;
    isSample?: boolean;
  } | null;
  owner: {
    _id: string;
    fullName: string;
    role: string;
  } | null;
}

function normalizeApplication(raw: RawApplication): RentalApplication {
  return {
    id: raw._id,
    reference: raw.reference,
    status: raw.status,
    message: raw.message,
    responseNote: raw.responseNote,
    respondedAt: raw.respondedAt,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    property: raw.property
      ? {
          id: raw.property._id,
          title: raw.property.title,
          slug: raw.property.slug,
          town: raw.property.town,
          address: raw.property.address,
          type: raw.property.type,
          bedrooms: raw.property.bedrooms,
          bathrooms: raw.property.bathrooms,
          price: raw.property.price,
          rentPeriod: raw.property.rentPeriod,
          images: raw.property.images,
          status: raw.property.status,
          isSample: raw.property.isSample,
        }
      : null,
    owner: raw.owner
      ? {
          id: raw.owner._id,
          fullName: raw.owner.fullName,
          role: raw.owner.role,
        }
      : null,
  };
}

export async function submitApplication(
  propertyId: string,
  input: { message?: string }
): Promise<RentalApplication> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { application: RawApplication };
  }>(`/applications/${propertyId}`, {
    method: "POST",
    body: JSON.stringify(input),
  });

  return normalizeApplication(response.data.application);
}

export async function listMyApplications(): Promise<RentalApplication[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { applications: RawApplication[] };
  }>("/applications/mine");

  return response.data.applications.map(normalizeApplication);
}

export async function getMyApplication(
  applicationId: string
): Promise<RentalApplication> {
  const response = await apiRequest<{
    success: boolean;
    data: { application: RawApplication };
  }>(`/applications/${applicationId}`);

  return normalizeApplication(response.data.application);
}

export async function withdrawApplication(
  applicationId: string
): Promise<RentalApplication> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { application: RawApplication };
  }>(`/applications/${applicationId}/withdraw`, {
    method: "PATCH",
  });

  return normalizeApplication(response.data.application);
}
