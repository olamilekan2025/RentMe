"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";

import { submitContactMessage } from "@/lib/api/contact";
import { ApiError } from "@/lib/api";

const categories = [
  "General enquiry",
  "House seeker assistance",
  "Landlord assistance",
  "Agent assistance",
  "Technical support",
  "Feedback",
  "Other",
];

const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";
const labelClass = "mb-2 block text-sm text-zinc-300";
const errorClass = "mt-1.5 text-xs text-red-400";

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  category: string;
  message: string;
}

const initialState: FormState = {
  fullName: "",
  email: "",
  phone: "",
  subject: "",
  category: "",
  message: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>(
    {}
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function update(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setNotice(null);
    setIsSent(false);
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};

    if (!form.fullName.trim()) next.fullName = "Full name is required.";
    else if (form.fullName.trim().length > 120)
      next.fullName = "Name must be under 120 characters.";

    if (!form.email.trim()) next.email = "Email address is required.";
    else if (!EMAIL_REGEX.test(form.email.trim()))
      next.email = "Enter a valid email address.";
    else if (form.email.trim().length > 254)
      next.email = "Email must be under 254 characters.";

    if (form.phone.trim().length > 30)
      next.phone = "Phone number must be under 30 characters.";

    if (!form.subject.trim()) next.subject = "Subject is required.";
    else if (form.subject.trim().length > 150)
      next.subject = "Subject must be under 150 characters.";

    if (!form.category) next.category = "Please choose a category.";

    if (!form.message.trim()) next.message = "Message is required.";
    else if (form.message.trim().length > 5000)
      next.message = "Message must be under 5,000 characters.";

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;

    if (!validate()) return;

    setIsSubmitting(true);
    setNotice(null);

    try {
      await submitContactMessage({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject.trim(),
        category: form.category,
        message: form.message.trim(),
      });

      setForm(initialState);
      setErrors({});
      setIsSent(true);
      setNotice({
        type: "success",
        text: "Message sent — thank you for reaching out. We'll get back to you soon.",
      });
    } catch (error) {
      // Form values are preserved so the user can retry.
      setNotice({
        type: "error",
        text:
          error instanceof ApiError
            ? error.message
            : "Unable to send your message right now. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-full-name" className={labelClass}>
            Full name <span className="text-blue-400">*</span>
          </label>
          <input
            id="contact-full-name"
            type="text"
            required
            maxLength={120}
            value={form.fullName}
            onChange={(event) => update("fullName", event.target.value)}
            placeholder="Enter your full name"
            aria-invalid={Boolean(errors.fullName)}
            className={inputClass}
          />
          {errors.fullName && (
            <p className={errorClass} role="alert">
              {errors.fullName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-email" className={labelClass}>
            Email address <span className="text-blue-400">*</span>
          </label>
          <input
            id="contact-email"
            type="email"
            required
            maxLength={254}
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            className={inputClass}
          />
          {errors.email && (
            <p className={errorClass} role="alert">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-phone" className={labelClass}>
            Phone number{" "}
            <span className="text-xs text-zinc-500">(optional)</span>
          </label>
          <input
            id="contact-phone"
            type="tel"
            maxLength={30}
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            placeholder="e.g. +234 ..."
            aria-invalid={Boolean(errors.phone)}
            className={inputClass}
          />
          {errors.phone && (
            <p className={errorClass} role="alert">
              {errors.phone}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-category" className={labelClass}>
            Enquiry category <span className="text-blue-400">*</span>
          </label>
          <select
            id="contact-category"
            required
            value={form.category}
            onChange={(event) => update("category", event.target.value)}
            aria-invalid={Boolean(errors.category)}
            className={`${inputClass} cursor-pointer appearance-none bg-[#0A0A0A]`}
          >
            <option value="" disabled className="bg-black">
              Select a category
            </option>
            {categories.map((category) => (
              <option key={category} value={category} className="bg-black">
                {category}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className={errorClass} role="alert">
              {errors.category}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className={labelClass}>
          Subject <span className="text-blue-400">*</span>
        </label>
        <input
          id="contact-subject"
          type="text"
          required
          maxLength={150}
          value={form.subject}
          onChange={(event) => update("subject", event.target.value)}
          placeholder="What is this about?"
          aria-invalid={Boolean(errors.subject)}
          className={inputClass}
        />
        {errors.subject && (
          <p className={errorClass} role="alert">
            {errors.subject}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="contact-message" className={labelClass}>
          Message <span className="text-blue-400">*</span>
        </label>
        <textarea
          id="contact-message"
          required
          rows={6}
          maxLength={5000}
          value={form.message}
          onChange={(event) => update("message", event.target.value)}
          placeholder="Tell us how we can help..."
          aria-invalid={Boolean(errors.message)}
          className={`${inputClass} resize-none`}
        />
        <div className="mt-1.5 flex items-center justify-between">
          {errors.message ? (
            <p className={errorClass} role="alert">
              {errors.message}
            </p>
          ) : (
            <span />
          )}
          <span className="text-xs text-zinc-600">
            {form.message.length}/5000
          </span>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm leading-6 ${
            notice.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          }`}
        >
          {notice.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition-all duration-300 hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        {isSubmitting ? "Sending..." : isSent ? "Send Another Message" : "Send Message"}
      </button>
    </form>
  );
}
