import type { Request, Response } from "express";
import { Types } from "mongoose";

import Notification, {
  NOTIFICATION_TYPES,
  type NotificationType,
} from "../models/notification.model";

const PAGE_SIZE = 20;
const MAX_SEARCH_LENGTH = 100;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET /api/v1/notifications
export async function listNotifications(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    if (!authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const filter: Record<string, unknown> = { user: authUser.id };

    if (req.query.unread === "true") {
      filter.readAt = null;
    } else if (req.query.read === "true") {
      filter.readAt = { $ne: null };
    }

    const type = typeof req.query.type === "string" ? req.query.type : "";
    if ((NOTIFICATION_TYPES as readonly string[]).includes(type)) {
      filter.type = type as NotificationType;
    }

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, MAX_SEARCH_LENGTH)
        : "";
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ title: regex }, { message: regex }];
    }

    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);

    const [notifications, total, unreadCount, totalAll, readAll] =
      await Promise.all([
        Notification.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * PAGE_SIZE)
          .limit(PAGE_SIZE)
          .select("type title message link readAt createdAt"),
        Notification.countDocuments(filter),
        Notification.countDocuments({ user: authUser.id, readAt: null }),
        Notification.countDocuments({ user: authUser.id }),
        Notification.countDocuments({ user: authUser.id, readAt: { $ne: null } }),
      ]);

    res.status(200).json({
      success: true,
      message: "Notifications retrieved.",
      data: {
        notifications,
        unreadCount,
        stats: {
          total: totalAll,
          unread: unreadCount,
          read: readAll,
        },
        pagination: {
          page,
          pageSize: PAGE_SIZE,
          total,
          pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
        },
      },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to load notifications.",
    });
  }
}

// GET /api/v1/notifications/unread-count
export async function getUnreadCount(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    if (!authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const count = await Notification.countDocuments({
      user: authUser.id,
      readAt: null,
    });

    res.status(200).json({
      success: true,
      message: "Unread count retrieved.",
      data: { count },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to load unread count.",
    });
  }
}

// PATCH /api/v1/notifications/:id/read
export async function markNotificationRead(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const id = String(req.params.id ?? "");
    if (!authUser || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid notification.",
      });
      return;
    }

    const result = await Notification.findOneAndUpdate(
      { _id: id, user: authUser.id, readAt: null },
      { $set: { readAt: new Date() } },
      { new: true }
    ).select("type title message link readAt createdAt");

    if (!result) {
      res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data: { notification: result },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to update this notification.",
    });
  }
}

// POST /api/v1/notifications/read-all
export async function markAllNotificationsRead(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    if (!authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const result = await Notification.updateMany(
      { user: authUser.id, readAt: null },
      { $set: { readAt: new Date() } }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      data: { markedCount: result.modifiedCount },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to update notifications.",
    });
  }
}

// DELETE /api/v1/notifications/:id
export async function deleteNotification(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const id = String(req.params.id ?? "");
    if (!authUser || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid notification.",
      });
      return;
    }

    const result = await Notification.deleteOne({
      _id: id,
      user: authUser.id,
    });

    if (result.deletedCount === 0) {
      res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted.",
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to delete this notification.",
    });
  }
}
