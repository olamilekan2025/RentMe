import { Types } from "mongoose";

import Client from "../models/client.model";
import Enquiry from "../models/enquiry.model";
import Inspection, {
  INSPECTION_STATUSES,
  InspectionDocument,
  InspectionStatus,
  InterestLevel,
} from "../models/inspection.model";
import Property from "../models/property.model";
import { notifyUserById } from "./notification.service";

const BLOCKING_STATUSES: InspectionStatus[] = [
  "PENDING",
  "CONFIRMED",
];

export interface CreateInspectionInput {
  propertyId: string;
  clientId?: string;
  enquiryId?: string;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  scheduledAt: Date;
  durationMinutes?: number;
  location?: string;
  instructions?: string;
  internalNotes?: string;
}

export interface InspectionOutcomeInput {
  clientFeedback?: string;
  interestLevel?: InterestLevel;
  wantsToProceed?: boolean;
  followUpRequired?: boolean;
  followUpAt?: Date | null;
  notes?: string;
}

function serializeInspection(inspection: InspectionDocument | {
  _id: unknown;
  agent: unknown;
  property: unknown;
  client?: unknown;
  enquiry?: unknown;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  scheduledAt: Date;
  durationMinutes: number;
  location?: string;
  instructions?: string;
  internalNotes?: string;
  status: string;
  outcome?: InspectionDocument["outcome"];
  history: Array<{
    action: string;
    reason?: string;
    previousScheduledAt?: Date;
    newScheduledAt?: Date;
    actor: unknown;
    createdAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}, populated?: {
  property?: { title?: string; slug?: string; town?: string; address?: string; price?: number; type?: string; images?: string[] } | null;
  client?: { fullName?: string } | null;
}) {
  return {
    id: String(inspection._id),
    agent: String(inspection.agent),
    property: String(inspection.property),
    client: inspection.client ? String(inspection.client) : undefined,
    enquiry: inspection.enquiry ? String(inspection.enquiry) : undefined,
    clientName: inspection.clientName,
    clientPhone: inspection.clientPhone,
    clientEmail: inspection.clientEmail,
    scheduledAt: inspection.scheduledAt,
    durationMinutes: inspection.durationMinutes,
    location: inspection.location,
    instructions: inspection.instructions,
    internalNotes: inspection.internalNotes,
    status: inspection.status,
    outcome: inspection.outcome,
    history: inspection.history.map((entry) => ({
      action: entry.action,
      reason: entry.reason,
      previousScheduledAt: entry.previousScheduledAt,
      newScheduledAt: entry.newScheduledAt,
      actor: String(entry.actor),
      createdAt: entry.createdAt,
    })),
    propertyDetails: populated?.property ?? undefined,
    clientDetails: populated?.client ?? undefined,
    createdAt: inspection.createdAt,
    updatedAt: inspection.updatedAt,
  };
}

async function findAgentInspection(agentId: string, id: string) {
  return Inspection.findOne({
    _id: id,
    agent: new Types.ObjectId(agentId),
  });
}

// Notify the house seeker behind a linked enquiry about inspection events.
// Recipients are resolved from the enquiry record — never from client input.
async function notifyInspectionSeeker(
  inspection: { enquiry?: unknown; property?: unknown },
  dedupeKey: string,
  subject: string,
  bodyText: string
): Promise<void> {
  try {
    if (!inspection.enquiry) {
      return;
    }

    const enquiry = await Enquiry.findById(inspection.enquiry)
      .select("houseSeeker")
      .lean();

    if (!enquiry?.houseSeeker) {
      return;
    }

    const property = await Property.findById(inspection.property)
      .select("title")
      .lean();
    const propertyTitle = property?.title ?? "the property";

    void notifyUserById(
      String(enquiry.houseSeeker),
      subject,
      `${bodyText} Property: ${propertyTitle}.`,
      "accountUpdates",
      {
        type: "INSPECTION",
        link: "/dashboard/user/inspections",
        dedupeKey,
      }
    );
  } catch (error) {
    console.error("Inspection notification failed:", error);
  }
}

function formatWhen(date: Date): string {
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function hasConflict(
  inspections: Array<{
    _id?: unknown;
    scheduledAt: Date;
    durationMinutes: number;
  }>,
  scheduledAt: Date,
  durationMinutes: number,
  excludeId?: string
) {
  const start = scheduledAt.getTime();
  const end = start + durationMinutes * 60_000;

  return inspections.some((existing) => {
    if (excludeId && String(existing._id) === excludeId) return false;

    const existingStart = new Date(existing.scheduledAt).getTime();
    const existingEnd =
      existingStart + (existing.durationMinutes || 60) * 60_000;

    return start < existingEnd && existingStart < end;
  });
}

export async function listInspections(agentId: string) {
  const inspections = await Inspection.find({
    agent: new Types.ObjectId(agentId),
  })
    .populate("property", "title slug town address price type images")
    .populate("client", "fullName email phone")
    .sort({ scheduledAt: -1 });

  return inspections.map((inspection) =>
    serializeInspection(inspection, {
      property: inspection.property as never,
      client: inspection.client as never,
    })
  );
}

// House seeker view: inspections the agent scheduled against the seeker's
// own enquiries. Only seeker-safe fields are returned — internal notes,
// outcomes, and history stay private to the agent.
export async function listMyInspectionsAsSeeker(userId: string) {
  const enquiryIds = await Enquiry.find({
    houseSeeker: new Types.ObjectId(userId),
  }).distinct("_id");

  if (enquiryIds.length === 0) {
    return [];
  }

  const inspections = await Inspection.find({
    enquiry: { $in: enquiryIds },
  })
    .populate(
      "property",
      "title slug town address type bedrooms bathrooms price rentPeriod images status"
    )
    .populate("agent", "fullName")
    .sort({ scheduledAt: -1 });

  return inspections.map((inspection) => {
    const property = inspection.property as unknown as {
      _id?: unknown;
      title?: string;
      slug?: string;
      town?: string;
      address?: string;
      type?: string;
      bedrooms?: number;
      bathrooms?: number;
      price?: number;
      rentPeriod?: string;
      images?: string[];
      status?: string;
    } | null;

    const agent = inspection.agent as unknown as {
      fullName?: string;
    } | null;

    return {
      id: String(inspection._id),
      status: inspection.status,
      scheduledAt: inspection.scheduledAt,
      durationMinutes: inspection.durationMinutes,
      location: inspection.location,
      instructions: inspection.instructions,
      agentName: agent?.fullName,
      property: property
        ? {
            id: String(property._id),
            title: property.title,
            slug: property.slug,
            town: property.town,
            address: property.address,
            type: property.type,
            bedrooms: property.bedrooms,
            bathrooms: property.bathrooms,
            price: property.price,
            rentPeriod: property.rentPeriod,
            images: property.images,
            status: property.status,
          }
        : null,
      createdAt: inspection.createdAt,
    };
  });
}

export async function createInspection(
  agentId: string,
  input: CreateInspectionInput
) {
  const [property, client, enquiry] = await Promise.all([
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
  ]);

  if (!property) {
    throw new Error("PROPERTY_NOT_FOUND");
  }

  if (input.clientId && !client) {
    throw new Error("CLIENT_NOT_FOUND");
  }

  if (input.enquiryId && !enquiry) {
    throw new Error("ENQUIRY_NOT_FOUND");
  }

  const scheduledAt = new Date(input.scheduledAt);

  if (Number.isNaN(scheduledAt.getTime())) {
    throw new Error("INVALID_DATE");
  }

  if (scheduledAt.getTime() <= Date.now()) {
    throw new Error("PAST_DATE");
  }

  const durationMinutes = input.durationMinutes ?? 60;

  const existing = await Inspection.find({
    agent: new Types.ObjectId(agentId),
    status: { $in: BLOCKING_STATUSES },
  }).select("scheduledAt durationMinutes");

  if (hasConflict(existing, scheduledAt, durationMinutes)) {
    throw new Error("SCHEDULE_CONFLICT");
  }

  const clientName =
    client?.fullName ??
    enquiry?.fullName ??
    input.clientName.trim();

  const inspection = await Inspection.create({
    agent: new Types.ObjectId(agentId),
    property: new Types.ObjectId(input.propertyId),
    client: client?._id,
    enquiry: enquiry?._id,
    clientName,
    clientPhone:
      client?.phone ?? enquiry?.phone ?? input.clientPhone?.trim(),
    clientEmail:
      client?.email ?? enquiry?.email ?? input.clientEmail?.trim(),
    scheduledAt,
    durationMinutes,
    location:
      input.location?.trim() || property.address || property.town,
    instructions: input.instructions?.trim() || undefined,
    internalNotes: input.internalNotes?.trim() || undefined,
    status: "PENDING",
    history: [
      {
        action: "CREATED",
        newScheduledAt: scheduledAt,
        actor: new Types.ObjectId(agentId),
        createdAt: new Date(),
      },
    ],
  });

  // Mark a linked enquiry as having a viewing scheduled.
  if (enquiry && enquiry.status === "NEW") {
    await Enquiry.updateOne(
      { _id: enquiry._id },
      { $set: { status: "VIEWING_SCHEDULED" } }
    );
  }

  void notifyInspectionSeeker(
    inspection,
    `inspection:${inspection._id}:scheduled`,
    "Inspection scheduled",
    `An inspection has been scheduled for ${formatWhen(scheduledAt)}.`
  );

  return serializeInspection(inspection, {
    property: property as never,
    client: client as never,
  });
}

export async function getInspection(agentId: string, id: string) {
  const inspection = await Inspection.findOne({
    _id: id,
    agent: new Types.ObjectId(agentId),
  })
    .populate("property")
    .populate("client")
    .populate("enquiry");

  if (!inspection) {
    throw new Error("INSPECTION_NOT_FOUND");
  }

  return serializeInspection(inspection, {
    property: inspection.property as never,
    client: inspection.client as never,
  });
}

export async function updateInspectionDetails(
  agentId: string,
  id: string,
  input: {
    internalNotes?: string;
    instructions?: string;
    location?: string;
    outcome?: InspectionOutcomeInput;
  }
) {
  const inspection = await findAgentInspection(agentId, id);

  if (!inspection) {
    throw new Error("INSPECTION_NOT_FOUND");
  }

  if (input.internalNotes !== undefined) {
    inspection.internalNotes = input.internalNotes.trim() || undefined;
  }
  if (input.instructions !== undefined) {
    inspection.instructions = input.instructions.trim() || undefined;
  }
  if (input.location !== undefined) {
    inspection.location = input.location.trim() || undefined;
  }

  if (input.outcome !== undefined) {
    const outcome = input.outcome;
    inspection.outcome = {
      clientFeedback: outcome.clientFeedback?.trim() || undefined,
      interestLevel: outcome.interestLevel,
      wantsToProceed: outcome.wantsToProceed,
      followUpRequired: outcome.followUpRequired,
      followUpAt: outcome.followUpAt ?? undefined,
      notes: outcome.notes?.trim() || undefined,
    };

    inspection.history.push({
      action: "OUTCOME_RECORDED",
      actor: new Types.ObjectId(agentId),
      createdAt: new Date(),
    });
  }

  inspection.history.push({
    action: "UPDATED",
    actor: new Types.ObjectId(agentId),
    createdAt: new Date(),
  });

  await inspection.save();

  return serializeInspection(inspection);
}

const STATUS_ACTIONS: Record<
  string,
  { from: InspectionStatus[]; to: InspectionStatus }
> = {
  CONFIRM: { from: ["PENDING"], to: "CONFIRMED" },
  COMPLETE: { from: ["PENDING", "CONFIRMED"], to: "COMPLETED" },
  CANCEL: { from: ["PENDING", "CONFIRMED"], to: "CANCELLED" },
  NO_SHOW: { from: ["PENDING", "CONFIRMED"], to: "NO_SHOW" },
};

export async function updateInspectionStatus(
  agentId: string,
  id: string,
  action: string,
  reason?: string,
  outcome?: InspectionOutcomeInput
) {
  const inspection = await findAgentInspection(agentId, id);

  if (!inspection) {
    throw new Error("INSPECTION_NOT_FOUND");
  }

  const mapping = STATUS_ACTIONS[action];

  if (!mapping) {
    throw new Error("INVALID_ACTION");
  }

  if (!mapping.from.includes(inspection.status)) {
    throw new Error("INVALID_TRANSITION");
  }

  inspection.status = mapping.to;

  inspection.history.push({
    action: mapping.to as never,
    reason: reason?.trim() || undefined,
    actor: new Types.ObjectId(agentId),
    createdAt: new Date(),
  });

  if (outcome) {
    inspection.outcome = {
      clientFeedback: outcome.clientFeedback?.trim() || undefined,
      interestLevel: outcome.interestLevel,
      wantsToProceed: outcome.wantsToProceed,
      followUpRequired: outcome.followUpRequired,
      followUpAt: outcome.followUpAt ?? undefined,
      notes: outcome.notes?.trim() || undefined,
    };

    inspection.history.push({
      action: "OUTCOME_RECORDED",
      actor: new Types.ObjectId(agentId),
      createdAt: new Date(),
    });
  }

  await inspection.save();

  const statusLabels: Record<string, string> = {
    CONFIRMED: "confirmed",
    COMPLETED: "completed",
    CANCELLED: "cancelled",
    NO_SHOW: "marked as a no-show",
  };
  void notifyInspectionSeeker(
    inspection,
    `inspection:${inspection._id}:status:${mapping.to}`,
    "Inspection update",
    `Your inspection was ${statusLabels[mapping.to] ?? mapping.to.toLowerCase()}.`
  );

  return serializeInspection(inspection);
}

export async function rescheduleInspection(
  agentId: string,
  id: string,
  scheduledAt: Date,
  reason?: string
) {
  const inspection = await findAgentInspection(agentId, id);

  if (!inspection) {
    throw new Error("INSPECTION_NOT_FOUND");
  }

  if (!["PENDING", "CONFIRMED"].includes(inspection.status)) {
    throw new Error("INVALID_TRANSITION");
  }

  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
    throw new Error("INVALID_DATE");
  }

  const existing = await Inspection.find({
    agent: new Types.ObjectId(agentId),
    status: { $in: BLOCKING_STATUSES },
  }).select("scheduledAt durationMinutes");

  if (hasConflict(existing, scheduledAt, inspection.durationMinutes, id)) {
    throw new Error("SCHEDULE_CONFLICT");
  }

  const previousScheduledAt = inspection.scheduledAt;
  inspection.scheduledAt = scheduledAt;

  inspection.history.push({
    action: "RESCHEDULED",
    reason: reason?.trim() || undefined,
    previousScheduledAt,
    newScheduledAt: scheduledAt,
    actor: new Types.ObjectId(agentId),
    createdAt: new Date(),
  });

  await inspection.save();

  void notifyInspectionSeeker(
    inspection,
    `inspection:${inspection._id}:rescheduled:${scheduledAt.getTime()}`,
    "Inspection rescheduled",
    `Your inspection was rescheduled to ${formatWhen(scheduledAt)}.`
  );

  return serializeInspection(inspection);
}
