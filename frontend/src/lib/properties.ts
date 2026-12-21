
import { apiRequest } from "@/lib/api";

export interface MyProperty {
  id: string;
  slug: string;
  title: string;
  description?: string;
  town: string;
  address?: string;
  type?: string;
  bedrooms?: number;
  bathrooms?: number;
  price: number;
  images?: string[];
  status: string;
  verificationStatus: string;
  verifiedAt?: string;
  updatedAt?: string;
  availabilityHistory?: AvailabilityHistoryEntry[];
  createdAt: string;
}

export interface AvailabilityHistoryEntry {
  previousStatus: string;
  newStatus: string;
  note?: string;
  changedBy?: string;
  changedAt: string;
}

export interface CreatePropertyPayload {
  title: string;
  description: string;
  town: string;
  address: string;
  type:
    | "Self Contain"
    | "Mini Flat"
    | "Flat"
    | "Duplex"
    | "Detached House";
  bedrooms: number;
  bathrooms: number;
  price: number;
  images?: string[];
  features?: string[];
}

export async function createProperty(
  input: CreatePropertyPayload
): Promise<{ id: string; slug: string }> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { id: string; slug: string };
  }>("/properties", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function listMyProperties(): Promise<MyProperty[]> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { properties: MyProperty[] };
  }>("/properties/mine");

  return response.data.properties;
}

export interface MyListingsResult {
  properties: MyProperty[];
  stats: { total: number; available: number; rented: number };
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    pages: number;
  };
}

export async function listMyListings(params?: {
  page?: number;
  search?: string;
  type?: string;
  status?: string;
  town?: string;
  sort?: "newest" | "oldest";
}): Promise<MyListingsResult> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.type) query.set("type", params.type);
  if (params?.status) query.set("status", params.status);
  if (params?.town?.trim()) query.set("town", params.town.trim());
  if (params?.sort) query.set("sort", params.sort);

  const suffix = query.size > 0 ? `?${query.toString()}` : "";
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: MyListingsResult;
  }>(`/properties/mine${suffix}`);

  return response.data;
}

export async function uploadPropertyImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { imageUrl: string };
  }>("/properties/images", {
    method: "POST",
    body: formData,
  });

  return response.data.imageUrl;
}

export async function updatePropertyAvailability(
  propertyId: string,
  status: "AVAILABLE" | "RENTED",
  note?: string
): Promise<MyProperty> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { property: MyProperty };
  }>(`/properties/${propertyId}/availability`, {
    method: "PATCH",
    body: JSON.stringify({ status, note: note?.trim() || undefined }),
  });

  return response.data.property;
}
