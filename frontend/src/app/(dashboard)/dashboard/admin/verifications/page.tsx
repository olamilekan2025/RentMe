
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ExternalLink,
  FileWarning,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import {
  approveApplication,
  getApplicationDetail,
  getDocumentAccessUrl,
  getVerificationQueue,
  rejectApplication,
  requestApplicationInformation,
  suspendAccount,
  reactivateAccount,
  updateDocumentStatus,
  updateIdentityStatus,
  updatePropertyVerificationStatus,
  updateReportStatus,
  listAdminReports,
  type AdminReport,
  type ApplicationDetail,
  type VerificationQueue,
} from "@/lib/admin";
import { ApiError } from "@/lib/api";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const statusColors: Record<string, string> = {
  PENDING: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  UNDER_REVIEW: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  VERIFIED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  APPROVED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  ACTIVE: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  REJECTED: "text-red-300 border-red-500/30 bg-red-500/10",
  SUSPENDED: "text-red-300 border-red-500/30 bg-red-500/10",
  SUBMITTED: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  ACTION_REQUIRED: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  RESOLVED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  DISMISSED: "text-zinc-300 border-zinc-500/30 bg-zinc-500/10",
  UPLOADED: "text-zinc-300 border-zinc-500/30 bg-zinc-500/10",
  ACCEPTED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
};

