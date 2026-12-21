import { Types } from "mongoose";

import Client from "../models/client.model";
import Deal, {
  DEAL_STATUSES,
  DealDocument,
  DealStatus,
  DealType,
  PaymentPeriod,
} from "../models/deal.model";
import Enquiry from "../models/enquiry.model";
import Inspection from "../models/inspection.model";
import Property from "../models/property.model";

const TERMINAL_STATUSES: DealStatus[] = ["COMPLETED", "CANCELLED", "FAILED"];

// Statuses an agent may move a deal into. COMPLETED is intentionally absent:
// completion requires the platform's payment/transaction verification flow,
// which does not exist yet, so agents cannot self-certify a deal as completed.
const STATUS_TRANSITIONS: Record<DealStatus, DealStatus[]> = {
  LEAD: ["NEGOTIATION", "CANCELLED", "FAILED"],
  NEGOTIATION: ["AGREEMENT_PENDING", "CANCELLED", "FAILED"],
  AGREEMENT_PENDING: ["PAYMENT_PENDING", "CANCELLED", "FAILED"],
  PAYMENT_PENDING: ["CANCELLED", "FAILED"],
  COMPLETED: [],
  CANCELLED: [],
  FAILED: [],
};

function getCommissionRate() {
  const raw = Number(process.env.AGENT_COMMISSION_RATE ?? "0.05");
  if (!Number.isFinite(raw) || raw < 0 || raw > 1) return 0.05;
  return raw;
}

export interface CreateDealInput {
  propertyId: string;
  clientId?: string;
  enquiryId?: string;
  inspectionId?: string;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  dealType: DealType;
  agreedRent?: number;
  paymentPeriod?: PaymentPeriod;
  proposedStartDate?: Date;
  expectedCompletionDate?: Date;
  terms?: string;
  internalNotes?: string;
}

export interface UpdateDealInput {
  agreedRent?: number | null;
  paymentPeriod?: PaymentPeriod | null;
  proposedStartDate?: Date | null;
  expectedCompletionDate?: Date | null;
  terms?: string;
  internalNotes?: string;
}

export interface NegotiationInput {
  proposedPrice?: number;
  counterOffer?: number;
  landlordResponse?: string;
  agreedPrice?: number;
  notes?: string;
  date?: Date;
}

function serializeDeal(
  deal: DealDocument | {
    _id: unknown;
    reference: string;
    agent: unknown;
    property: unknown;
    client?: unknown;
    enquiry?: unknown;
    inspection?: unknown;
    clientName: string;
    clientPhone?: string;
    clientEmail?: string;
    dealType: string;
    agreedRent?: number;
    paymentPeriod?: string;
    proposedStartDate?: Date;
    expectedCompletionDate?: Date;
    terms?: string;
    internalNotes?: string;
    status: string;
    commissionRate: number;
    negotiations: Array<{
      proposedPrice?: number;
      counterOffer?: number;
      landlordResponse?: string;
      agreedPrice?: number;
      notes?: string;
      date: Date;
      actor: unknown;
    }>;
    history: Array<{
      action: string;
      previousStatus?: string;
      newStatus?: string;
      previousRent?: number;
      newRent?: number;
      reason?: string;
      actor: unknown;
      createdAt: Date;
    }>;
    createdAt: Date;
    updatedAt: Date;
  },
  populated?: {
    property?: {
      title?: string;
      slug?: string;
      town?: string;
      address?: string;
      price?: number;
      type?: string;
      images?: string[];
    } | null;
    client?: { fullName?: string; email?: string; phone?: string } | null;
  }
) {
  const agreedRent = deal.agreedRent ?? undefined;
  const expectedCommission =
    agreedRent !== undefined
      ? Math.round(agreedRent * deal.commissionRate * 100) / 100
      : undefined;

  return {
    id: String(deal._id),
    reference: deal.reference,
    agent: String(deal.agent),
    property: String(deal.property),
    client: deal.client ? String(deal.client) : undefined,
    enquiry: deal.enquiry ? String(deal.enquiry) : undefined,
    inspection: deal.inspection ? String(deal.inspection) : undefined,
    clientName: deal.clientName,
    clientPhone: deal.clientPhone,
    clientEmail: deal.clientEmail,
    dealType: deal.dealType,
    agreedRent,
    paymentPeriod: deal.paymentPeriod,
    proposedStartDate: deal.proposedStartDate,
    expectedCompletionDate: deal.expectedCompletionDate,
    terms: deal.terms,
    internalNotes: deal.internalNotes,
    status: deal.status,
    commissionRate: deal.commissionRate,
    expectedCommission,
    negotiations: deal.negotiations.map((entry) => ({
      proposedPrice: entry.proposedPrice,
      counterOffer: entry.counterOffer,
      landlordResponse: entry.landlordResponse,
      agreedPrice: entry.agreedPrice,
      notes: entry.notes,
      date: entry.date,
      actor: String(entry.actor),
    })),
    history: deal.history.map((entry) => ({
      action: entry.action,
      previousStatus: entry.previousStatus,
      newStatus: entry.newStatus,
      previousRent: entry.previousRent,
      newRent: entry.newRent,
      reason: entry.reason,
      actor: String(entry.actor),
      createdAt: entry.createdAt,
    })),
    propertyDetails: populated?.property ?? undefined,
    clientDetails: populated?.client ?? undefined,
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };
}

