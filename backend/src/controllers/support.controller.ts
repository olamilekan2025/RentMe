import { Request, Response } from "express";
import mongoose from "mongoose";

import SupportTicket, {
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
} from "../models/support-ticket.model";
import Property from "../models/property.model";

// POST /api/v1/support/tickets
export async function createTicket(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = res.locals.authUser?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const { subject, category, priority, relatedProperty, description } =
      req.body;

    if (
      typeof subject !== "string" ||
      typeof category !== "string" ||
      typeof description !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide all required ticket details.",
      });
      return;
    }

    const cleanSubject = subject.trim();
    const cleanDescription = description.trim();

    if (!SUPPORT_CATEGORIES.includes(category as never)) {
      res.status(400).json({
        success: false,
        message: "Please choose a valid support category.",
      });
      return;
    }

    const cleanPriority =
      typeof priority === "string" &&
      SUPPORT_PRIORITIES.includes(priority as never)
        ? priority
        : "NORMAL";

    if (!cleanSubject || cleanSubject.length > 150) {
      res.status(400).json({
        success: false,
        message: "Subject must be between 1 and 150 characters.",
      });
      return;
    }

    if (cleanDescription.length < 10 || cleanDescription.length > 5000) {
      res.status(400).json({
        success: false,
        message: "Description must be between 10 and 5000 characters.",
      });
      return;
    }

    let propertyRef: mongoose.Types.ObjectId | undefined;
    if (relatedProperty !== undefined && relatedProperty !== "") {
      if (
        typeof relatedProperty !== "string" ||
        !mongoose.isValidObjectId(relatedProperty)
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid related property.",
        });
        return;
      }

      // Only allow linking a property the agent actually owns/manages.
      const property = await Property.findOne({
        _id: relatedProperty,
        owner: userId,
      }).select("_id");

      if (!property) {
        res.status(400).json({
          success: false,
          message: "The selected property was not found on your account.",
        });
        return;
      }

      propertyRef = property._id as mongoose.Types.ObjectId;
    }

    const ticket = await SupportTicket.create({
      user: userId,
      subject: cleanSubject,
      category,
      priority: cleanPriority,
      relatedProperty: propertyRef,
      description: cleanDescription,
    });

    res.status(201).json({
      success: true,
      message: "Support request submitted.",
      data: { ticket },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to submit your support request. Please try again.",
    });
  }
}

// GET /api/v1/support/tickets?status=&category=
export async function listMyTickets(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = res.locals.authUser?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const filter: Record<string, unknown> = { user: userId };

    if (
      typeof req.query.status === "string" &&
      SUPPORT_TICKET_STATUSES.includes(req.query.status as never)
    ) {
      filter.status = req.query.status;
    }

    if (
      typeof req.query.category === "string" &&
      SUPPORT_CATEGORIES.includes(req.query.category as never)
    ) {
      filter.category = req.query.category;
    }

    const tickets = await SupportTicket.find(filter)
      .select("-replies")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.status(200).json({
      success: true,
      message: "Support requests retrieved.",
      data: { tickets },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load your support requests.",
    });
  }
}

// GET /api/v1/support/tickets/:id
export async function getMyTicket(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = res.locals.authUser?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid ticket ID." });
      return;
    }

    const ticket = await SupportTicket.findOne({ _id: id, user: userId })
      .populate("relatedProperty", "title slug")
      .lean();

    if (!ticket) {
      res.status(404).json({
        success: false,
        message: "Support request not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Support request retrieved.",
      data: { ticket },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load this support request.",
    });
  }
}

// POST /api/v1/support/tickets/:id/replies
export async function replyToTicket(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = res.locals.authUser?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const { id } = req.params;
    const { body } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid ticket ID." });
      return;
    }

    if (typeof body !== "string" || !body.trim() || body.trim().length > 5000) {
      res.status(400).json({
        success: false,
        message: "Reply must be between 1 and 5000 characters.",
      });
      return;
    }

    const ticket = await SupportTicket.findOne({ _id: id, user: userId });

    if (!ticket) {
      res.status(404).json({
        success: false,
        message: "Support request not found.",
      });
      return;
    }

    if (ticket.status === "CLOSED") {
      res.status(400).json({
        success: false,
        message: "This ticket is closed and can no longer receive replies.",
      });
      return;
    }

    ticket.replies.push({
      author: new mongoose.Types.ObjectId(userId),
      isStaff: false,
      body: body.trim(),
    });

    // A user reply reopens resolved tickets for review.
    if (ticket.status === "RESOLVED") {
      ticket.status = "OPEN";
    }

    await ticket.save();

    res.status(201).json({
      success: true,
      message: "Reply added.",
      data: { ticket },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to add your reply. Please try again.",
    });
  }
}
