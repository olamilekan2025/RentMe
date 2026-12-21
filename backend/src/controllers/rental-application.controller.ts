
import { randomBytes } from "crypto";
import { Request, Response } from "express";
import mongoose from "mongoose";

import Property from "../models/property.model";
import RentalApplication, {
  ACTIVE_APPLICATION_STATUSES,
} from "../models/rental-application.model";
import { notifyUserById } from "../services/notification.service";

const PROPERTY_POPULATE_FIELDS =
  "title slug town address type bedrooms bathrooms price rentPeriod images status isSample";

const APPLICATION_POPULATE = [
  { path: "property", select: PROPERTY_POPULATE_FIELDS },
  { path: "owner", select: "fullName role" },
];

function generateReference(): string {
  return `APP-${randomBytes(4).toString("hex").toUpperCase()}`;
}

/**
 * House seeker submits a rental application for an available property.
 * Ownership is always derived from the authenticated user.
 */
export async function submitApplication(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const applicantId = res.locals.authUser?.id;
    const { propertyId } = req.params;
    const { message } = req.body ?? {};

    if (!mongoose.isValidObjectId(propertyId)) {
      res.status(400).json({
        success: false,
        message: "Invalid property ID.",
      });
      return;
    }

    if (message !== undefined && typeof message !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid application message.",
      });
      return;
    }

    const cleanMessage =
      typeof message === "string" ? message.trim() : "";

    if (cleanMessage.length > 2000) {
      res.status(400).json({
        success: false,
        message: "Your message must be 2000 characters or fewer.",
      });
      return;
    }

    const property = await Property.findOne({
      _id: propertyId,
      status: "AVAILABLE",
      isSample: { $ne: true },
    }).select("owner title");

    if (!property) {
      res.status(404).json({
        success: false,
        message: "This property is no longer available.",
      });
      return;
    }

    const existing = await RentalApplication.findOne({
      applicant: applicantId,
      property: property._id,
      status: { $in: ACTIVE_APPLICATION_STATUSES },
    }).select("_id");

    if (existing) {
      res.status(409).json({
        success: false,
        message:
          "You already have an active application for this property.",
      });
      return;
    }

    const activeKey = `${applicantId}:${property._id}`;

    let application;
    try {
      application = await RentalApplication.create({
        reference: generateReference(),
        applicant: applicantId,
        property: property._id,
        owner: property.owner,
        message: cleanMessage || undefined,
        status: "PENDING",
        activeKey,
        history: [
          {
            action: "SUBMITTED",
            by: applicantId,
            at: new Date(),
          },
        ],
      });
    } catch (error) {
      // Unique index on activeKey — concurrent duplicate submission.
      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      ) {
        res.status(409).json({
          success: false,
          message:
            "You already have an active application for this property.",
        });
        return;
      }
      throw error;
    }

    const populated = await RentalApplication.findById(application._id)
      .populate(APPLICATION_POPULATE)
      .lean();

    // Notify the property owner about the new application. Fire-and-forget:
    // notification failures must never fail the submission.
    const applicantName = res.locals.authUser?.fullName ?? "A house seeker";
    const propertyTitle =
      (populated?.property as { title?: string } | null)?.title ??
      "your property";
    void notifyUserById(
      String(property.owner),
      "New rental application",
      `${applicantName} submitted a rental application for ${propertyTitle} (${application.reference}).`,
      "accountUpdates",
      {
        type: "APPLICATION",
        dedupeKey: `application:${application._id}:submitted`,
      }
    );

    res.status(201).json({
      success: true,
      message: "Your rental application has been submitted.",
      data: {
        application: populated,
      },
    });
  } catch (error) {
    console.error("Submit rental application error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit your application. Please try again.",
    });
  }
}

/**
 * House seeker views their own rental applications.
 */
export async function getMyApplications(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const applicantId = res.locals.authUser.id;

    const applications = await RentalApplication.find({
      applicant: applicantId,
    })
      .populate(APPLICATION_POPULATE)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        applications: applications.map((application) => ({
          ...application,
          id: String(application._id),
        })),
      },
    });
  } catch (error) {
    console.error("Get my applications error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your applications.",
    });
  }
}

/**
 * House seeker views a single application they own.
 */
export async function getMyApplication(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const applicantId = res.locals.authUser.id;
    const { applicationId } = req.params;

    if (!mongoose.isValidObjectId(applicationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
      return;
    }

    const application = await RentalApplication.findOne({
      _id: applicationId,
      applicant: applicantId,
    })
      .populate(APPLICATION_POPULATE)
      .lean();

    if (!application) {
      res.status(404).json({
        success: false,
        message: "Application not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        application: {
          ...application,
          id: String(application._id),
        },
      },
    });
  } catch (error) {
    console.error("Get application error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve this application.",
    });
  }
}

/**
 * House seeker withdraws their own active application.
 */
export async function withdrawApplication(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const applicantId = res.locals.authUser.id;
    const { applicationId } = req.params;

    if (!mongoose.isValidObjectId(applicationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
      return;
    }

    const application = await RentalApplication.findOne({
      _id: applicationId,
      applicant: applicantId,
    });

    if (!application) {
      res.status(404).json({
        success: false,
        message: "Application not found.",
      });
      return;
    }

    if (!ACTIVE_APPLICATION_STATUSES.includes(application.status)) {
      res.status(409).json({
        success: false,
        message:
          "Only pending or under-review applications can be withdrawn.",
      });
      return;
    }

    application.status = "WITHDRAWN";
    application.activeKey = undefined;
    application.history.push({
      action: "WITHDRAWN",
      by: applicantId,
      at: new Date(),
    });
    await application.save();

    const populated = await RentalApplication.findById(application._id)
      .populate(APPLICATION_POPULATE)
      .lean();

    res.status(200).json({
      success: true,
      message: "Your application has been withdrawn.",
      data: {
        application: {
          ...populated,
          id: String(populated?._id),
        },
      },
    });
  } catch (error) {
    console.error("Withdraw application error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to withdraw your application. Please try again.",
    });
  }
}
