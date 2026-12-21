import { apiRequest } from "@/lib/api";

export type ClientStatus = "NEW" | "ACTIVE" | "CONVERTED" | "INACTIVE";

export const CLIENT_STATUSES: ClientStatus[] = [
  "NEW",
  "ACTIVE",
  "CONVERTED",
  "INACTIVE",
];

export type ClientInteractionType = "CALL" | "MEETING" | "NOTE";

export interface ClientInteraction {
  type: ClientInteractionType;
  note: string;
  createdAt: string;
}

export interface Client {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  preferredType?: string;
  preferredLocation?: string;
  minBudget?: number;
  maxBudget?: number;
  bedrooms?: number;
  requirements?: string;
  notes?: string;
  status: ClientStatus;
  lastInteractionAt?: string;
  nextFollowUpAt?: string;
  interactions: ClientInteraction[];
  createdAt: string;
  updatedAt: string;
}

export interface ClientEnquiry {
  id: string;
  fullName: string;
  status: string;
  message: string;
  property: { title?: string; slug?: string; town?: string } | null;
  createdAt: string;
}

export interface ClientDetail {
  client: Client;
  enquiries: ClientEnquiry[];
}

export interface CreateClientInput {
  fullName: string;
  email: string;
  phone?: string;
  preferredType?: string;
  preferredLocation?: string;
  minBudget?: number;
  maxBudget?: number;
  bedrooms?: number;
  requirements?: string;
  notes?: string;
}

export async function listClients(): Promise<Client[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { clients: Client[] };
  }>("/clients/mine");

  return response.data.clients;
}

export async function getClient(id: string): Promise<ClientDetail> {
  const response = await apiRequest<{
    success: boolean;
    data: ClientDetail;
  }>(`/clients/${id}`);

  return response.data;
}

export async function createClient(
  input: CreateClientInput
): Promise<Client> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { client: Client };
  }>("/clients", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data.client;
}

export async function updateClient(
  id: string,
  input: Partial<CreateClientInput> & {
    status?: ClientStatus;
    nextFollowUpAt?: string | null;
  }
): Promise<Client> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { client: Client };
  }>(`/clients/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data.client;
}

export async function addClientInteraction(
  id: string,
  input: {
    type: ClientInteractionType;
    note: string;
    nextFollowUpAt?: string | null;
  }
): Promise<Client> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { client: Client };
  }>(`/clients/${id}/interactions`, {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data.client;
}
