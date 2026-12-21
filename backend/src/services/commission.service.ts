import { Types } from "mongoose";

import Commission, {
  COMMISSION_ARRANGEMENT_TYPES,
  CommissionArrangementType,
  CommissionDocument,
  CommissionStatus,
} from "../models/commission.model";
import Deal from "../models/deal.model";

// Status transitions — only callable by SUPER_ADMIN through the admin routes.
const ADMIN_TRANSITIONS: Record<CommissionStatus, CommissionStatus[]> = {
  PENDING: ["APPROVED", "REJECTED"],
  APPROVED: ["PROCESSING", "PAID", "REJECTED", "REVERSED"],
  PROCESSING: ["PAID", "REVERSED"],
  PAID: ["REVERSED"],
  REJECTED: [],
  REVERSED: [],
};

export interface CreateCommissionInput {
  dealId: string;
  arrangementType: CommissionArrangementType;
  percentage?: number;
  fixedAmount?: number;
  amount?: number;
  arrangementDescription?: string;
  reason?: string;
}

export interface UpdateCommissionStatusInput {
  status: CommissionStatus;
  reason?: string;
  payment?: {
    method?: string;
    reference?: string;
    transactionReference?: string;
    paidAt?: Date;
    notes?: string;
  };
}

function serializeCommission(
  commission: CommissionDocument | {
    _id: unknown;
    reference: string;
    agent: unknown;
    deal: unknown;
    arrangementType: string;
    percentage?: number;
    fixedAmount?: number;
    arrangementDescription?: string;
    basisAmount?: number;
    amount: number;
    currency: string;
    status: string;
    assignedBy: unknown;
    approvedBy?: unknown;
    approvedAt?: Date;
    rejectedReason?: string;
    reversedReason?: string;
    payment?: CommissionDocument["payment"];
    history: Array<{
      action: string;
      previousStatus?: string;
      newStatus?: string;
      amount?: number;
      reason?: string;
      actor: unknown;
      createdAt: Date;
    }>;
    createdAt: Date;
    updatedAt: Date;
  },
  populated?: {
    deal?: {
      reference?: string;
      status?: string;
      dealType?: string;
      agreedRent?: number;
      paymentPeriod?: string;
      clientName?: string;
      property?: {
        title?: string;
        slug?: string;
        town?: string;
        address?: string;
        price?: number;
        type?: string;
        images?: string[];
      } | null;
    } | null;
    agent?: { fullName?: string; email?: string } | null;
  }
) {
  const deal = populated?.deal ?? undefined;
  const dealProperty =
    deal?.property && typeof deal.property === "object"
      ? deal.property
      : undefined;

  return {
    id: String(commission._id),
    reference: commission.reference,
    agent: String(commission.agent),
    agentDetails: populated?.agent ?? undefined,
    deal: String(commission.deal),
    dealReference: deal?.reference,
    dealStatus: deal?.status,
    dealType: deal?.dealType,
    agreedRent: deal?.agreedRent,
    paymentPeriod: deal?.paymentPeriod,
    clientName: deal?.clientName,
    propertyDetails: dealProperty ?? undefined,
    arrangementType: commission.arrangementType,
    percentage: commission.percentage,
    fixedAmount: commission.fixedAmount,
    arrangementDescription: commission.arrangementDescription,
    basisAmount: commission.basisAmount,
    amount: commission.amount,
    currency: commission.currency,
    status: commission.status,
    assignedBy: String(commission.assignedBy),
    approvedBy: commission.approvedBy ? String(commission.approvedBy) : undefined,
    approvedAt: commission.approvedAt,
    rejectedReason: commission.rejectedReason,
    reversedReason: commission.reversedReason,
    payment: commission.payment,
    history: commission.history.map((entry) => ({
      action: entry.action,
      previousStatus: entry.previousStatus,
      newStatus: entry.newStatus,
      amount: entry.amount,
      reason: entry.reason,
      actor: String(entry.actor),
      createdAt: entry.createdAt,
    })),
    createdAt: commission.createdAt,
    updatedAt: commission.updatedAt,
  };
}

async function generateReference() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    const reference = `CM-${suffix}`;
    const exists = await Commission.exists({ reference });
    if (!exists) return reference;
  }
  throw new Error("REFERENCE_GENERATION_FAILED");
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

// ---------- Admin (SUPER_ADMIN) functions ----------

export async function adminListCommissions(filters?: {
  status?: CommissionStatus;
  agentId?: string;
}) {
  const query: Record<string, unknown> = {};
  if (filters?.status) query.status = filters.status;
  if (filters?.agentId) query.agent = new Types.ObjectId(filters.agentId);

  const commissions = await Commission.find(query)
    .populate({
      path: "deal",
      populate: { path: "property", select: "title slug town address price type images" },
    })
    .populate("agent", "fullName email")
    .sort({ createdAt: -1 });

  return commissions.map((commission) =>
    serializeCommission(commission, {
      deal: commission.deal as never,
      agent: commission.agent as never,
    })
  );
}

