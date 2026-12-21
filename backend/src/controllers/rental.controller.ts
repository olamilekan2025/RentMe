
import { randomBytes } from "crypto";
import { Request, Response } from "express";
import mongoose from "mongoose";

import Property from "../models/property.model";
import Rental, {
  RENT_PERIODS,
  RentalDocument,
} from "../models/rental.model";
import RentalApplication from "../models/rental-application.model";
import User from "../models/user.model";
import { notifyUserById } from "../services/notification.service";

const PROPERTY_POPULATE_FIELDS =
  "title slug town address type bedrooms bathrooms price rentPeriod images status isSample";

const RENTAL_POPULATE = [
  { path: "property", select: PROPERTY_POPULATE_FIELDS },
  { path: "owner", select: "fullName role" },
  { path: "tenant", select: "fullName role" },
];

// Days before endDate at which an active tenancy counts as "expiring soon".
export const EXPIRING_SOON_DAYS = 60;

export type DerivedRentalStatus =
  | "UPCOMING"
  | "ACTIVE"
  | "EXPIRING_SOON"
  | "EXPIRED"
  | "TERMINATED";

/**
 * Derives the user-facing tenancy state from stored status + dates.
 * Stored status is only ACTIVE or TERMINATED; everything else is computed.
 */
export function deriveRentalStatus(
  rental: Pick<RentalDocument, "status" | "startDate" | "endDate">
): DerivedRentalStatus {
  if (rental.status === "TERMINATED") return "TERMINATED";

  const now = Date.now();
  const start = new Date(rental.startDate).getTime();
  const end = new Date(rental.endDate).getTime();

  if (now < start) return "UPCOMING";
  if (now > end) return "EXPIRED";

  const daysRemaining = (end - now) / (24 * 60 * 60 * 1000);
  if (daysRemaining <= EXPIRING_SOON_DAYS) return "EXPIRING_SOON";

  return "ACTIVE";
}

function serializeRental(rental: unknown) {
  const doc = (
    rental as { toObject?: () => Record<string, unknown> }
  ).toObject
    ? (rental as { toObject: () => Record<string, unknown> }).toObject()
    : (rental as Record<string, unknown>);

  const derived = deriveRentalStatus(
    doc as Pick<RentalDocument, "status" | "startDate" | "endDate">
  );

  return {
    ...doc,
    id: String(doc._id),
    _id: undefined,
    __v: undefined,
    derivedStatus: derived,
  };
}

function generateReference(): string {
  return `RNT-${randomBytes(4).toString("hex").toUpperCase()}`;
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * USER: list the authenticated tenant's own rental records.
 */
export async function getMyRentals(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const tenantId = res.locals.authUser.id;

    const rentals = await Rental.find({ tenant: tenantId })
      .populate(RENTAL_POPULATE)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        rentals: rentals.map((rental) => serializeRental(rental)),
      },
    });
  } catch (error) {
    console.error("Get my rentals error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your rentals.",
    });
  }
}

/**
 * LANDLORD / AGENT: list tenancy records for properties they own.
 * SUPER_ADMIN sees all records.
 */
export async function getManagedRentals(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;

    const filter =
      authUser.role === "SUPER_ADMIN"
        ? {}
        : { owner: authUser.id };

    const rentals = await Rental.find(filter)
      .populate(RENTAL_POPULATE)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        rentals: rentals.map((rental) => serializeRental(rental)),
      },
    });
  } catch (error) {
    console.error("Get managed rentals error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve rental records.",
    });
  }
}

/**
 * LANDLORD / AGENT / SUPER_ADMIN: establish a tenancy record.
 * A USER can never create their own tenancy.
 */
