
import bcrypt from "bcryptjs";

import User, { UserDocument } from "../models/user.model";
import { notifyNewApplication } from "./admin-application.service";
import {
  notifyUserById,
  notificationTemplates,
} from "./notification.service";

export interface LandlordApplicationInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  residentialAddress?: string;
  lga?: string;
  propertyOwnership: string;
  ownershipType?: string;
  state: string;
  town: string;
  idType?: string;
  ownerFullName?: string;
  ownerContact?: string;
  companyName?: string;
  companyRegistration?: string;
  position?: string;
  otherExplanation?: string;
  initialProperty?: {
    title: string;
    address: string;
    town: string;
    lga?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    declarationAccepted: boolean;
  };
  declarations?: {
    items: string[];
    policyVersion: string;
  };
}

export interface AgentApplicationInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  residentialAddress?: string;
  lga?: string;
  agencyName?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  agencyRegistration?: string;
  professionalAssociation?: string;
  operatingLocation: string;
  yearsOfExperience: number;
  specialization: string;
  languages: string[];
  biography: string;
  idType?: string;
  declarations?: {
    items: string[];
    policyVersion: string;
  };
}

export interface PublicApplication {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: "LANDLORD" | "AGENT";
  status: "PENDING" | "UNDER_REVIEW" | "ACTIVE" | "REJECTED" | "SUSPENDED";
  application: {
    propertyOwnership?: string;
    state?: string;
    lga?: string;
    town?: string;
    residentialAddress?: string;
    agencyName?: string;
    businessAddress?: string;
    businessPhone?: string;
    businessEmail?: string;
    agencyRegistration?: string;
    professionalAssociation?: string;
    operatingLocation?: string;
    yearsOfExperience?: number;
    specialization?: string;
    languages?: string[];
    biography?: string;
    idType?: string;
    ownershipType?: string;
    ownerFullName?: string;
    ownerContact?: string;
    companyName?: string;
    companyRegistration?: string;
    position?: string;
    otherExplanation?: string;
    initialProperty?: {
      title: string;
      address: string;
      town: string;
      lga?: string;
      type?: string;
      bedrooms?: number;
      bathrooms?: number;
      declarationAccepted: boolean;
    };
    declarations?: {
      items: string[];
      policyVersion: string;
      acceptedAt?: Date;
    };
    submittedAt?: Date;
    reviewedAt?: Date;
    rejectionReason?: string;
    informationRequested?: string;
    informationRequestedAt?: Date;
  };
}

function getPublicApplication(user: UserDocument): PublicApplication {
  const app = user.application;

  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role as "LANDLORD" | "AGENT",
    status: user.status,
    application: {
      propertyOwnership: app?.propertyOwnership,
      state: app?.state,
      lga: app?.lga,
      town: app?.town,
      residentialAddress: app?.residentialAddress,
      agencyName: app?.agencyName,
      businessAddress: app?.businessAddress,
      businessPhone: app?.businessPhone,
      businessEmail: app?.businessEmail,
      agencyRegistration: app?.agencyRegistration,
      professionalAssociation: app?.professionalAssociation,
      operatingLocation: app?.operatingLocation,
      yearsOfExperience: app?.yearsOfExperience,
      specialization: app?.specialization,
      languages: app?.languages,
      biography: app?.biography,
      idType: app?.idType,
      ownershipType: app?.ownershipType,
      ownerFullName: app?.ownerFullName,
      ownerContact: app?.ownerContact,
      companyName: app?.companyName,
      companyRegistration: app?.companyRegistration,
      position: app?.position,
      otherExplanation: app?.otherExplanation,
      initialProperty: app?.initialProperty
        ? {
            title: app.initialProperty.title,
            address: app.initialProperty.address,
            town: app.initialProperty.town,
            lga: app.initialProperty.lga,
            type: app.initialProperty.type,
            bedrooms: app.initialProperty.bedrooms,
            bathrooms: app.initialProperty.bathrooms,
            declarationAccepted: app.initialProperty.declarationAccepted,
          }
        : undefined,
      declarations: app?.declarations
        ? {
            items: app.declarations.items,
            policyVersion: app.declarations.policyVersion,
            acceptedAt: app.declarations.acceptedAt,
          }
        : undefined,
      submittedAt: app?.submittedAt,
      reviewedAt: app?.reviewedAt,
      rejectionReason: app?.rejectionReason,
      informationRequested: app?.informationRequested,
      informationRequestedAt: app?.informationRequestedAt,
    },
  };
}