export async function adminCreateCommission(
  adminId: string,
  input: CreateCommissionInput
) {
  const deal = await Deal.findById(input.dealId)
    .populate("property", "title slug town address price type images")
    .populate("agent", "fullName email");

  if (!deal) throw new Error("DEAL_NOT_FOUND");

  const existing = await Commission.findOne({ deal: deal._id });
  if (existing) throw new Error("COMMISSION_EXISTS");

  const dealProperty = (deal as unknown as {
    property?: { price?: number } | null;
  }).property;

  // Eligible basis: agreed rent if negotiated, else the property list price.
  const basisAmount = deal.agreedRent ?? dealProperty?.price;

  let amount: number;
  let percentage: number | undefined;
  let fixedAmount: number | undefined;

  if (input.arrangementType === "PERCENTAGE") {
    if (
      input.percentage === undefined ||
      input.percentage <= 0 ||
      input.percentage > 100
    ) {
      throw new Error("INVALID_PERCENTAGE");
    }
    if (basisAmount === undefined) {
      throw new Error("NO_BASIS_AMOUNT");
    }
    percentage = input.percentage;
    amount = roundMoney((basisAmount * percentage) / 100);
  } else if (input.arrangementType === "FIXED") {
    if (input.fixedAmount === undefined || input.fixedAmount < 0) {
      throw new Error("INVALID_FIXED_AMOUNT");
    }
    fixedAmount = input.fixedAmount;
    amount = roundMoney(fixedAmount);
  } else {
    // CUSTOM — admin supplies the final amount plus a description.
    if (input.amount === undefined || input.amount < 0) {
      throw new Error("INVALID_AMOUNT");
    }
    if (!input.arrangementDescription?.trim()) {
      throw new Error("DESCRIPTION_REQUIRED");
    }
    amount = roundMoney(input.amount);
  }

  const reference = await generateReference();

  const commission = await Commission.create({
    reference,
    agent: deal.agent,
    deal: deal._id,
    arrangementType: input.arrangementType,
    percentage,
    fixedAmount,
    arrangementDescription: input.arrangementDescription?.trim() || undefined,
    basisAmount,
    amount,
    currency: "NGN",
    status: "PENDING",
    assignedBy: new Types.ObjectId(adminId),
    history: [
      {
        action: "ASSIGNED",
        newStatus: "PENDING",
        amount,
        reason: input.reason?.trim() || undefined,
        actor: new Types.ObjectId(adminId),
        createdAt: new Date(),
      },
    ],
  });

  return serializeCommission(commission, {
    deal: {
      reference: deal.reference,
      status: deal.status,
      dealType: deal.dealType,
      agreedRent: deal.agreedRent,
      paymentPeriod: deal.paymentPeriod,
      clientName: deal.clientName,
      property: (deal as unknown as { property?: Record<string, unknown> | null })
        .property as never,
    },
    agent: deal.agent as never,
  });
}

export async function adminUpdateCommissionStatus(
  adminId: string,
  id: string,
  input: UpdateCommissionStatusInput
) {
  const commission = await Commission.findById(id);
  if (!commission) throw new Error("COMMISSION_NOT_FOUND");

  const allowed = ADMIN_TRANSITIONS[commission.status as CommissionStatus];
  if (!allowed?.includes(input.status)) {
    throw new Error("INVALID_TRANSITION");
  }

  // Moving to PAID requires payment details — the trusted record of disbursement.
  if (input.status === "PAID") {
    if (!input.payment?.reference && !input.payment?.transactionReference) {
      throw new Error("PAYMENT_REFERENCE_REQUIRED");
    }
    commission.payment = {
      method: input.payment.method?.trim() || undefined,
      reference: input.payment.reference?.trim() || undefined,
      transactionReference:
        input.payment.transactionReference?.trim() || undefined,
      paidAt: input.payment.paidAt ?? new Date(),
      notes: input.payment.notes?.trim() || undefined,
    };

    commission.history.push({
      action: "PAYMENT_RECORDED",
      amount: commission.amount,
      reason: input.payment.notes?.trim() || undefined,
      actor: new Types.ObjectId(adminId),
      createdAt: new Date(),
    });
  }

  const previousStatus = commission.status;
  commission.status = input.status;

  if (input.status === "APPROVED") {
    commission.approvedBy = new Types.ObjectId(adminId);
    commission.approvedAt = new Date();
    commission.rejectedReason = undefined;
    commission.reversedReason = undefined;
  }
  if (input.status === "REJECTED") {
    commission.rejectedReason = input.reason?.trim() || undefined;
  }
  if (input.status === "REVERSED") {
    commission.reversedReason = input.reason?.trim() || undefined;
  }

  commission.history.push({
    action: "STATUS_CHANGED",
    previousStatus,
    newStatus: input.status,
    amount: commission.amount,
    reason: input.reason?.trim() || undefined,
    actor: new Types.ObjectId(adminId),
    createdAt: new Date(),
  });

  await commission.save();

  return getAdminCommission(commission._id.toString());
}

export async function getAdminCommission(id: string) {
  const commission = await Commission.findById(id)
    .populate({
      path: "deal",
      populate: { path: "property", select: "title slug town address price type images" },
    })
    .populate("agent", "fullName email");

  if (!commission) throw new Error("COMMISSION_NOT_FOUND");

  return serializeCommission(commission, {
    deal: commission.deal as never,
    agent: commission.agent as never,
  });
}

// ---------- Agent functions (read-only) ----------

export async function listMyCommissions(agentId: string) {
  const commissions = await Commission.find({
    agent: new Types.ObjectId(agentId),
  })
    .populate({
      path: "deal",
      populate: { path: "property", select: "title slug town address price type images" },
    })
    .sort({ createdAt: -1 });

  return commissions.map((commission) =>
    serializeCommission(commission, {
      deal: commission.deal as never,
    })
  );
}

export async function getMyCommission(agentId: string, id: string) {
  const commission = await Commission.findOne({
    _id: id,
    agent: new Types.ObjectId(agentId),
  })
    .populate({
      path: "deal",
      populate: { path: "property", select: "title slug town address price type images" },
    });

  if (!commission) throw new Error("COMMISSION_NOT_FOUND");

  return serializeCommission(commission, {
    deal: commission.deal as never,
  });
}

export { COMMISSION_ARRANGEMENT_TYPES };
