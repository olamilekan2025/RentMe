"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  History,
  Loader2,
  ShieldCheck,
  StickyNote,
  X,
  XCircle,
} from "lucide-react";

import {
  approveApplication,
  getApplicationDetail,
  getApplicationHistory,
  getDocumentAccessUrl,
  rejectApplication,
  startApplicationReview,
  updateApplicationReviewNotes,
  type AdminApplication,
  type ApplicationDetail,
  type ApplicationHistoryEntry,
} from "@/lib/admin";
import { ApiError } from "@/lib/api";

const ID_TYPE_LABELS: Record<string, string> = {
  NIN: "National Identification Number (NIN)",
  BVN: "Bank Verification Number (BVN)",
  PASSPORT: "International Passport",
  DRIVERS_LICENSE: "Driver's Licence",
  VOTERS_CARD: "Voter's Card",
  OTHER_GOVERNMENT_ID: "Other Government-Issued ID",
};

const OWNERSHIP_LABELS: Record<string, string> = {
  OWNER: "Property owner",
  PROPERTY_MANAGER: "Property manager",
  COMPANY_REPRESENTATIVE: "Company representative",
  OTHER: "Other arrangement",
};

const DOCUMENT_CATEGORY_LABELS: Record<string, string> = {
  IDENTITY: "Identity document",
  OWNERSHIP: "Ownership evidence",
  MANAGEMENT_AGREEMENT: "Management agreement",
  AUTHORIZATION_LETTER: "Authorisation letter",
  COMPANY_REGISTRATION: "Company registration",
  AGENCY_AFFILIATION: "Agency affiliation",
  PROFESSIONAL_REFERENCE: "Professional reference",
  PROPERTY_EVIDENCE: "Property evidence",
  OTHER: "Supporting document",
};

const statusColors: Record<string, string> = {
  PENDING: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  UNDER_REVIEW: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  VERIFIED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  APPROVED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  ACTIVE: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  REJECTED: "text-red-300 border-red-500/30 bg-red-500/10",
  SUSPENDED: "text-red-300 border-red-500/30 bg-red-500/10",
  SUBMITTED: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  UPLOADED: "text-zinc-300 border-zinc-500/30 bg-zinc-500/10",
  ACCEPTED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  NOT_SUBMITTED: "text-zinc-400 border-zinc-600/30 bg-zinc-500/10",
};

