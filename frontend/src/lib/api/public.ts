import { apiRequest } from "@/lib/api";

export interface PublicOverview {
  stats: {
    totalProperties: number;
    totalAgents: number;
    verifiedAgents: number;
    townsCovered: number;
  };
  towns: string[];
  types: string[];
  popularTowns: Array<{ town: string; count: number }>;
}

export async function getPublicOverview(): Promise<PublicOverview> {
  const response = await apiRequest<{
    success: boolean;
    data: PublicOverview;
  }>("/public/overview");

  return response.data;
}

export interface PublicLocation {
  town: string;
  propertyCount: number;
  averagePrice: number;
  image: string | null;
}

export async function getPublicLocations(): Promise<PublicLocation[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { locations: PublicLocation[] };
  }>("/public/locations");

  return response.data.locations;
}
