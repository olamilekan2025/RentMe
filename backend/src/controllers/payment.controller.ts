
import { randomBytes } from "crypto";
import { Request, Response } from "express";
import mongoose from "mongoose";

import Payment, {
  PAYMENT_PROVIDERS,
  PAYMENT_PURPOSES,
  PAYMENT_STATUSES,
} from "../models/payment.model";
import Property from "../models/property.model";
import Rental from "../models/rental.model";
import User from "../models/user.model";
import { notifyUserById } from "../services/notification.service";

const PAYMENT_POPULATE = [
  {
    path: "property",
    select:
      "title slug town address type bedrooms bathrooms images status",
  },
  { path: "owner", select: "fullName role" },
  { path: "tenant", select: "fullName role" },
];

function serializePayment(payment: unknown) {
  const doc = (
    payment as { toObject?: () => Record<string, unknown> }
  ).toObject
    ? (payment as { toObject: () => Record<string, unknown> }).toObject()
    : (payment as Record<string, unknown>);

  return {
    ...doc,
    id: String(doc._id),
    _id: undefined,
    __v: undefined,
  };
}

function generateReference(): string {
  return `PAY-${randomBytes(4).toString("hex").toUpperCase()}`;
}

/**
 * USER: list the authenticated tenant's own payment records.
 */
export async function getMyPayments(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const tenantId = res.locals.authUser.id;

    const payments = await Payment.find({ tenant: tenantId })
      .populate(PAYMENT_POPULATE)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        payments: payments.map((payment) =>
          serializePayment(payment)
        ),
      },
    });
  } catch (error) {
    console.error("Get my payments error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your payment history.",
    });
  }
}

/**
 * LANDLORD / AGENT / SUPER_ADMIN: list payments for rentals they own.
 */
export async function getManagedPayments(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;

    const filter =
      authUser.role === "SUPER_ADMIN"
        ? {}
        : { owner: authUser.id };

    const payments = await Payment.find(filter)
      .populate(PAYMENT_POPULATE)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        payments: payments.map((payment) =>
          serializePayment(payment)
        ),
      },
    });
  } catch (error) {
    console.error("Get managed payments error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve payment records.",
    });
  }
}

/**
 * LANDLORD / AGENT / SUPER_ADMIN: record a payment settled outside the
 * platform (cash, bank transfer, etc.). A USER can never create,
 * confirm or modify payment records.
 */
export async function recordPayment(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const {
      rentalId,
      amount,
      purpose,
      status,
      provider,
      providerReference,
      paidAt,
      note,
    } = req.body ?? {};

    if (!mongoose.isValidObjectId(rentalId)) {
      res.status(400).json({
        success: false,
        message: "Invalid rental ID.",
      });
      return;
    }

    const rental = await Rental.findById(rentalId).select(
      "tenant property owner status"
    );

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
          "You can only record payments for your own rental agreements.",
      });
      return;
    }

    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount < 1
    ) {
      res.status(400).json({
        success: false,
        message: "Amount must be a positive number.",
      });
      return;
    }

    if (
      typeof purpose !== "string" ||
      !(PAYMENT_PURPOSES as readonly string[]).includes(purpose)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid payment purpose.",
      });
      return;
    }

    // Only offline settlement statuses may be recorded. There is no
    // gateway, so PENDING/FAILED states exist for completeness but are
    // not created through this endpoint unless explicitly passed.
    const cleanStatus =
      typeof status === "string" &&
      (PAYMENT_STATUSES as readonly string[]).includes(status)
        ? (status as (typeof PAYMENT_STATUSES)[number])
        : "SUCCESSFUL";

    const cleanProvider =
      typeof provider === "string" &&
      (PAYMENT_PROVIDERS as readonly string[]).includes(provider)
        ? (provider as (typeof PAYMENT_PROVIDERS)[number])
        : "OFFLINE";

    const cleanProviderRef =
      typeof providerReference === "string" &&
      providerReference.trim()
        ? providerReference.trim().slice(0, 200)
        : undefined;

    const parsedPaidAt =
      typeof paidAt === "string" ? new Date(paidAt) : new Date();

    if (Number.isNaN(parsedPaidAt.getTime())) {
      res.status(400).json({
        success: false,
        message: "Invalid payment date.",
      });
      return;
    }

    // Reject exact duplicates: same rental + purpose + amount + provider
    // reference already recorded.
    if (cleanProviderRef) {
      const duplicate = await Payment.findOne({
        providerReference: cleanProviderRef,
      }).select("_id");

      if (duplicate) {
        res.status(409).json({
          success: false,
          message:
            "A payment with this reference has already been recorded.",
        });
        return;
      }
    }

    const tenant = await User.findById(rental.tenant).select(
      "role status"
    );

    if (!tenant || tenant.role !== "USER") {
      res.status(400).json({
        success: false,
        message: "The rental tenant is no longer a valid account.",
      });
      return;
    }

    let payment;
    try {
      payment = await Payment.create({
        paymentReference: generateReference(),
        tenant: rental.tenant,
        rental: rental._id,
        property: rental.property,
        owner: rental.owner,
        amount,
        currency: "NGN",
        purpose,
        status: cleanStatus,
        provider: cleanProvider,
        providerReference: cleanProviderRef,
        paidAt:
          cleanStatus === "SUCCESSFUL" || cleanStatus === "REFUNDED"
            ? parsedPaidAt
            : undefined,
        note:
          typeof note === "string" && note.trim()
            ? note.trim().slice(0, 1000)
            : undefined,
        recordedBy: authUser.id,
      });
    } catch (error) {
      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      ) {
        res.status(409).json({
          success: false,
          message:
            "A payment with this reference has already been recorded.",
        });
        return;
      }
      throw error;
    }

    const populated = await Payment.findById(payment._id)
      .populate(PAYMENT_POPULATE)
      .lean();

    const propertyTitle =
      (populated?.property as { title?: string } | null)?.title ??
      "your rental";
    void notifyUserById(
      String(rental.tenant),
      "Payment recorded",
      `A payment of ₦${amount.toLocaleString("en-NG")} (${purpose.toLowerCase().replace(/_/g, " ")}) was recorded for ${propertyTitle}. Reference: ${payment.paymentReference}.`,
      "accountUpdates",
      {
        type: "PAYMENT",
        link: "/dashboard/user/payments",
        dedupeKey: `payment:${payment._id}:recorded`,
      }
    );

    res.status(201).json({
      success: true,
      message: "Payment recorded.",
      data: {
        payment: populated ? serializePayment(populated) : null,
      },
    });
  } catch (error) {
    console.error("Record payment error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to record the payment. Please try again.",
    });
  }
}