function StatusBadge({ status }: { status: string }) {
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

function ActionButton({
  children,
  onClick,
  disabled,
  variant = "default",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: "default" | "success" | "danger" | "ghost";
}) {
  const variants = {
    default:
      "border-[#262626] text-zinc-300 hover:border-[#3B82F6]/50 hover:text-white",
    success:
      "border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10",
    danger: "border-red-500/30 text-red-300 hover:bg-red-500/10",
    ghost: "border-transparent text-zinc-400 hover:text-white",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]}`}
    >
      {children}
    </button>
  );
}

export default function AdminVerificationsPage() {
  const [queue, setQueue] = useState<VerificationQueue | null>(null);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const [queueData, reportData] = await Promise.all([
        getVerificationQueue(),
        listAdminReports(),
      ]);

      setQueue(queueData);
      setReports(reportData);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load the verification centre."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function runAction(
    key: string,
    action: () => Promise<unknown>,
    successMessage: string
  ) {
    setActionBusy(key);
    setErrorMessage("");
    setNotice("");

    try {
      await action();
      setNotice(successMessage);
      await load();
      if (expandedId) {
        const refreshed = await getApplicationDetail(expandedId);
        setDetail(refreshed);
      }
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

  async function toggleDetail(userId: string) {
    if (expandedId === userId) {
      setExpandedId(null);
      setDetail(null);
      return;
    }

    setExpandedId(userId);
    setDetailLoading(true);

    try {
      setDetail(await getApplicationDetail(userId));
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load application detail."
      );
    } finally {
      setDetailLoading(false);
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

  return (
    <DashboardShell
      title="Verification Centre"
      description="Review applications, identities, properties and reports."
      role="SUPER_ADMIN"
    >
      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
        </div>
      ) : (
        <div className="space-y-8">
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

          {/* Pending applications */}
          <section className="rounded-2xl border border-white/10 bg-[#0A0A0A]">
            <header className="flex items-center gap-3 border-b border-white/10 px-6 py-4">
              <ClipboardList size={18} className="text-[#60A5FA]" />
              <h2 className="font-semibold text-white">
                Pending applications
              </h2>
              <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
                {queue?.pendingApplications.length ?? 0}
              </span>
            </header>

            {queue?.pendingApplications.length === 0 && (
              <p className="px-6 py-8 text-sm text-zinc-500">
                No applications awaiting review.
              </p>
            )}

            <ul className="divide-y divide-white/5">
              {queue?.pendingApplications.map((application) => (
                <li key={application.id}>
                  <button
                    type="button"
                    onClick={() => toggleDetail(application.id)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left transition hover:bg-white/[0.02]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {application.fullName}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {application.email} · {application.role}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={application.status} />
                      {expandedId === application.id ? (
                        <ChevronUp size={16} className="text-zinc-500" />
                      ) : (
                        <ChevronDown size={16} className="text-zinc-500" />
                      )}
                    </div>
                  </button>

                  {expandedId === application.id && (
                    <div className="border-t border-white/5 bg-[#0F0F10] px-6 py-5">
                      {detailLoading || !detail ? (
                        <div className="flex justify-center py-6">
                          <Loader2 className="h-6 w-6 animate-spin text-[#3B82F6]" />
                        </div>
                      ) : (
                        <ApplicationReview
                          detail={detail}
                          busy={actionBusy}
                          onAction={(key, action, message) =>
                            runAction(key, action, message)
                          }
                          onOpenDocument={openDocument}
                        />
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* Identity verifications */}
          <section className="rounded-2xl border border-white/10 bg-[#0A0A0A]">
            <header className="flex items-center gap-3 border-b border-white/10 px-6 py-4">
              <ShieldCheck size={18} className="text-[#60A5FA]" />
              <h2 className="font-semibold text-white">
                Identity verifications
              </h2>
              <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
                {queue?.identityVerifications.length ?? 0}
              </span>
            </header>

            {queue?.identityVerifications.length === 0 ? (
              <p className="px-6 py-8 text-sm text-zinc-500">
                No identity verifications awaiting review.
              </p>
            ) : (
              <ul className="divide-y divide-white/5">
                {queue?.identityVerifications.map((iv) => (
                  <li
                    key={iv.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">
                        User {iv.user.slice(-6)}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {iv.provider} · {iv.idType ?? "ID"} ·{" "}
                        {new Date(iv.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={iv.status} />
                      <ActionButton
                        variant="success"
                        disabled={actionBusy === iv.id}
                        onClick={() =>
                          runAction(
                            iv.id,
                            () => updateIdentityStatus(iv.id, "VERIFIED"),
                            "Identity marked as verified."
                          )
                        }
                      >
                        Verify
                      </ActionButton>
                      <ActionButton
                        variant="danger"
                        disabled={actionBusy === iv.id}
                        onClick={() => {
                          const notes = window.prompt(
                            "Rejection reason (optional):"
                          );
                          if (notes === null) return;
                          void runAction(
                            iv.id,
                            () =>
                              updateIdentityStatus(
                                iv.id,
                                "REJECTED",
                                notes || undefined
                              ),
                            "Identity verification rejected."
                          );
                        }}
                      >
                        Reject
                      </ActionButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Property verifications */}
          <section className="rounded-2xl border border-white/10 bg-[#0A0A0A]">
            <header className="flex items-center gap-3 border-b border-white/10 px-6 py-4">
              <FileWarning size={18} className="text-[#60A5FA]" />
              <h2 className="font-semibold text-white">
                Property verifications
              </h2>
              <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
                {queue?.propertyVerifications.length ?? 0}
              </span>
            </header>

            {queue?.propertyVerifications.length === 0 ? (
              <p className="px-6 py-8 text-sm text-zinc-500">
                No property verifications awaiting review.
              </p>
            ) : (
              <ul className="divide-y divide-white/5">
                {queue?.propertyVerifications.map((pv) => (
                  <li
                    key={pv.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">
                        Property {pv.property.slice(-6)}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {pv.ownershipType.replace(/_/g, " ")} · applicant{" "}
                        {pv.applicant.slice(-6)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={pv.status} />
                      <ActionButton
                        variant="success"
                        disabled={actionBusy === pv.id}
                        onClick={() =>
                          runAction(
                            pv.id,
                            () =>
                              updatePropertyVerificationStatus(
                                pv.id,
                                "VERIFIED"
                              ),
                            "Property verification approved — badge is now live."
                          )
                        }
                      >
                        Verify
                      </ActionButton>
                      <ActionButton
                        variant="danger"
                        disabled={actionBusy === pv.id}
                        onClick={() => {
                          const notes = window.prompt(
                            "Rejection reason:"
                          );
                          if (notes === null) return;
                          void runAction(
                            pv.id,
                            () =>
                              updatePropertyVerificationStatus(
                                pv.id,
                                "REJECTED",
                                notes || undefined
                              ),
                            "Property verification rejected."
                          );
                        }}
                      >
                        Reject
                      </ActionButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Fraud reports */}
          <section className="rounded-2xl border border-white/10 bg-[#0A0A0A]">
            <header className="flex items-center gap-3 border-b border-white/10 px-6 py-4">
              <XCircle size={18} className="text-[#60A5FA]" />
              <h2 className="font-semibold text-white">Fraud reports</h2>
              <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
                {reports.filter((r) =>
                  ["SUBMITTED", "UNDER_INVESTIGATION", "ACTION_REQUIRED"].includes(r.status)
                ).length}
              </span>
            </header>

            {reports.length === 0 ? (
              <p className="px-6 py-8 text-sm text-zinc-500">
                No reports submitted.
              </p>
            ) : (
              <ul className="divide-y divide-white/5">
                {reports.map((report) => (
                  <li
                    key={report.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white">
                        {report.category.replace(/_/g, " ")}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        {report.description}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-600">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={report.status} />
                      {["SUBMITTED", "UNDER_INVESTIGATION"].includes(
                        report.status
                      ) && (
                        <>
                          <ActionButton
                            variant="default"
                            disabled={actionBusy === report.id}
                            onClick={() =>
                              runAction(
                                report.id,
                                () =>
                                  updateReportStatus(
                                    report.id,
                                    "UNDER_INVESTIGATION"
                                  ),
                                "Report moved to investigation."
                              )
                            }
                          >
                            Investigate
                          </ActionButton>
                          <ActionButton
                            variant="success"
                            disabled={actionBusy === report.id}
                            onClick={() => {
                              const notes = window.prompt(
                                "Resolution notes:"
                              );
                              if (notes === null) return;
                              void runAction(
                                report.id,
                                () =>
                                  updateReportStatus(
                                    report.id,
                                    "RESOLVED",
                                    notes || undefined
                                  ),
                                "Report resolved."
                              );
                            }}
                          >
                            Resolve
                          </ActionButton>
                          <ActionButton
                            variant="ghost"
                            disabled={actionBusy === report.id}
                            onClick={() =>
                              runAction(
                                report.id,
                                () =>
                                  updateReportStatus(
                                    report.id,
                                    "DISMISSED"
                                  ),
                                "Report dismissed."
                              )
                            }
                          >
                            Dismiss
                          </ActionButton>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}

function ApplicationReview({
  detail,
  busy,
  onAction,
  onOpenDocument,
}: {
  detail: ApplicationDetail;
  busy: string | null;
  onAction: (
    key: string,
    action: () => Promise<unknown>,
    message: string
  ) => void;
  onOpenDocument: (documentId: string) => void;
}) {
  const app = (detail.user.application ?? {}) as Record<string, unknown>;
  const declarations = app.declarations as
    | { items?: string[]; policyVersion?: string; acceptedAt?: string }
    | undefined;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Applicant
          </p>
          <p className="mt-2 text-sm font-semibold text-white">
            {detail.user.fullName}
          </p>
          <p className="mt-1 text-xs text-zinc-400">{detail.user.email}</p>
          <p className="mt-1 text-xs text-zinc-500">
            {detail.user.phone ?? "No phone"}
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            ID type: {String(app.idType ?? "—")}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Application data
          </p>
          <dl className="mt-2 space-y-1 text-xs text-zinc-400">
            <div className="flex justify-between">
              <dt>Ownership</dt>
              <dd className="text-zinc-200">
                {String(app.ownershipType ?? app.propertyOwnership ?? "—")}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Location</dt>
              <dd className="text-zinc-200">
                {[app.town, app.lga, app.state]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </dd>
            </div>
            {app.ownerFullName ? (
              <div className="flex justify-between">
                <dt>Owner</dt>
                <dd className="text-zinc-200">
                  {String(app.ownerFullName)}
                </dd>
              </div>
            ) : null}
            {app.companyName ? (
              <div className="flex justify-between">
                <dt>Company</dt>
                <dd className="text-zinc-200">
                  {String(app.companyName)}
                </dd>
              </div>
            ) : null}
            {app.agencyName ? (
              <div className="flex justify-between">
                <dt>Agency</dt>
                <dd className="text-zinc-200">
                  {String(app.agencyName)}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>

      {detail.identityVerification && (
        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Identity verification
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
            <StatusBadge status={detail.identityVerification.status} />
            <span>{detail.identityVerification.provider}</span>
            {detail.identityVerification.idType && (
              <span>{detail.identityVerification.idType}</span>
            )}
          </div>
          {detail.identityVerification.reviewNotes && (
            <p className="mt-2 text-xs text-zinc-500">
              Notes: {detail.identityVerification.reviewNotes}
            </p>
          )}
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-black/40 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Documents ({detail.documents.length})
        </p>
        {detail.documents.length === 0 ? (
          <p className="mt-2 text-xs text-zinc-500">
            No documents uploaded yet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {detail.documents.map((doc) => (
              <li
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/40 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-white">
                    {doc.originalFilename}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {doc.category.replace(/_/g, " ")} ·{" "}
                    {Math.round(doc.fileSize / 1024)} KB
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={doc.status} />
                  <ActionButton
                    variant="ghost"
                    onClick={() => onOpenDocument(doc.id)}
                  >
                    <span className="inline-flex items-center gap-1">
                      <ExternalLink size={12} /> Open
                    </span>
                  </ActionButton>
                  {doc.status !== "ACCEPTED" && (
                    <ActionButton
                      variant="success"
                      disabled={busy === doc.id}
                      onClick={() =>
                        onAction(
                          doc.id,
                          () => updateDocumentStatus(doc.id, "ACCEPTED"),
                          "Document accepted."
                        )
                      }
                    >
                      Accept
                    </ActionButton>
                  )}
                  {doc.status !== "REJECTED" && (
                    <ActionButton
                      variant="danger"
                      disabled={busy === doc.id}
                      onClick={() => {
                        const reason = window.prompt(
                          "Reason for rejecting this document:"
                        );
                        if (reason === null) return;
                        onAction(
                          doc.id,
                          () =>
                            updateDocumentStatus(
                              doc.id,
                              "REJECTED",
                              reason || undefined
                            ),
                          "Document rejected."
                        );
                      }}
                    >
                      Reject
                    </ActionButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {declarations?.items && declarations.items.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Declarations accepted (v{declarations.policyVersion ?? "?"})
          </p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-zinc-400">
            {declarations.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
        <ActionButton
          variant="success"
          disabled={busy === detail.user.id}
          onClick={() =>
            onAction(
              detail.user.id,
              () => approveApplication(detail.user.id),
              "Application approved — account is now active."
            )
          }
        >
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 size={13} /> Approve application
          </span>
        </ActionButton>
        <ActionButton
          variant="danger"
          disabled={busy === detail.user.id}
          onClick={() => {
            const reason = window.prompt("Rejection reason:");
            if (reason === null) return;
            onAction(
              detail.user.id,
              () => rejectApplication(detail.user.id, reason),
              "Application rejected."
            );
          }}
        >
          Reject application
        </ActionButton>
        <ActionButton
          variant="default"
          disabled={busy === detail.user.id}
          onClick={() => {
            const message = window.prompt(
              "What information is needed from the applicant?"
            );
            if (message === null) return;
            onAction(
              detail.user.id,
              () =>
                requestApplicationInformation(detail.user.id, message),
              "Information request sent to the applicant."
            );
          }}
        >
          Request information
        </ActionButton>
        <ActionButton
          variant="danger"
          disabled={busy === detail.user.id}
          onClick={() => {
            const reason = window.prompt("Suspension reason:");
            if (reason === null) return;
            onAction(
              detail.user.id,
              () => suspendAccount(detail.user.id, reason),
              "Account suspended and sessions revoked."
            );
          }}
        >
          Suspend account
        </ActionButton>
        {detail.user.status === "SUSPENDED" && (
          <ActionButton
            variant="default"
            disabled={busy === detail.user.id}
            onClick={() =>
              onAction(
                detail.user.id,
                () => reactivateAccount(detail.user.id),
                "Account reactivated."
              )
            }
          >
            Reactivate account
          </ActionButton>
        )}
      </div>
    </div>
  );
}
