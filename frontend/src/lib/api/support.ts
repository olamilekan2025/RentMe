import { apiRequest } from "@/lib/api";

export const SUPPORT_CATEGORIES = [
  { value: "ACCOUNT_LOGIN", label: "Account & Login" },
  { value: "VERIFICATION_DOCUMENTS", label: "Verification & Documents" },
  { value: "PROPERTY_LISTINGS", label: "Property Listings" },
  { value: "ENQUIRIES_CLIENTS", label: "Enquiries & Clients" },
  { value: "INSPECTIONS", label: "Inspections" },
  { value: "DEALS_TRANSACTIONS", label: "Deals & Transactions" },
  { value: "COMMISSIONS", label: "Commissions" },
  { value: "AGENCY_INFORMATION", label: "Agency Information" },
  { value: "PAYMENTS", label: "Payments" },
  { value: "TECHNICAL_ISSUES", label: "Technical Issues" },
  { value: "OTHER", label: "Other" },
] as const;

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number]["value"];

export const SUPPORT_PRIORITIES = [
  { value: "LOW", label: "Low" },
  { value: "NORMAL", label: "Normal" },
  { value: "HIGH", label: "High" },
  { value: "URGENT", label: "Urgent" },
] as const;

export type SupportPriority = (typeof SUPPORT_PRIORITIES)[number]["value"];

export type SupportTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED";

export interface SupportReply {
  author: string;
  isStaff: boolean;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: SupportCategory;
  priority: SupportPriority;
  status: SupportTicketStatus;
  description: string;
  relatedProperty?: { _id: string; title: string; slug: string } | string;
  replies: SupportReply[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateTicketInput {
  subject: string;
  category: SupportCategory;
  priority?: SupportPriority;
  relatedProperty?: string;
  description: string;
}

export async function createSupportTicket(
  input: CreateTicketInput
): Promise<SupportTicket> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { ticket: RawTicket };
  }>("/support/tickets", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return normalizeTicket(response.data.ticket);
}

type RawTicket = Omit<SupportTicket, "id" | "replies"> & {
  _id: string;
  replies?: SupportReply[];
};

function normalizeTicket(ticket: RawTicket): SupportTicket {
  return { ...ticket, id: ticket._id, replies: ticket.replies ?? [] };
}

export async function listMyTickets(filters?: {
  status?: SupportTicketStatus;
  category?: SupportCategory;
}): Promise<SupportTicket[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set("status", filters.status);
  if (filters?.category) params.set("category", filters.category);

  const query = params.toString();
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { tickets: RawTicket[] };
  }>(`/support/tickets${query ? `?${query}` : ""}`);

  return response.data.tickets.map(normalizeTicket);
}

export async function getMyTicket(id: string): Promise<SupportTicket> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { ticket: RawTicket };
  }>(`/support/tickets/${id}`);

  return normalizeTicket(response.data.ticket);
}

export async function replyToTicket(
  id: string,
  body: string
): Promise<SupportTicket> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { ticket: RawTicket };
  }>(`/support/tickets/${id}/replies`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });

  return normalizeTicket(response.data.ticket);
}