async function findAgentDeal(agentId: string, id: string) {
  return Deal.findOne({
    _id: id,
    agent: new Types.ObjectId(agentId),
  });
}

async function generateReference() {
  // Human-friendly unique reference, e.g. DL-8F3K2A.
  for (let attempt = 0; attempt < 5; attempt++) {
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    const reference = `DL-${suffix}`;
    const exists = await Deal.exists({ reference });
    if (!exists) return reference;
  }
  throw new Error("REFERENCE_GENERATION_FAILED");
}

export async function listDeals(agentId: string) {
  const deals = await Deal.find({ agent: new Types.ObjectId(agentId) })
    .populate("property", "title slug town address price type images")
    .populate("client", "fullName email phone")
    .sort({ createdAt: -1 });

  return deals.map((deal) =>
    serializeDeal(deal, {
      property: deal.property as never,
      client: deal.client as never,
    })
  );
}

export async function createDeal(agentId: string, input: CreateDealInput) {
  const [property, client, enquiry, inspection] = await Promise.all([
    Property.findOne({
      _id: input.propertyId,
      owner: new Types.ObjectId(agentId),
    }).select("title slug town address price type images"),
    input.clientId
      ? Client.findOne({
          _id: input.clientId,
          agent: new Types.ObjectId(agentId),
        })
      : null,
    input.enquiryId
      ? Enquiry.findOne({
          _id: input.enquiryId,
          recipient: new Types.ObjectId(agentId),
        })
      : null,
    input.inspectionId
      ? Inspection.findOne({
          _id: input.inspectionId,
          agent: new Types.ObjectId(agentId),
        })
      : null,
  ]);

  if (!property) throw new Error("PROPERTY_NOT_FOUND");
  if (input.clientId && !client) throw new Error("CLIENT_NOT_FOUND");
  if (input.enquiryId && !enquiry) throw new Error("ENQUIRY_NOT_FOUND");
  if (input.inspectionId && !inspection) throw new Error("INSPECTION_NOT_FOUND");

  const clientName =
    client?.fullName ?? enquiry?.fullName ?? inspection?.clientName ?? input.clientName?.trim();

  if (!clientName || clientName.length < 2) {
    throw new Error("CLIENT_NAME_REQUIRED");
  }

  // Prevent duplicate active deals for the same client + property,
  // or for the same enquiry.
  if (client?._id) {
    const existing = await Deal.findOne({
      agent: new Types.ObjectId(agentId),
      property: new Types.ObjectId(input.propertyId),
      client: client._id,
      status: { $nin: TERMINAL_STATUSES },
    });
    if (existing) throw new Error("DEAL_EXISTS");
  }

  if (enquiry?._id) {
    const enquiryDeal = await Deal.findOne({
      agent: new Types.ObjectId(agentId),
      enquiry: enquiry._id,
      status: { $nin: TERMINAL_STATUSES },
    });
    if (enquiryDeal) throw new Error("DEAL_EXISTS");
  }

  const reference = await generateReference();

  const deal = await Deal.create({
    reference,
    agent: new Types.ObjectId(agentId),
    property: new Types.ObjectId(input.propertyId),
    client: client?._id ?? undefined,
    enquiry: enquiry?._id ?? undefined,
    inspection: inspection?._id ?? undefined,
    clientName,
    clientPhone:
      client?.phone ?? enquiry?.phone ?? inspection?.clientPhone ?? input.clientPhone?.trim(),
    clientEmail:
      client?.email ?? enquiry?.email ?? inspection?.clientEmail ?? input.clientEmail?.trim(),
    dealType: input.dealType,
    agreedRent: input.agreedRent,
    paymentPeriod: input.paymentPeriod,
    proposedStartDate: input.proposedStartDate,
    expectedCompletionDate: input.expectedCompletionDate,
    terms: input.terms?.trim() || undefined,
    internalNotes: input.internalNotes?.trim() || undefined,
    status: "LEAD",
    commissionRate: getCommissionRate(),
    history: [
      {
        action: "CREATED",
        newStatus: "LEAD",
        actor: new Types.ObjectId(agentId),
        createdAt: new Date(),
      },
    ],
  });

  return serializeDeal(deal, {
    property: property as never,
    client: client as never,
  });
}

