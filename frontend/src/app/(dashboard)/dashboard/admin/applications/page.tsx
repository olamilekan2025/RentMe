"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  FileSearch,
  Search,
  UserRound,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import ApplicationDetailDrawer, {
  StatusBadge,
} from "@/components/dashboard/application-detail-drawer";
import {
  listAdminApplications,
  type AdminApplication,
} from "@/lib/admin";
import { ApiError } from "@/lib/api";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const selectClass = `${inputClass} appearance-none pr-8`;

type TypeFilter = "ALL" | "LANDLORD" | "AGENT";
type StatusFilter =
  | "ALL"
  | "PENDING"
  | "UNDER_REVIEW"
  | "ACTIVE"
  | "REJECTED"
  | "SUSPENDED";
type VerificationFilter =
  | "ALL"
  | "NONE"
  | "PENDING"
  | "UNDER_REVIEW"
  | "VERIFIED"
  | "REJECTED";
type DateFilter = "ALL" | "7" | "30" | "90";
type SortMode = "newest" | "oldest" | "name";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "ACTIVE", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "SUSPENDED", label: "Suspended" },
];

const VERIFICATION_FILTER_OPTIONS: {
  value: VerificationFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All verification" },
  { value: "NONE", label: "Not submitted" },
  { value: "PENDING", label: "Verification pending" },
  { value: "UNDER_REVIEW", label: "Verification under review" },
  { value: "VERIFIED", label: "Identity verified" },
  { value: "REJECTED", label: "Verification rejected" },
];

