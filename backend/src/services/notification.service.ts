
import Notification, {
  type NotificationType,
} from "../models/notification.model";
import User from "../models/user.model";
import { sendAuthEmail } from "./email.service";

const APP_NAME = "RentMe Osun";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function deliver(
  to: string,
  subject: string,
  bodyText: string
): Promise<void> {
  try {
    await sendAuthEmail({
      to,
      subject,
      text: bodyText,
      html: `<p>${escapeHtml(bodyText)}</p>`,
    });
  } catch (error) {
    // Notifications must never break the main request flow.
    console.error("Notification delivery failed:", error);
  }
}

export type NotificationCategory =
  | "accountUpdates"
  | "verificationUpdates"
  | "securityAlerts";

export async function notifyUserById(
  userId: string,
  subject: string,
  bodyText: string,
  category: NotificationCategory = "accountUpdates",
  meta?: { type?: NotificationType; link?: string; dedupeKey?: string }
): Promise<void> {
  let isNew = true;

  try {
    // Persist the in-app notification first — it is independent of email
    // preferences and must never break the calling request flow.
    // When a dedupeKey is supplied the (user, dedupeKey) pair is unique, so a
    // retried business operation cannot create a duplicate notification.
    const doc = {
      user: userId,
      type: meta?.type ?? "ACCOUNT",
      title: subject.slice(0, 150),
      message: bodyText.slice(0, 2000),
      link: meta?.link,
      dedupeKey: meta?.dedupeKey,
    };

    if (meta?.dedupeKey) {
      const result = await Notification.updateOne(
        { user: userId, dedupeKey: meta.dedupeKey },
        { $setOnInsert: doc },
        { upsert: true }
      );
      isNew = result.upsertedCount > 0;
    } else {
      await Notification.create(doc);
    }
  } catch (error) {
    console.error("In-app notification failed:", error);
  }

  if (!isNew) {
    return;
  }

  try {
    const user = await User.findById(userId).select(
      "email fullName notificationPreferences"
    );

    const prefs = user?.notificationPreferences;
    if (prefs?.emailEnabled === false) {
      return;
    }
    if (prefs && prefs[category] === false) {
      return;
    }

    if (user?.email) {
      await deliver(user.email, subject, bodyText);
    }
  } catch (error) {
    console.error("User notification failed:", error);
  }
}

export async function notifyAdmins(
  subject: string,
  bodyText: string
): Promise<void> {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;

  if (!adminEmail) {
    return;
  }

  await deliver(adminEmail, `${APP_NAME}: ${subject}`, bodyText);
}

export const notificationTemplates = {
  applicationSubmitted(role: string) {
    return {
      subject: `${APP_NAME} application received`,
      body: `Your ${role.toLowerCase()} application has been received and is pending review. We will email you once a decision is made.`,
    };
  },
  applicationApproved(role: string) {
    return {
      subject: `${APP_NAME} application approved`,
      body: `Congratulations — your ${role.toLowerCase()} application has been approved. You can now sign in and access your dashboard.`,
    };
  },
  applicationRejected(role: string, reason?: string) {
    return {
      subject: `${APP_NAME} application update`,
      body: `Your ${role.toLowerCase()} application was not approved.${reason ? ` Reason: ${reason}` : ""} Contact support if you believe this is a mistake.`,
    };
  },
  informationRequested(message: string) {
    return {
      subject: `${APP_NAME} — additional information required`,
      body: `The review team has requested more information for your application: ${message}`,
    };
  },
  accountSuspended(reason: string) {
    return {
      subject: `${APP_NAME} account suspended`,
      body: `Your account has been suspended. Reason: ${reason}. If you believe this is a mistake, contact support to appeal.`,
    };
  },
  accountReactivated() {
    return {
      subject: `${APP_NAME} account reactivated`,
      body: "Your account has been reactivated. You can sign in again.",
    };
  },
  identityVerified() {
    return {
      subject: `${APP_NAME} identity verified`,
      body: "Your identity has been verified successfully.",
    };
  },
  identityRejected(reason?: string) {
    return {
      subject: `${APP_NAME} identity verification update`,
      body: `Your identity verification was not successful.${reason ? ` Reason: ${reason}` : ""} You may submit again or contact support.`,
    };
  },
};
