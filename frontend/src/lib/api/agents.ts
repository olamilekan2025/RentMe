import { apiRequest } from "@/lib/api";

export interface PublicAgent {
  id: string;
  slug: string;
  fullName: string;
  agencyName?: string;
  operatingLocation?: string;
  yearsOfExperience?: number;
  specialization?: string;
  languages?: string[];
  biography?: string;
  professionalAssociation?: string;
  isVerified: boolean;
  activeListings: number;
  locationsServed: string[];
  memberSince: string;
}

export interface AgentPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PublicAgentListResult {
  agents: PublicAgent[];
  pagination: AgentPagination;
}

export async function listPublicAgents(params?: {
  search?: string;
  location?: string;
  verified?: "true" | "false";
  page?: number;
  limit?: number;
}): Promise<PublicAgentListResult> {
  const query = new URLSearchParams();

  if (params?.search) query.set("search", params.search);
  if (params?.location) query.set("location", params.location);
  if (params?.verified) query.set("verified", params.verified);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));

  const endpoint = query.size ? `/agents?${query}` : "/agents";

  const response = await apiRequest<{
    success: boolean;
    data: PublicAgentListResult;
  }>(endpoint);

  return response.data;
}

export async function getPublicAgent(slug: string): Promise<PublicAgent> {
  const response = await apiRequest<{
    success: boolean;
    data: { agent: PublicAgent };
  }>(`/agents/${encodeURIComponent(slug)}`);

  return response.data.agent;
}
