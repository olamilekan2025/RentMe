
import { Request, Response } from "express";
import mongoose from "mongoose";

import Enquiry, {
  ENQUIRY_STATUSES,
  EnquiryStatus,
} from "../models/enquiry.model";

import Property from "../models/property.model";
import User from "../models/user.model";
import { notifyUserById } from "../services/notification.service";

const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

/**
 * House seeker submits an enquiry about a property.
 * The recipient is always taken from the property's database owner.
 */
export async function createEnquiry(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const houseSeekerId = res.locals.authUser?.id;

    const { propertyId } = req.params;
    const { fullName, email, phone, message } = req.body;

    if (!mongoose.isValidObjectId(propertyId)) {
      res.status(400).json({
        success: false,
        message: "Invalid property ID.",
      });
      return;
    }

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      typeof message !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide all required enquiry details.",
      });
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanMessage = message.trim();

    if (
      !cleanName ||
      cleanName.length > 100 ||
      !isValidEmail(cleanEmail) ||
      cleanEmail.length > 254 ||
      !cleanPhone ||
      cleanPhone.length > 30 ||
      cleanMessage.length < 10 ||
      cleanMessage.length > 2000
    ) {
      res.status(400).json({
        success: false,
        message:
          "Please check your name, email, phone number and message. Your message must contain at least 10 characters.",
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

    const enquiry = await Enquiry.create({
      property: property._id,
      houseSeeker: houseSeekerId,
      recipient: property.owner,
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      message: cleanMessage,
    });

    // Notify the property's owner (landlord or managing agent) about the new
    // enquiry. The recipient comes from the property record — never from the
    // request. Fire-and-forget so notification issues cannot fail the enquiry.
    const propertyTitle = property.title ?? "your property";
    // Only link when a real dashboard page exists for the owner's role.
    const owner = await User.findById(property.owner).select("role").lean();
    void notifyUserById(
      String(property.owner),
      "New property enquiry",
      `${cleanName} sent an enquiry about ${propertyTitle}. View it under your received enquiries.`,
      "accountUpdates",
      {
        type: "ENQUIRY",
        link:
          owner?.role === "AGENT" ? "/dashboard/agent/enquiries" : undefined,
        dedupeKey: `enquiry:${enquiry._id}:created`,
      }
    );

    res.status(201).json({
      success: true,
      message: "Your enquiry has been sent successfully.",
      data: {
        enquiry,
      },
    });
  } catch (error) {
    console.error("Create enquiry error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit your enquiry. Please try again.",
    });
  }
}

/**
 * House seeker views enquiries they have submitted.
 */
export async function getMyEnquiries(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const houseSeekerId = res.locals.authUser.id;

    const enquiries = await Enquiry.find({
      houseSeeker: houseSeekerId,
    })
      .populate(
        "property",
        "title slug town address type bedrooms bathrooms price rentPeriod images status"
      )
      .populate("recipient", "fullName role")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        enquiries,
      },
    });
  } catch (error) {
    console.error("Get my enquiries error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your enquiries.",
    });
  }
}

/**
 * Landlords and agents view enquiries sent to them.
 */
export async function getReceivedEnquiries(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const recipientId = authUser.id;

    // SUPER_ADMIN sees every enquiry across the platform; landlords and
    // agents only see enquiries addressed to them.
    const filter =
      authUser.role === "SUPER_ADMIN" ? {} : { recipient: recipientId };

    const enquiries = await Enquiry.find(filter)
      .populate(
        "property",
        "title slug town address type bedrooms bathrooms price rentPeriod images"
      )
      .populate("houseSeeker", "fullName email phone")
      .populate("recipient", "fullName role")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        enquiries,
      },
    });
  } catch (error) {
    console.error("Get received enquiries error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve received enquiries.",
    });
  }
}

/**
 * Only the landlord or agent who received an enquiry can update its status.
 */
export async function updateEnquiryStatus(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const recipientId = res.locals.authUser.id;
    const { enquiryId } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(enquiryId)) {
      res.status(400).json({
        success: false,
        message: "Invalid enquiry ID.",
      });
      return;
    }

    if (
      typeof status !== "string" ||
      !ENQUIRY_STATUSES.includes(status as EnquiryStatus)
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid enquiry status.",
      });
      return;
    }

    const previous = await Enquiry.findOne({
      _id: enquiryId,
      recipient: recipientId,
    })
      .select("status houseSeeker property")
      .lean();

    if (!previous) {
      res.status(404).json({
        success: false,
        message: "Enquiry not found.",
      });
      return;
    }

    const enquiry = await Enquiry.findByIdAndUpdate(
      enquiryId,
      {
        $set: {
          status,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!enquiry) {
      res.status(404).json({
        success: false,
        message: "Enquiry not found.",
      });
      return;
    }

    // Notify the house seeker only when the status genuinely changed.
    if (previous.status !== status && previous.houseSeeker) {
      const propertyDoc = await Property.findById(previous.property)
        .select("title")
        .lean();
      const propertyTitle = propertyDoc?.title ?? "the property";
      const statusLabel = String(status)
        .toLowerCase()
        .replace(/_/g, " ");
      void notifyUserById(
        String(previous.houseSeeker),
        "Enquiry status updated",
        `The status of your enquiry for ${propertyTitle} was updated to ${statusLabel}.`,
        "accountUpdates",
        {
          type: "ENQUIRY",
          link: "/dashboard/user/enquiries",
          dedupeKey: `enquiry:${enquiryId}:status:${status}`,
        }
      );
    }

    res.status(200).json({
      success: true,
      message: "Enquiry status updated successfully.",
      data: {
        enquiry,
      },
    });
  } catch (error) {
    console.error("Update enquiry status error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update the enquiry status.",
    });
  }
}
