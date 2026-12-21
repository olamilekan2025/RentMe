import { Request, Response } from "express";

import ContactMessage, {
  CONTACT_CATEGORIES,
  ContactCategory,
} from "../models/contact-message.model";

const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const CATEGORY_MAP: Record<string, ContactCategory> = {
  "General enquiry": "GENERAL",
  "House seeker assistance": "HOUSE_SEEKER",
  "Landlord assistance": "LANDLORD",
  "Agent assistance": "AGENT",
  "Technical support": "TECHNICAL_SUPPORT",
  Feedback: "FEEDBACK",
  Other: "OTHER",
};

/**
 * Public contact form submission.
 * No authentication required — visitors can reach the team before signing up.
 */
export async function submitContactMessage(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { fullName, email, phone, subject, category, message } = req.body;

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof subject !== "string" ||
      typeof category !== "string" ||
      typeof message !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide all required contact details.",
      });
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = typeof phone === "string" ? phone.trim() : "";
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    const mappedCategory = CATEGORY_MAP[category];

    if (!mappedCategory) {
      res.status(400).json({
        success: false,
        message: "Please choose a valid enquiry category.",
      });
      return;
    }

    if (!cleanName || cleanName.length > 120) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid full name.",
      });
      return;
    }

    if (!isValidEmail(cleanEmail) || cleanEmail.length > 254) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
      return;
    }

    if (cleanPhone.length > 30) {
      res.status(400).json({
        success: false,
        message: "Phone number is too long.",
      });
      return;
    }

    if (!cleanSubject || cleanSubject.length > 150) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid subject.",
      });
      return;
    }

    if (cleanMessage.length < 10 || cleanMessage.length > 5000) {
      res.status(400).json({
        success: false,
        message: "Message must be between 10 and 5000 characters.",
      });
      return;
    }

    const contactMessage = await ContactMessage.create({
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone || undefined,
      subject: cleanSubject,
      category: mappedCategory,
      message: cleanMessage,
    });

    res.status(201).json({
      success: true,
      message: "Your message has been received. We'll get back to you soon.",
      data: {
        id: contactMessage._id,
        status: contactMessage.status,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to send your message. Please try again.",
    });
  }
}

// Re-export for route-level validation reference.
export { CONTACT_CATEGORIES };