async function assertEmailAvailable(email: string): Promise<void> {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("An account with this email already exists.");
  }
}

export async function submitLandlordApplication(
  input: LandlordApplicationInput
): Promise<PublicApplication> {
  const email = input.email.trim().toLowerCase();

  await assertEmailAvailable(email);

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await User.create({
    fullName: input.fullName.trim(),
    email,
    phone: input.phone?.trim(),
    passwordHash,
    role: "LANDLORD",
    status: "PENDING",
    application: {
      propertyOwnership: input.propertyOwnership.trim(),
      state: input.state.trim(),
      lga: input.lga?.trim(),
      town: input.town.trim(),
      residentialAddress: input.residentialAddress?.trim(),
      idType: input.idType,
      ownershipType: input.ownershipType,
      ownerFullName: input.ownerFullName?.trim(),
      ownerContact: input.ownerContact?.trim(),
      companyName: input.companyName?.trim(),
      companyRegistration: input.companyRegistration?.trim(),
      position: input.position?.trim(),
      otherExplanation: input.otherExplanation?.trim(),
      initialProperty: input.initialProperty
        ? {
            title: input.initialProperty.title.trim(),
            address: input.initialProperty.address.trim(),
            town: input.initialProperty.town.trim(),
            lga: input.initialProperty.lga?.trim(),
            type: input.initialProperty.type,
            bedrooms: input.initialProperty.bedrooms,
            bathrooms: input.initialProperty.bathrooms,
            declarationAccepted:
              input.initialProperty.declarationAccepted === true,
          }
        : undefined,
      declarations: input.declarations
        ? {
            items: input.declarations.items,
            policyVersion: input.declarations.policyVersion,
            acceptedAt: new Date(),
          }
        : undefined,
      submittedAt: new Date(),
    },
  });

  const template = notificationTemplates.applicationSubmitted("landlord");
  await notifyUserById(user._id.toString(), template.subject, template.body, "accountUpdates", {
    type: "ACCOUNT",
    link: "/dashboard/verification",
  });
  await notifyNewApplication(user);

  return getPublicApplication(user);
}

export async function submitAgentApplication(
  input: AgentApplicationInput
): Promise<PublicApplication> {
  const email = input.email.trim().toLowerCase();

  await assertEmailAvailable(email);

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await User.create({
    fullName: input.fullName.trim(),
    email,
    phone: input.phone?.trim(),
    passwordHash,
    role: "AGENT",
    status: "PENDING",
    application: {
      residentialAddress: input.residentialAddress?.trim(),
      lga: input.lga?.trim(),
      agencyName: input.agencyName?.trim() || undefined,
      businessAddress: input.businessAddress?.trim(),
      businessPhone: input.businessPhone?.trim(),
      businessEmail: input.businessEmail?.trim().toLowerCase(),
      agencyRegistration: input.agencyRegistration?.trim(),
      professionalAssociation: input.professionalAssociation?.trim(),
      operatingLocation: input.operatingLocation.trim(),
      yearsOfExperience: input.yearsOfExperience,
      specialization: input.specialization.trim(),
      languages: input.languages
        .map((language) => language.trim())
        .filter(Boolean),
      biography: input.biography.trim(),
      idType: input.idType,
      declarations: input.declarations
        ? {
            items: input.declarations.items,
            policyVersion: input.declarations.policyVersion,
            acceptedAt: new Date(),
          }
        : undefined,
      submittedAt: new Date(),
    },
  });

  const template = notificationTemplates.applicationSubmitted("agent");
  await notifyUserById(user._id.toString(), template.subject, template.body, "accountUpdates", {
    type: "ACCOUNT",
    link: "/dashboard/agent/verification",
  });
  await notifyNewApplication(user);

  return getPublicApplication(user);
}
