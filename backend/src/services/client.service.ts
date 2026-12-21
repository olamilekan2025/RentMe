import { Types } from "mongoose";

import Client, {
  ClientInteractionType,
  ClientStatus,
} from "../models/client.model";
import Enquiry from "../models/enquiry.model";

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

export interface UpdateClientInput {
  fullName?: string;
  email?: string;
  phone?: string;
  preferredType?: string;
  preferredLocation?: string;
  minBudget?: number;
  maxBudget?: number;
  bedrooms?: number;
  requirements?: string;
  notes?: string;
  status?: ClientStatus;
  nextFollowUpAt?: Date | null;
}

export interface AddInteractionInput {
  type: ClientInteractionType;
  note: string;
  nextFollowUpAt?: Date | null;
}

function serializeClient(client: {
  _id: unknown;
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
  status: string;
  lastInteractionAt?: Date;
  nextFollowUpAt?: Date;
  interactions: Array<{
    type: string;
    note: string;
    createdAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: String(client._id),
    fullName: client.fullName,
    email: client.email,
    phone: client.phone,
    preferredType: client.preferredType,
    preferredLocation: client.preferredLocation,
    minBudget: client.minBudget,
    maxBudget: client.maxBudget,
    bedrooms: client.bedrooms,
    requirements: client.requirements,
    notes: client.notes,
    status: client.status,
    lastInteractionAt: client.lastInteractionAt,
    nextFollowUpAt: client.nextFollowUpAt,
    interactions: client.interactions.map((entry) => ({
      type: entry.type,
      note: entry.note,
      createdAt: entry.createdAt,
    })),
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
  };
}

export async function listClients(agentId: string) {
  const clients = await Client.find({
    agent: new Types.ObjectId(agentId),
  }).sort({ createdAt: -1 });

  return clients.map(serializeClient);
}

export async function createClient(
  agentId: string,
  input: CreateClientInput
) {
  const email = input.email.trim().toLowerCase();

  const existing = await Client.findOne({
    agent: new Types.ObjectId(agentId),
    email,
  });

  if (existing) {
    throw new Error("CLIENT_EXISTS");
  }

  const client = await Client.create({
    agent: new Types.ObjectId(agentId),
    fullName: input.fullName.trim(),
    email,
    phone: input.phone?.trim() || undefined,
    preferredType: input.preferredType?.trim() || undefined,
    preferredLocation: input.preferredLocation?.trim() || undefined,
    minBudget: input.minBudget,
    maxBudget: input.maxBudget,
    bedrooms: input.bedrooms,
    requirements: input.requirements?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    status: "NEW",
  });

  return serializeClient(client);
}

export async function getClient(agentId: string, clientId: string) {
  const client = await Client.findOne({
    _id: clientId,
    agent: new Types.ObjectId(agentId),
  });

  if (!client) {
    throw new Error("CLIENT_NOT_FOUND");
  }

  // Enquiries sent to this agent by someone with the same email address.
  const enquiries = await Enquiry.find({
    recipient: new Types.ObjectId(agentId),
    email: client.email,
  })
    .populate("property", "title slug town")
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return {
    client: serializeClient(client),
    enquiries: enquiries.map((enquiry) => ({
      id: enquiry._id.toString(),
      fullName: enquiry.fullName,
      status: enquiry.status,
      message: enquiry.message,
      property:
        enquiry.property && typeof enquiry.property === "object"
          ? {
              title: (enquiry.property as { title?: string }).title,
              slug: (enquiry.property as { slug?: string }).slug,
              town: (enquiry.property as { town?: string }).town,
            }
          : null,
      createdAt: enquiry.createdAt,
    })),
  };
}

export async function updateClient(
  agentId: string,
  clientId: string,
  input: UpdateClientInput
) {
  const client = await Client.findOne({
    _id: clientId,
    agent: new Types.ObjectId(agentId),
  });

  if (!client) {
    throw new Error("CLIENT_NOT_FOUND");
  }

  const clean = (value?: string) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  };

  if (input.fullName !== undefined) client.fullName = clean(input.fullName) ?? client.fullName;
  if (input.phone !== undefined) client.phone = clean(input.phone);
  if (input.preferredType !== undefined) client.preferredType = clean(input.preferredType);
  if (input.preferredLocation !== undefined) client.preferredLocation = clean(input.preferredLocation);
  if (input.minBudget !== undefined) client.minBudget = input.minBudget;
  if (input.maxBudget !== undefined) client.maxBudget = input.maxBudget;
  if (input.bedrooms !== undefined) client.bedrooms = input.bedrooms;
  if (input.requirements !== undefined) client.requirements = clean(input.requirements);
  if (input.notes !== undefined) client.notes = clean(input.notes);
  if (input.status !== undefined) client.status = input.status;

  if (input.email !== undefined) {
    const email = input.email.trim().toLowerCase();

    if (email !== client.email) {
      const duplicate = await Client.findOne({
        _id: { $ne: client._id },
        agent: new Types.ObjectId(agentId),
        email,
      });

      if (duplicate) {
        throw new Error("CLIENT_EXISTS");
      }

      client.email = email;
    }
  }

  if (input.nextFollowUpAt !== undefined) {
    client.nextFollowUpAt = input.nextFollowUpAt ?? undefined;
  }

  await client.save();

  return serializeClient(client);
}

export async function addClientInteraction(
  agentId: string,
  clientId: string,
  input: AddInteractionInput
) {
  const client = await Client.findOne({
    _id: clientId,
    agent: new Types.ObjectId(agentId),
  });

  if (!client) {
    throw new Error("CLIENT_NOT_FOUND");
  }

  client.interactions.push({
    type: input.type,
    note: input.note.trim(),
    createdAt: new Date(),
  });

  if (client.interactions.length > 100) {
    client.interactions = client.interactions.slice(-100);
  }

  client.lastInteractionAt = new Date();

  if (input.nextFollowUpAt !== undefined) {
    client.nextFollowUpAt = input.nextFollowUpAt ?? undefined;
  }

  // A client with a recorded interaction is no longer brand new.
  if (client.status === "NEW") {
    client.status = "ACTIVE";
  }

  await client.save();

  return serializeClient(client);
}
