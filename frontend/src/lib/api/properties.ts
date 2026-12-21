
import { apiRequest } from "@/lib/api";
import type { Property } from "@/lib/data/properties";

interface BackendProperty extends Omit<Property, "id" | "status" | "isSample"> {
  _id: string;
  status: "AVAILABLE" | "RENTED";
  isSample?: boolean;
}

interface PropertiesResponse {
  success: boolean;
  data: {
    properties: BackendProperty[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

interface PropertyResponse {
  success: boolean;
  data: {
    property: BackendProperty;
  };
}

export interface PropertyPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PropertyListResult {
  properties: Property[];
  pagination: PropertyPagination;
}

function normalizeProperty(property: BackendProperty): Property {
  return {
    ...property,
    id: property._id,
    isSample: Boolean(property.isSample),
    status: property.status.toLowerCase() as Property["status"],
  };
}

export async function getPropertiesFromApi(
  params?: Record<string, string>
): Promise<PropertyListResult> {
  const query = new URLSearchParams(params);

  const endpoint = query.size
    ? `/properties?${query.toString()}`
    : "/properties";

  const response = await apiRequest<PropertiesResponse>(endpoint);

  return {
    properties: response.data.properties.map(normalizeProperty),
    pagination: response.data.pagination,
  };
}

export async function getPropertyFromApi(
  slug: string
): Promise<Property> {
  const response = await apiRequest<PropertyResponse>(
    `/properties/${encodeURIComponent(slug)}`
  );

  return normalizeProperty(response.data.property);
}