export function StatusBadge({ status }: { status: string }) {
  const classes =
    statusColors[status] ??
    "text-zinc-300 border-zinc-500/30 bg-zinc-500/10";

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${classes}`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-0.5 break-words text-sm text-zinc-200">{value}</p>
    </div>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
      <div className="mb-4 flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold text-white">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

function formatBytes(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatAction(action: string) {
  return action
    .replace(/^APPLICATION_/, "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

interface ApplicationDetailDrawerProps {
  application: AdminApplication | null;
  onClose: () => void;
  onChanged: () => void;
}

export default function ApplicationDetailDrawer({
  application,
  onClose,
  onChanged,
}: ApplicationDetailDrawerProps) {
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [history, setHistory] = useState<ApplicationHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [notesDirty, setNotesDirty] = useState(false);

  const applicationId = application?.id ?? null;
  const isOpen = Boolean(application);

  const loadDetail = useCallback(async () => {
    if (!applicationId) return;

    setIsLoading(true);
    setErrorMessage("");

    try {
      const [detailData, historyData] = await Promise.all([
        getApplicationDetail(applicationId),
        getApplicationHistory(applicationId),
      ]);

      setDetail(detailData);
      setHistory(historyData);
      setReviewNotes(detailData.user.application?.reviewNotes ?? "");
      setNotesDirty(false);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load application details."
      );
    } finally {
      setIsLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    if (isOpen && applicationId) {
      setDetail(null);
      setHistory([]);
      void loadDetail();
    }
  }, [isOpen, applicationId, loadDetail]);

  // Lock body scroll while the drawer is open.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  async function runAction(
    key: string,
    action: () => Promise<unknown>,
    successMessage: string,
    closeModal?: () => void
  ) {
    setActionBusy(key);
    setErrorMessage("");
    setNotice("");

    try {
      await action();
      setNotice(successMessage);
      closeModal?.();
      await loadDetail();
      onChanged();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "The action could not be completed."
      );
    } finally {
      setActionBusy(null);
    }
  }

  async function openDocument(documentId: string) {
    try {
      const { url } = await getDocumentAccessUrl(documentId);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to open the document."
      );
    }
  }

  const user = detail?.user;
  const appData = user?.application;
  const status = user?.status ?? application?.status ?? "";
  const isReviewable = status === "PENDING" || status === "UNDER_REVIEW";
  const isLandlord = user?.role === "LANDLORD" || application?.role === "LANDLORD";

  const initials =
    (user?.fullName || application?.fullName || "A")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "A";

  const reviewedByName =
    typeof appData?.reviewedBy === "object" && appData.reviewedBy
      ? appData.reviewedBy.fullName
      : undefined;

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close application details"
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <aside className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l border-white/10 bg-[#080808] shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/20 text-sm font-bold text-blue-400">
                  {initials}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-white">
                    {user?.fullName || application?.fullName}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-zinc-500">
                    {user?.email || application?.email}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={status} />
                    {detail?.identityVerification && (
                      <StatusBadge
                        status={
                          detail.identityVerification.status ?? "PENDING"
                        }
                      />
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {errorMessage && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {errorMessage}
                </div>
              )}
              {notice && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                  {notice}
                </div>
              )}

              {isLoading || !detail || !user ? (
                <div className="flex items-center justify-center py-20">
                  {isLoading ? (
                    <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
                  ) : (
                    <p className="text-sm text-zinc-500">
                      Application details unavailable.
                    </p>
                  )}
                </div>
              ) : (
                <>
                  {/* Review actions */}
                  {isReviewable && (
                    <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#0F0F10] p-4">
                      {status === "PENDING" && (
                        <button
                          type="button"
                          disabled={actionBusy !== null}
                          onClick={() =>
                            void runAction(
                              "review",
                              () =>
                                startApplicationReview(
                                  applicationId as string
                                ),
                              "Application marked as under review."
                            )
                          }
                          className="rounded-lg border border-blue-500/30 px-3.5 py-2 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/10 disabled:opacity-50"
                        >
                          {actionBusy === "review"
                            ? "Updating..."
                            : "Mark under review"}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={actionBusy !== null}
                        onClick={() => setApproveConfirmOpen(true)}
                        className="rounded-lg border border-emerald-500/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/10 disabled:opacity-50"
                      >
                        Approve application
                      </button>

                      <button
                        type="button"
                        disabled={actionBusy !== null}
                        onClick={() => setRejectModalOpen(true)}
                        className="rounded-lg border border-red-500/30 px-3.5 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
                      >
                        Reject application
                      </button>
                    </div>
                  )}

                  {/* Applicant information */}
                  <Section title="Applicant information">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                      <Field label="Full name" value={user.fullName} />
                      <Field label="Email" value={user.email} />
                      <Field label="Phone" value={user.phone} />
                      <Field
                        label="Application ID"
                        value={
                          <span className="font-mono text-xs">
                            {user.id}
                          </span>
                        }
                      />
                      <Field
                        label="Application type"
                        value={
                          isLandlord ? "Landlord" : "Real estate agent"
                        }
                      />
                      <Field
                        label="Submitted"
                        value={formatDate(appData?.submittedAt)}
                      />
                      <Field
                        label="Account created"
                        value={formatDate(user.createdAt)}
                      />
                      <Field
                        label="Email verified"
                        value={
                          user.emailVerifiedAt
                            ? formatDate(user.emailVerifiedAt)
                            : "Not verified"
                        }
                      />
                    </div>

                    {(appData?.residentialAddress ||
                      appData?.state ||
                      appData?.lga ||
                      appData?.town) && (
                      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-white/5 pt-4 sm:grid-cols-4">
                        <Field
                          label="Residential address"
                          value={appData.residentialAddress}
                        />
                        <Field label="State" value={appData.state} />
                        <Field label="LGA" value={appData.lga} />
                        <Field label="Town" value={appData.town} />
                      </div>
                    )}
                  </Section>

                  {/* Identity verification */}
                  <Section
                    title="Identity verification"
                    icon={
                      <ShieldCheck size={16} className="text-[#60A5FA]" />
                    }
                  >
                    {detail.identityVerification ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge
                            status={
                              detail.identityVerification.status ??
                              "PENDING"
                            }
                          />
                          <span className="text-xs text-zinc-500">
                            {detail.identityVerification.provider}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                          <Field
                            label="ID document type"
                            value={
                              ID_TYPE_LABELS[
                                detail.identityVerification.idType ??
                                  appData?.idType ??
                                  ""
                              ] ??
                              appData?.idType ??
                              "—"
                            }
                          />
                          <Field
                            label="Verified at"
                            value={formatDate(
                              detail.identityVerification.verifiedAt
                            )}
                          />
                          <Field
                            label="Expires"
                            value={formatDate(
                              detail.identityVerification.expiresAt
                            )}
                          />
                        </div>
                        {detail.identityVerification.reviewNotes && (
                          <p className="rounded-lg border border-white/5 bg-black/30 px-3 py-2 text-xs leading-5 text-zinc-400">
                            {detail.identityVerification.reviewNotes}
                          </p>
                        )}
                        {detail.identityVerification.failureReason && (
                          <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-300">
                            {detail.identityVerification.failureReason}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-zinc-500">
                        No identity verification submitted yet.
                      </p>
                    )}
                  </Section>

                  {/* Landlord / agent application information */}
                  {isLandlord ? (
                    <Section title="Landlord application">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                        <Field
                          label="Relationship to property"
                          value={
                            OWNERSHIP_LABELS[appData?.ownershipType ?? ""] ??
                            appData?.ownershipType ??
                            appData?.propertyOwnership
                          }
                        />
                        <Field
                          label="Property owner"
                          value={appData?.ownerFullName}
                        />
                        <Field
                          label="Owner contact"
                          value={appData?.ownerContact}
                        />
                        <Field
                          label="Company name"
                          value={appData?.companyName}
                        />
                        <Field
                          label="Company registration"
                          value={appData?.companyRegistration}
                        />
                        <Field label="Position" value={appData?.position} />
                        <Field
                          label="Other explanation"
                          value={appData?.otherExplanation}
                        />
                      </div>

                      {appData?.initialProperty && (
                        <div className="mt-4 border-t border-white/5 pt-4">
                          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                            Initial property
                          </p>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                            <Field
                              label="Title"
                              value={appData.initialProperty.title}
                            />
                            <Field
                              label="Address"
                              value={appData.initialProperty.address}
                            />
                            <Field
                              label="Town"
                              value={appData.initialProperty.town}
                            />
                            <Field
                              label="Type"
                              value={appData.initialProperty.type}
                            />
                            <Field
                              label="Bedrooms"
                              value={appData.initialProperty.bedrooms}
                            />
                            <Field
                              label="Bathrooms"
                              value={appData.initialProperty.bathrooms}
                            />
                          </div>
                        </div>
                      )}
                    </Section>
                  ) : (
                    <Section title="Agent application">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                        <Field
                          label="Agency / business name"
                          value={appData?.agencyName}
                        />
                        <Field
                          label="Business address"
                          value={appData?.businessAddress}
                        />
                        <Field
                          label="Business phone"
                          value={appData?.businessPhone}
                        />
                        <Field
                          label="Business email"
                          value={appData?.businessEmail}
                        />
                        <Field
                          label="Agency registration"
                          value={appData?.agencyRegistration}
                        />
                        <Field
                          label="Professional association"
                          value={appData?.professionalAssociation}
                        />
                        <Field
                          label="Operating location"
                          value={appData?.operatingLocation}
                        />
                        <Field
                          label="Years of experience"
                          value={appData?.yearsOfExperience}
                        />
                        <Field
                          label="Specialization"
                          value={appData?.specialization}
                        />
                        <Field
                          label="Languages"
                          value={appData?.languages?.join(", ")}
                        />
                      </div>
                      {appData?.biography && (
                        <div className="mt-4 border-t border-white/5 pt-4">
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                            Biography
                          </p>
                          <p className="text-sm leading-6 text-zinc-300">
                            {appData.biography}
                          </p>
                        </div>
                      )}
                    </Section>
                  )}

                  {/* Verification documents */}
                  <Section title="Verification documents">
                    {detail.documents.length === 0 ? (
                      <p className="text-sm text-zinc-500">
                        No documents uploaded yet.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {detail.documents.map((doc) => (
                          <li
                            key={doc.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-black/30 px-4 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <FileText
                                size={17}
                                className="shrink-0 text-[#60A5FA]"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-white">
                                  {doc.originalFilename}
                                </p>
                                <p className="mt-0.5 text-[11px] text-zinc-500">
                                  {DOCUMENT_CATEGORY_LABELS[doc.category] ??
                                    doc.category}{" "}
                                  · {formatBytes(doc.fileSize)} ·{" "}
                                  {formatDate(doc.createdAt)}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <StatusBadge status={doc.status} />
                              <button
                                type="button"
                                onClick={() => void openDocument(doc.id)}
                                className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-[#3B82F6]/50 hover:text-white"
                              >
                                <ExternalLink size={12} />
                                View
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Section>

                  {/* Review notes */}
                  {isReviewable && (
                    <Section
                      title="Internal review notes"
                      icon={
                        <StickyNote size={16} className="text-[#60A5FA]" />
                      }
                    >
                      <textarea
                        value={reviewNotes}
                        onChange={(event) => {
                          setReviewNotes(event.target.value);
                          setNotesDirty(true);
                        }}
                        rows={3}
                        maxLength={3000}
                        placeholder="Add private notes about this application..."
                        className="h-auto w-full rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                      />
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          disabled={!notesDirty || actionBusy !== null}
                          onClick={() =>
                            void runAction(
                              "notes",
                              () =>
                                updateApplicationReviewNotes(
                                  applicationId as string,
                                  reviewNotes
                                ),
                              "Review notes saved."
                            )
                          }
                          className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {actionBusy === "notes"
                            ? "Saving..."
                            : "Save notes"}
                        </button>
                      </div>
                    </Section>
                  )}

                  {/* Decision record */}
                  {(appData?.reviewedAt || appData?.rejectionReason || appData?.informationRequested) && (
                    <Section title="Decision record">
                      <div className="space-y-3">
                        {appData?.reviewedAt && (
                          <p className="text-sm text-zinc-300">
                            Reviewed by{" "}
                            <span className="font-medium text-white">
                              {reviewedByName ?? "an administrator"}
                            </span>{" "}
                            on {formatDate(appData.reviewedAt)}
                          </p>
                        )}
                        {appData?.rejectionReason && (
                          <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-red-300">
                              Rejection reason
                            </p>
                            <p className="mt-1 text-sm text-red-200">
                              {appData.rejectionReason}
                            </p>
                          </div>
                        )}
                        {appData?.informationRequested && (
                          <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                              Information requested
                            </p>
                            <p className="mt-1 text-sm text-amber-100">
                              {appData.informationRequested}
                            </p>
                            <p className="mt-1 text-[11px] text-amber-200/70">
                              {formatDate(appData.informationRequestedAt)}
                            </p>
                          </div>
                        )}
                      </div>
                    </Section>
                  )}

                  {/* History */}
                  <Section
                    title="Review history"
                    icon={<History size={16} className="text-[#60A5FA]" />}
                  >
                    {history.length === 0 ? (
                      <p className="text-sm text-zinc-500">
                        No review activity recorded yet.
                      </p>
                    ) : (
                      <ol className="relative space-y-4 border-l border-white/10 pl-5">
                        {history.map((entry) => (
                          <li key={entry.id} className="relative">
                            <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#080808] bg-[#3B82F6]" />
                            <p className="text-sm font-medium text-white">
                              {formatAction(entry.action)}
                            </p>
                            <p className="mt-0.5 text-xs text-zinc-500">
                              {entry.actorName
                                ? `${entry.actorName} · `
                                : ""}
                              {formatDate(entry.createdAt)}
                            </p>
                            {(entry.previousStatus ||
                              entry.newStatus) && (
                              <p className="mt-1 text-[11px] text-zinc-500">
                                {entry.previousStatus ?? "—"} →{" "}
                                {entry.newStatus ?? "—"}
                              </p>
                            )}
                            {entry.reason && (
                              <p className="mt-1 text-xs leading-5 text-zinc-400">
                                {entry.reason}
                              </p>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </Section>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Approve confirmation */}
      {approveConfirmOpen && application && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2 size={22} className="text-emerald-400" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-white">
              Approve application?
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-zinc-400">
              This will activate {application.fullName}&apos;s account with the{" "}
              {isLandlord ? "LANDLORD" : "AGENT"} role and grant dashboard
              access. The applicant will be notified.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setApproveConfirmOpen(false)}
                disabled={actionBusy !== null}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() =>
                  void runAction(
                    "approve",
                    () => approveApplication(applicationId as string),
                    "Application approved — account activated.",
                    () => setApproveConfirmOpen(false)
                  )
                }
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
              >
                {actionBusy === "approve" && (
                  <Loader2 size={15} className="animate-spin" />
                )}
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {rejectModalOpen && application && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
              <XCircle size={22} className="text-red-400" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-white">
              Reject application?
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-zinc-400">
              This will reject {application.fullName}&apos;s application and
              revoke their account sessions. A reason is required and will be
              recorded.
            </p>

            <div className="mt-4">
              <label
                htmlFor="rejectReason"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Rejection reason <span className="text-red-400">*</span>
              </label>
              <textarea
                id="rejectReason"
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                rows={3}
                minLength={5}
                maxLength={1000}
                placeholder="Explain why this application is being rejected..."
                className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-red-500/60 focus:ring-4 focus:ring-red-500/10"
              />
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setRejectModalOpen(false);
                  setRejectReason("");
                }}
                disabled={actionBusy !== null}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  actionBusy !== null || rejectReason.trim().length < 5
                }
                onClick={() =>
                  void runAction(
                    "reject",
                    () =>
                      rejectApplication(
                        applicationId as string,
                        rejectReason.trim()
                      ),
                    "Application rejected.",
                    () => {
                      setRejectModalOpen(false);
                      setRejectReason("");
                    }
                  )
                }
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {actionBusy === "reject" && (
                  <Loader2 size={15} className="animate-spin" />
                )}
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
