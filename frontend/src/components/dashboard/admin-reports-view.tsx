"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  RefreshCw,
  Search,
  ShieldAlert,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import {
  listAdminReports,
  updateReportStatus,
  type AdminReport,
} from "@/lib/admin";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | string;

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All reports" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_INVESTIGATION", label: "Under investigation" },
  { value: "ACTION_REQUIRED", label: "Action required" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "DISMISSED", label: "Dismissed" },
];

const NEXT_STATUSES: Record<string, string[]> = {
  SUBMITTED: ["UNDER_INVESTIGATION", "ACTION_REQUIRED", "RESOLVED", "DISMISSED"],
  UNDER_INVESTIGATION: ["ACTION_REQUIRED", "RESOLVED", "DISMISSED"],
  ACTION_REQUIRED: ["UNDER_INVESTIGATION", "RESOLVED", "DISMISSED"],
  RESOLVED: [],
  DISMISSED: ["UNDER_INVESTIGATION"],
};

const STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "Submitted",
  UNDER_INVESTIGATION: "Under investigation",
  ACTION_REQUIRED: "Action required",
  RESOLVED: "Resolved",
  DISMISSED: "Dismissed",
};

const CATEGORY_LABELS: Record<string, string> = {
  FAKE_PROPERTY: "Fake property",
  PROPERTY_IMPERSONATION: "Property impersonation",
  UNAUTHORIZED_AGENT: "Unauthorized agent",
  UNAUTHORIZED_LANDLORD: "Unauthorized landlord",
  SUSPICIOUS_PAYMENT: "Suspicious payment",
  MISLEADING_PRICE: "Misleading price",
  FAKE_PHOTOS: "Fake photos",
  HARASSMENT: "Harassment",
  OTHER: "Other",
};

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface AdminReportsViewProps {
  title: string;
  description: string;
  propertyScoped?: boolean;
}

export default function AdminReportsView({
  title,
  description,
  propertyScoped = false,
}: AdminReportsViewProps) {
  const [allReports, setAllReports] = useState<AdminReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<AdminReport | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAdminReports(
        statusFilter === "ALL" ? undefined : statusFilter
      );
      setAllReports(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load reports."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const reports = useMemo(
    () =>
      propertyScoped ? allReports.filter((report) => report.property) : allReports,
    [allReports, propertyScoped]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return reports;
    return reports.filter((report) =>
      [
        report.description,
        report.category,
        CATEGORY_LABELS[report.category] ?? "",
        report.reporterName ?? "",
        report.reportedUserName ?? "",
        report.propertyTitle ?? "",
        report.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [reports, search]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: reports.length };
    for (const report of reports) {
      map[report.status] = (map[report.status] ?? 0) + 1;
    }
    return map;
  }, [reports]);

  function openUpdate(report: AdminReport) {
    setSelected(report);
    setNewStatus("");
    setResolutionNotes(report.resolutionNotes ?? "");
    setNotice(null);
  }

  async function submitUpdate() {
    if (!selected || !newStatus || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      await updateReportStatus(
        selected.id,
        newStatus,
        resolutionNotes.trim() || undefined
      );
      setAllReports((prev) =>
        prev.map((report) =>
          report.id === selected.id
            ? {
                ...report,
                status: newStatus,
                resolutionNotes: resolutionNotes.trim() || report.resolutionNotes,
                reviewedAt: new Date().toISOString(),
              }
            : report
        )
      );
      setNotice(`Report marked as ${STATUS_LABELS[newStatus] ?? newStatus}.`);
      setSelected(null);
    } catch (err) {
      setNotice(
        err instanceof ApiError ? err.message : "Failed to update report."
      );
    } finally {
      setSaving(false);
    }
  }

  const nextStatuses = selected ? NEXT_STATUSES[selected.status] ?? [] : [];

  return (
    <DashboardShell title={title} description={description} role="SUPER_ADMIN">
      <div className="space-y-6">
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <CheckCircle2 size={16} />
            {notice}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => setStatusFilter(option.value)}
              className={`rounded-xl border px-4 py-3 text-left transition ${
                statusFilter === option.value
                  ? "border-blue-500/60 bg-blue-500/10"
                  : "border-white/10 bg-[#0A0A0A] hover:border-white/20"
              }`}
            >
              <p className="text-xs text-zinc-500">{option.label}</p>
              <p className="mt-1 text-xl font-semibold text-white">
                {counts[option.value] ?? 0}
              </p>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reports, categories, users or properties…"
              className={`${inputClass} pl-9`}
            />
          </div>
          <button
            onClick={() => void load()}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-sm text-zinc-300 transition hover:border-white/20 hover:text-white"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className={`${cardClass} h-28 animate-pulse`}
              />
            ))}
          </div>
        ) : error ? (
          <div className={`${cardClass} flex flex-col items-center gap-3 p-10 text-center`}>
            <AlertTriangle className="text-red-400" size={28} />
            <p className="text-sm text-zinc-400">{error}</p>
            <button
              onClick={() => void load()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className={`${cardClass} flex flex-col items-center gap-3 p-12 text-center`}>
            <Flag className="text-zinc-600" size={32} />
            <p className="text-sm text-zinc-400">
              {reports.length === 0
                ? "No reports have been submitted yet."
                : "No reports match your filters."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((report) => (
              <article key={report.id} className={`${cardClass} p-5`}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={report.status} />
                      <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-xs text-zinc-400">
                        {CATEGORY_LABELS[report.category] ?? report.category}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {formatDateTime(report.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-zinc-300">
                      {report.description}
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRound size={13} />
                        Reported by {report.reporterName ?? "Unknown user"}
                      </span>
                      {report.reportedUserName && (
                        <span>Subject: {report.reportedUserName}</span>
                      )}
                      {report.propertyTitle && (
                        <span>Property: {report.propertyTitle}</span>
                      )}
                    </div>
                    {report.resolutionNotes && (
                      <p className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-400">
                        Resolution notes: {report.resolutionNotes}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      onClick={() => openUpdate(report)}
                      disabled={(NEXT_STATUSES[report.status] ?? []).length === 0}
                      className="inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ShieldAlert size={15} />
                      Update status
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Update report status"
            className={`${cardClass} w-full max-w-lg overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <Flag size={18} className="text-blue-400" />
                  Update report status
                </h2>
                <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">
                  {selected.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  New status
                </label>
                <select
                  value={newStatus}
                  onChange={(event) => setNewStatus(event.target.value)}
                  className={inputClass}
                >
                  <option value="" disabled>
                    Select a status…
                  </option>
                  {nextStatuses.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status] ?? status}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Resolution notes (optional)
                </label>
                <textarea
                  value={resolutionNotes}
                  onChange={(event) => setResolutionNotes(event.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="Internal notes about the outcome of this report…"
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => void submitUpdate()}
                disabled={!newStatus || saving}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save status"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