export async function createRental(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const {
      propertyId,
      tenantId,
      applicationId,
      startDate,
      endDate,
      rentAmount,
      rentPeriod,
      securityDeposit,
      notes,
    } = req.body ?? {};

    if (!mongoose.isValidObjectId(propertyId)) {
      res.status(400).json({
        success: false,
        message: "Invalid property ID.",
      });
      return;
    }

    if (!mongoose.isValidObjectId(tenantId)) {
      res.status(400).json({
        success: false,
        message: "Invalid tenant ID.",
      });
      return;
    }

    const start = parseDate(startDate);
    const end = parseDate(endDate);

    if (!start || !end || end.getTime() <= start.getTime()) {
      res.status(400).json({
        success: false,
        message:
          "Please provide valid tenancy start and end dates, with the end date after the start date.",
      });
      return;
    }

    if (
      typeof rentAmount !== "number" ||
      !Number.isFinite(rentAmount) ||
      rentAmount < 1
    ) {
      res.status(400).json({
        success: false,
        message: "Rent amount must be a positive number.",
      });
      return;
    }

    if (
      typeof rentPeriod !== "string" ||
      !(RENT_PERIODS as readonly string[]).includes(rentPeriod)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid rent period.",
      });
      return;
    }

    if (
      securityDeposit !== undefined &&
      securityDeposit !== null &&
      (typeof securityDeposit !== "number" ||
        !Number.isFinite(securityDeposit) ||
        securityDeposit < 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Security deposit must be a positive number.",
      });
      return;
    }

    if (
      applicationId !== undefined &&
      applicationId !== null &&
      !mongoose.isValidObjectId(applicationId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
      return;
    }

    // Property must exist and belong to the caller (admins excepted).
    const property = await Property.findById(propertyId).select(
      "owner status isSample"
    );

    if (!property) {
      res.status(404).json({
        success: false,
        message: "Property not found.",
      });
      return;
    }

    if (
      authUser.role !== "SUPER_ADMIN" &&
      String(property.owner) !== authUser.id
    ) {
      res.status(403).json({
        success: false,
        message:
          "You can only create rental records for your own properties.",
      });
      return;
    }

    // Tenant must be an active house seeker account.
    const tenant = await User.findById(tenantId).select(
      "role status"
    );

    if (!tenant || tenant.role !== "USER" || tenant.status !== "ACTIVE") {
      res.status(400).json({
        success: false,
        message:
          "The tenant must be an active house seeker account.",
      });
      return;
    }

    // Optional application link must belong to this tenant + property
    // and be in an approved state — an approved application alone never
    // creates a tenancy; this endpoint is what establishes it.
    if (applicationId) {
      const application = await RentalApplication.findOne({
        _id: applicationId,
        applicant: tenantId,
        property: propertyId,
        status: "APPROVED",
      }).select("_id");

      if (!application) {
        res.status(400).json({
          success: false,
          message:
            "The linked application was not found or is not approved for this tenant and property.",
        });
        return;
      }
    }

    // Prevent overlapping active tenancies for the same tenant + property.
    const existing = await Rental.findOne({
      tenant: tenantId,
      property: propertyId,
      status: "ACTIVE",
    }).select("_id");

    if (existing) {
      res.status(409).json({
        success: false,
        message:
          "An active rental already exists for this tenant and property.",
      });
      return;
    }

    const rental = await Rental.create({
      agreementReference: generateReference(),
      tenant: tenantId,
      property: propertyId,
      owner: property.owner,
      application: applicationId || undefined,
      startDate: start,
      endDate: end,
      rentAmount,
      rentPeriod,
      securityDeposit: securityDeposit ?? undefined,
      status: "ACTIVE",
      notes:
        typeof notes === "string" && notes.trim()
          ? notes.trim().slice(0, 2000)
          : undefined,
      history: [
        {
          action: "CREATED",
          by: authUser.id,
          at: new Date(),
        },
      ],
    });

    const populated = await Rental.findById(rental._id)
      .populate(RENTAL_POPULATE)
      .lean();

    const propertyTitle =
      (populated?.property as { title?: string } | null)?.title ??
      "the property";
    void notifyUserById(
      String(rental.tenant),
      "Rental agreement recorded",
      `Your rental agreement ${rental.agreementReference} for ${propertyTitle} has been confirmed. View the details under My Rentals.`,
      "accountUpdates",
      {
        type: "RENTAL",
        link: "/dashboard/user/rentals",
        dedupeKey: `rental:${rental._id}:created`,
      }
    );

    res.status(201).json({
      success: true,
      message: "Rental agreement recorded.",
      data: {
        rental: populated ? serializeRental(populated) : null,
      },
    });
  } catch (error) {
    console.error("Create rental error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create the rental record. Please try again.",
    });
  }
}

/**
 * LANDLORD / AGENT / SUPER_ADMIN: terminate a tenancy.
 * Only the property owner or an admin may terminate; the tenant
 * can never terminate their own record.
 */
export async function terminateRental(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const { rentalId } = req.params;
    const { reason } = req.body ?? {};

    if (!mongoose.isValidObjectId(rentalId)) {
      res.status(400).json({
        success: false,
        message: "Invalid rental ID.",
      });
      return;
    }

    const rental = await Rental.findById(rentalId);

    if (!rental) {
      res.status(404).json({
        success: false,
        message: "Rental record not found.",
      });
      return;
    }

    if (
      authUser.role !== "SUPER_ADMIN" &&
      String(rental.owner) !== authUser.id
    ) {
      res.status(403).json({
        success: false,
        message:
          "You can only terminate rental records for your own properties.",
      });
      return;
    }

    if (rental.status === "TERMINATED") {
      res.status(409).json({
        success: false,
        message: "This rental has already been terminated.",
      });
      return;
    }

    rental.status = "TERMINATED";
    rental.terminatedAt = new Date();
    rental.terminatedBy = new mongoose.Types.ObjectId(authUser.id);
    rental.terminationReason =
      typeof reason === "string" && reason.trim()
        ? reason.trim().slice(0, 1000)
        : undefined;
    rental.history.push({
      action: "TERMINATED",
      note: rental.terminationReason,
      by: new mongoose.Types.ObjectId(authUser.id),
      at: new Date(),
    });
    await rental.save();

    const populated = await Rental.findById(rental._id)
      .populate(RENTAL_POPULATE)
      .lean();

    res.status(200).json({
      success: true,
      message: "Rental agreement terminated.",
      data: {
        rental: populated ? serializeRental(populated) : null,
      },
    });
  } catch (error) {
    console.error("Terminate rental error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to terminate the rental. Please try again.",
    });
  }
}