const DATE_FILTER_OPTIONS: { value: DateFilter; label: string }[] = [
  { value: "ALL", label: "Any date" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

function submittedAt(application: AdminApplication): number {
  const raw = application.application?.submittedAt ?? application.createdAt;
  return new Date(raw).getTime();
}

function displayStatus(status: string): string {
  return status === "ACTIVE" ? "APPROVED" : status;
}

function initialsOf(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "A"
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-5">
      <div className="flex items-center justify-between">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}
        >
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold text-white">{value}</p>
      <p className="mt-1 text-xs font-medium text-zinc-500">{label}</p>
    </div>
  );
}

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState<AdminApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [verificationFilter, setVerificationFilter] =
    useState<VerificationFilter>("ALL");
  const [dateFilter, setDateFilter] = useState<DateFilter>("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("newest");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selected, setSelected] = useState<AdminApplication | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      setApplications(await listAdminApplications());
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load applications."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    const count = (predicate: (app: AdminApplication) => boolean) =>
      applications.filter(predicate).length;

    return {
      total: applications.length,
      pending: count((app) => app.status === "PENDING"),
      underReview: count((app) => app.status === "UNDER_REVIEW"),
      approved: count((app) => app.status === "ACTIVE"),
      rejected: count((app) => app.status === "REJECTED"),
    };
  }, [applications]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const dateCutoff =
      dateFilter === "ALL"
        ? null
        : Date.now() - Number(dateFilter) * 24 * 60 * 60 * 1000;

    const result = applications.filter((app) => {
      if (typeFilter !== "ALL" && app.role !== typeFilter) return false;
      if (statusFilter !== "ALL" && app.status !== statusFilter) return false;

      if (verificationFilter !== "ALL") {
        const verification = app.identityVerificationStatus;
        if (verificationFilter === "NONE") {
          if (verification) return false;
        } else if (verification !== verificationFilter) {
          return false;
        }
      }

      if (dateCutoff !== null && submittedAt(app) < dateCutoff) return false;

      if (query) {
        const haystack = [
          app.fullName,
          app.email,
          app.phone ?? "",
          app.id,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortMode === "name") {
        return a.fullName.localeCompare(b.fullName);
      }
      const diff = submittedAt(a) - submittedAt(b);
      return sortMode === "oldest" ? diff : -diff;
    });

    return result;
  }, [
    applications,
    search,
    typeFilter,
    statusFilter,
    verificationFilter,
    dateFilter,
    sortMode,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [
    search,
    typeFilter,
    statusFilter,
    verificationFilter,
    dateFilter,
    sortMode,
    pageSize,
  ]);

  const hasActiveFilters =
    search.trim() !== "" ||
    typeFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    verificationFilter !== "ALL" ||
    dateFilter !== "ALL" ||
    sortMode !== "newest";

  function resetFilters() {
    setSearch("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
    setVerificationFilter("ALL");
    setDateFilter("ALL");
    setSortMode("newest");
  }

  function pageNumbers(): (number | "ellipsis")[] {
    const pages: (number | "ellipsis")[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    pages.push(1);
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);

    if (start > 2) pages.push("ellipsis");
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push("ellipsis");
    pages.push(totalPages);

    return pages;
  }

  return (
    <DashboardShell
      title="Applications Management"
      description="Review, verify and manage landlord and agent applications submitted to RentMe Osun."
      role="SUPER_ADMIN"
    >
      <div className="space-y-6">
        {errorMessage && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {errorMessage}
          </div>
        )}
        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="text-emerald-300/70 transition hover:text-emerald-200"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary cards */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          <SummaryCard
            label="Total Applications"
            value={summary.total}
            icon={ClipboardList}
            accent="bg-blue-500/10 text-blue-400"
          />
          <SummaryCard
            label="Pending Applications"
            value={summary.pending}
            icon={FileSearch}
            accent="bg-amber-500/10 text-amber-400"
          />
          <SummaryCard
            label="Under Review"
            value={summary.underReview}
            icon={Eye}
            accent="bg-sky-500/10 text-sky-400"
          />
          <SummaryCard
            label="Approved Applications"
            value={summary.approved}
            icon={CheckCircle2}
            accent="bg-emerald-500/10 text-emerald-400"
          />
          <SummaryCard
            label="Rejected Applications"
            value={summary.rejected}
            icon={XCircle}
            accent="bg-red-500/10 text-red-400"
          />
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="relative sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email or ID..."
                className={`${inputClass} pl-9`}
              />
            </div>

            <div className="relative">
              <select
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value as TypeFilter)
                }
                className={selectClass}
                aria-label="Filter by application type"
              >
                <option value="ALL">All types</option>
                <option value="LANDLORD">Landlord</option>
                <option value="AGENT">Agent</option>
              </select>
              <ChevronRight
                size={14}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rotate-90 text-zinc-500"
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                className={selectClass}
                aria-label="Filter by application status"
              >
                {STATUS_FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronRight
                size={14}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rotate-90 text-zinc-500"
              />
            </div>

            <div className="relative">
              <select
                value={verificationFilter}
                onChange={(event) =>
                  setVerificationFilter(
                    event.target.value as VerificationFilter
                  )
                }
                className={selectClass}
                aria-label="Filter by verification status"
              >
                {VERIFICATION_FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronRight
                size={14}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rotate-90 text-zinc-500"
              />
            </div>

            <div className="relative">
              <select
                value={dateFilter}
                onChange={(event) =>
                  setDateFilter(event.target.value as DateFilter)
                }
                className={selectClass}
                aria-label="Filter by submission date"
              >
                {DATE_FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronRight
                size={14}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rotate-90 text-zinc-500"
              />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <select
                  value={sortMode}
                  onChange={(event) =>
                    setSortMode(event.target.value as SortMode)
                  }
                  className={selectClass}
                  aria-label="Sort applications"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="name">Applicant name</option>
                </select>
                <ChevronRight
                  size={14}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rotate-90 text-zinc-500"
                />
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-10 shrink-0 rounded-xl border border-white/10 px-3 text-xs font-medium text-zinc-400 transition hover:border-white/20 hover:text-white"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Table */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0A]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-2">
              <ClipboardList size={17} className="text-[#60A5FA]" />
              <h2 className="text-sm font-semibold text-white">
                Applications
              </h2>
              <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
                {filtered.length}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <span>Rows per page</span>
              <select
                value={pageSize}
                onChange={(event) => setPageSize(Number(event.target.value))}
                className="h-8 rounded-lg border border-[#262626] bg-[#0F0F10] px-2 text-xs text-white outline-none focus:border-[#3B82F6]"
                aria-label="Rows per page"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-xl bg-white/[0.04]"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
                <FileSearch size={26} className="text-zinc-600" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                {applications.length === 0
                  ? "No applications yet"
                  : "No applications match your filters"}
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
                {applications.length === 0
                  ? "Landlord and agent applications will appear here once submitted."
                  : "Try adjusting your search or filters to find what you're looking for."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 h-10 rounded-xl bg-[#2563EB] px-5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="px-5 py-3">Applicant</th>
                      <th className="px-4 py-3">Application ID</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Submitted</th>
                      <th className="px-4 py-3">Verification</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginated.map((app) => (
                      <tr
                        key={app.id}
                        className="transition hover:bg-white/[0.02]"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-xs font-bold text-blue-400">
                              {initialsOf(app.fullName)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-white">
                                {app.fullName}
                              </p>
                              <p className="text-[11px] text-zinc-500">
                                {app.role === "LANDLORD"
                                  ? "Landlord"
                                  : "Agent"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-mono text-xs text-zinc-400">
                            {app.id.slice(-8).toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                              app.role === "LANDLORD"
                                ? "border-blue-500/30 bg-blue-500/10 text-blue-300"
                                : "border-violet-500/30 bg-violet-500/10 text-violet-300"
                            }`}
                          >
                            {app.role === "LANDLORD" ? (
                              <Building2 size={11} />
                            ) : (
                              <UserRound size={11} />
                            )}
                            {app.role === "LANDLORD" ? "Landlord" : "Agent"}
                          </span>
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-3.5 text-zinc-300">
                          {app.email}
                        </td>
                        <td className="px-4 py-3.5 text-zinc-400">
                          {app.phone || "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-zinc-400">
                          {new Date(submittedAt(app)).toLocaleDateString(
                            undefined,
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge
                            status={app.identityVerificationStatus ?? "NOT_SUBMITTED"}
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={displayStatus(app.status)} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelected(app)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#3B82F6]/50 hover:text-white"
                          >
                            <Eye size={13} />
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 px-5 py-4">
                <p className="text-xs text-zinc-500">
                  Showing {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filtered.length)} of{" "}
                  {filtered.length} applications
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={15} />
                  </button>

                  {pageNumbers().map((item, index) =>
                    item === "ellipsis" ? (
                      <span
                        key={`ellipsis-${index}`}
                        className="px-1 text-xs text-zinc-600"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setPage(item)}
                        className={`h-8 w-8 rounded-lg text-xs font-semibold transition ${
                          item === safePage
                            ? "bg-[#2563EB] text-white"
                            : "border border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      <ApplicationDetailDrawer
        application={selected}
        onClose={() => setSelected(null)}
        onChanged={() => {
          void load();
        }}
      />
    </DashboardShell>
  );
}
