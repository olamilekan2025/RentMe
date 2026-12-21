"use client";

import { useState, type FormEvent } from "react";
import { Flag, X } from "lucide-react";

import {
  FRAUD_REPORT_CATEGORIES,
  FRAUD_REPORT_CATEGORY_LABELS,
  type FraudReportCategory,
} from "@/lib/report-types";
import { submitFraudReport } from "@/lib/reports";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

interface ReportDialogProps {
  propertyId?: string;
  reportedUserId?: string;
  reportedLabel?: string;
}

export default function ReportDialog({
  propertyId,
  reportedUserId,
  reportedLabel,
}: ReportDialogProps) {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const formData = new FormData(event.currentTarget);
    const category = String(
      formData.get("category") || ""
    ) as FraudReportCategory;
    const description = String(formData.get("description") || "").trim();
    const contactInfo = String(formData.get("contactInfo") || "").trim();

    if (!category || description.length < 10) {
      setErrorMessage(
        "Please choose a category and describe the issue (at least 10 characters)."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await submitFraudReport({
        category,
        description,
        propertyId,
        reportedUserId,
        contactInfo: contactInfo || undefined,
      });

      setSuccessMessage(
        "Thank you. Your report has been submitted for review."
      );
      event.currentTarget.reset();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage(
          "We couldn't submit your report. Please try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <p className="text-xs text-zinc-500">
        <a
          href="/login"
          className="font-medium text-[#60A5FA] transition hover:text-white"
        >
          Sign in
        </a>{" "}
        to report this {reportedLabel ?? "listing"}.
      </p>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-red-500/40 hover:text-red-300"
      >
        <Flag size={12} />
        Report
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report a concern"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Report a concern
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Reports are reviewed by our trust &amp; safety team. False
                  reports may be investigated.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close report form"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            {successMessage ? (
              <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <p className="text-sm text-emerald-300">{successMessage}</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-4 h-10 w-full rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Category
                  </label>
                  <select name="category" required className={inputClass}>
                    <option value="">Select a category</option>
                    {FRAUD_REPORT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {FRAUD_REPORT_CATEGORY_LABELS[category]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Description
                  </label>
                  <textarea
                    name="description"
                    required
                    minLength={10}
                    rows={4}
                    placeholder="Describe what happened..."
                    className={`${inputClass} h-auto py-2.5 leading-6`}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Contact info (optional)
                  </label>
                  <input
                    name="contactInfo"
                    type="text"
                    placeholder="Phone or email if we may contact you"
                    className={inputClass}
                  />
                </div>

                {errorMessage && (
                  <p className="text-xs text-red-400">{errorMessage}</p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex h-11 w-full items-center justify-center rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Submitting..." : "Submit report"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