export async function getDeal(agentId: string, id: string) {
  const deal = await Deal.findOne({
    _id: id,
    agent: new Types.ObjectId(agentId),
  })
    .populate("property")
    .populate("client")
    .populate("enquiry");

  if (!deal) throw new Error("DEAL_NOT_FOUND");

  return serializeDeal(deal, {
    property: deal.property as never,
    client: deal.client as never,
  });
}

export async function updateDeal(
  agentId: string,
  id: string,
  input: UpdateDealInput
) {
  const deal = await findAgentDeal(agentId, id);
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (TERMINAL_STATUSES.includes(deal.status)) {
    throw new Error("DEAL_CLOSED");
  }

  let priceChanged = false;

  if (input.agreedRent !== undefined) {
    const next = input.agreedRent ?? undefined;
    if (next !== deal.agreedRent) {
      deal.history.push({
        action: "PRICE_UPDATED",
        previousRent: deal.agreedRent,
        newRent: next,
        actor: new Types.ObjectId(agentId),
        createdAt: new Date(),
      });
      deal.agreedRent = next;
      priceChanged = true;
    }
  }

  if (input.paymentPeriod !== undefined) {
    deal.paymentPeriod = input.paymentPeriod ?? undefined;
  }
  if (input.proposedStartDate !== undefined) {
    deal.proposedStartDate = input.proposedStartDate ?? undefined;
  }
  if (input.expectedCompletionDate !== undefined) {
    deal.expectedCompletionDate = input.expectedCompletionDate ?? undefined;
  }
  if (input.terms !== undefined) {
    deal.terms = input.terms.trim() || undefined;
  }
  if (input.internalNotes !== undefined) {
    deal.internalNotes = input.internalNotes.trim() || undefined;
  }

  if (!priceChanged) {
    deal.history.push({
      action: "UPDATED",
      actor: new Types.ObjectId(agentId),
      createdAt: new Date(),
    });
  }

  await deal.save();
  return serializeDeal(deal);
}

export async function updateDealStatus(
  agentId: string,
  id: string,
  newStatus: DealStatus,
  reason?: string
) {
  const deal = await findAgentDeal(agentId, id);
  if (!deal) throw new Error("DEAL_NOT_FOUND");

  if (newStatus === "COMPLETED") {
    // Deals can only be completed through the platform's verified
    // payment/transaction flow, which is not yet implemented.
    throw new Error("COMPLETION_NOT_ALLOWED");
  }

  if (deal.status === newStatus) {
    throw new Error("INVALID_TRANSITION");
  }

  const allowed = STATUS_TRANSITIONS[deal.status as DealStatus] ?? [];
  if (!allowed.includes(newStatus)) {
    throw new Error("INVALID_TRANSITION");
  }

  const previousStatus = deal.status;
  deal.status = newStatus;

  deal.history.push({
    action: "STATUS_CHANGED",
    previousStatus,
    newStatus,
    reason: reason?.trim() || undefined,
    actor: new Types.ObjectId(agentId),
    createdAt: new Date(),
  });

  await deal.save();
  return serializeDeal(deal);
}

export async function addNegotiation(
  agentId: string,
  id: string,
  input: NegotiationInput
) {
  const deal = await findAgentDeal(agentId, id);
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (TERMINAL_STATUSES.includes(deal.status)) {
    throw new Error("DEAL_CLOSED");
  }

  const hasContent =
    input.proposedPrice !== undefined ||
    input.counterOffer !== undefined ||
    input.landlordResponse?.trim() ||
    input.agreedPrice !== undefined ||
    input.notes?.trim();

  if (!hasContent) {
    throw new Error("EMPTY_NEGOTIATION");
  }

  const negotiationDate = input.date ?? new Date();

  deal.negotiations.push({
    proposedPrice: input.proposedPrice,
    counterOffer: input.counterOffer,
    landlordResponse: input.landlordResponse?.trim() || undefined,
    agreedPrice: input.agreedPrice,
    notes: input.notes?.trim() || undefined,
    date: negotiationDate,
    actor: new Types.ObjectId(agentId),
  });

  deal.history.push({
    action: "NEGOTIATION_RECORDED",
    actor: new Types.ObjectId(agentId),
    createdAt: new Date(),
  });

  // Move LEAD deals into NEGOTIATION once real negotiation content exists.
  if (deal.status === "LEAD") {
    deal.status = "NEGOTIATION";
    deal.history.push({
      action: "STATUS_CHANGED",
      previousStatus: "LEAD",
      newStatus: "NEGOTIATION",
      reason: "Negotiation recorded",
      actor: new Types.ObjectId(agentId),
      createdAt: new Date(),
    });
  }

  await deal.save();
  return serializeDeal(deal);
}

export { DEAL_STATUSES };
