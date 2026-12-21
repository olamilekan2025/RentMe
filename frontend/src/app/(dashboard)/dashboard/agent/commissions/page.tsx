"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgePercent,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleSlash,
  Clock,
  Download,
  FileText,
  History,
  Landmark,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import {
  getMyCommission,
  listMyCommissions,
  COMMISSION_STATUSES,
  type Commission,
  type CommissionStatus,
} from "@/lib/commissions";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const selectClass = `${inputClass} appearance-none pr-8`;

const STATUS_META: Record<
  CommissionStatus,
  { label: string; chip: string; dot: string }
> = {
  PENDING: {
    label: "Pending",
    chip: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    dot: "bg-amber-400",
  },
  APPROVED: {
    label: "Approved",
    chip: "border-blue-500/30 bg-blue-500/10 text-blue-300",
    dot: "bg-blue-400",
  },
  PROCESSING: {
    label: "Processing",
    chip: "border-violet-500/30 bg-violet-500/10 text-violet-300",
    dot: "bg-violet-400",
  },
  PAID: {
    label: "Paid",
    chip: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    dot: "bg-emerald-400",
  },
  REJECTED: {
    label: "Rejected",
    chip: "border-red-500/30 bg-red-500/10 text-red-300",
    dot: "bg-red-400",
  },
  REVERSED: {
    label: "Reversed",
    chip: "border-orange-500/30 bg-orange-500/10 text-orange-300",
    dot: "bg-orange-400",
  },
};

const HISTORY_LABELS: Record<string, string> = {
  ASSIGNED: "Commission assigned",
  STATUS_CHANGED: "Status changed",
  PAYMENT_RECORDED: "Payment recorded",
  UPDATED: "Details updated",
};

const ARRANGEMENT_LABELS: Record<string, string> = {
  PERCENTAGE: "Percentage",
  FIXED: "Fixed amount",
  CUSTOM: "Custom arrangement",
};

function formatNaira(value?: number, currency = "NGN") {
  if (value === undefined || value === null) return "—";
  return `${currency === "NGN" ? "₦" : `${currency} `}${value.toLocaleString()}`;
}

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
  return `${formatDate(value)} · ${new Date(value).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

function monthKey(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: "short",
    year: "2-digit",
  });
}

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-xl bg-white/[0.04] ${className}`} />
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  accent: string;
}) {
  return (
    <div className={`${cardClass} p-4`}>
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}
      >
        <Icon size={17} />
      </div>
      <p className="mt-3 truncate text-xl font-bold text-white">{value}</p>
      <p className="mt-0.5 text-[11px] font-medium text-zinc-500">{label}</p>
    </div>
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-0.5 break-words text-sm text-zinc-200">{value}</p>
    </div>
  );
}

export default function AgentCommissionsPage() {
  const { user } = useAuth();
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [todayLabel, setTodayLabel] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CommissionStatus>(
    "ALL"
  );
  const [propertyFilter, setPropertyFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortMode, setSortMode] = useState<"newest" | "oldest" | "amount">(
    "newest"
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selected, setSelected] = useState<Commission | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [statementOpen, setStatementOpen] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setErrorMessage("");

    try {
      const list = await listMyCommissions();
      setCommissions(list);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load commissions."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  // Stats — all amounts from backend records only.
  const stats = useMemo(() => {
    const sum = (statuses: CommissionStatus[]) =>
      commissions
        .filter((c) => statuses.includes(c.status))
        .reduce((total, c) => total + c.amount, 0);

    return {
      total: commissions.reduce((total, c) => total + c.amount, 0),
      pending: sum(["PENDING"]),
      approved: sum(["APPROVED", "PROCESSING"]),
      paid: sum(["PAID"]),
      rejected: sum(["REJECTED", "REVERSED"]),
      count: commissions.length,
    };
  }, [commissions]);

  // Monthly earnings — amounts by assignment month, excluding rejected/reversed.
  const monthly = useMemo(() => {
    const map = new Map<string, number>();
    for (const commission of commissions) {
      if (["REJECTED", "REVERSED"].includes(commission.status)) continue;
      const key = monthKey(commission.createdAt);
      map.set(key, (map.get(key) ?? 0) + commission.amount);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, total]) => ({ key, label: monthLabel(key), total }));
  }, [commissions]);

  const maxMonthTotal = Math.max(1, ...monthly.map((m) => m.total));

  const statusBreakdown = useMemo(
    () =>
      COMMISSION_STATUSES.map((status) => ({
        status,
        count: commissions.filter((c) => c.status === status).length,
        total: commissions
          .filter((c) => c.status === status)
          .reduce((sum, c) => sum + c.amount, 0),
      })),
    [commissions]
  );

  // Property filter options — derive from commission records.
  const propertyOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const commission of commissions) {
      const id = commission.deal;
      const title = commission.propertyDetails?.title;
      if (title && !map.has(id)) map.set(id, title);
    }
    return [...map.entries()].map(([id, title]) => ({ id, title }));
  }, [commissions]);

  // Filters
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const from = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : undefined;
    const to = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : undefined;

    const result = commissions.filter((commission) => {
      if (statusFilter !== "ALL" && commission.status !== statusFilter)
        return false;
      if (propertyFilter !== "ALL" && commission.deal !== propertyFilter)
        return false;

      const created = new Date(commission.createdAt).getTime();
      if (from !== undefined && created < from) return false;
      if (to !== undefined && created > to) return false;

      if (query) {
        const haystack = [
          commission.reference,
          commission.dealReference ?? "",
          commission.clientName ?? "",
          commission.propertyDetails?.title ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortMode === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      if (sortMode === "amount") return b.amount - a.amount;
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });

    return result;
  }, [
    commissions,
    search,
    statusFilter,
    propertyFilter,
    dateFrom,
    dateTo,
    sortMode,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, propertyFilter, dateFrom, dateTo, sortMode, pageSize]);

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "ALL" ||
    propertyFilter !== "ALL" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    sortMode !== "newest";

  function resetFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setPropertyFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setSortMode("newest");
  }

  // Details
  function openDetails(commission: Commission) {
    setSelected(commission);
    setDetailError("");
  }

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const commission = await getMyCommission(id);
      setSelected(commission);
      setCommissions((current) =>
        current.map((item) => (item.id === id ? commission : item))
      );
    } catch (error) {
      setDetailError(
        error instanceof ApiError
          ? error.message
          : "Unable to load commission details."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selected) void loadDetail(selected.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  // CSV statement — generated client-side from verified backend records.
  function downloadStatement() {
    const rows = [
      ["Commission Reference", "Deal Reference", "Property", "Client", "Arrangement", "Basis (NGN)", "Amount (NGN)", "Status", "Assigned", "Paid At"],
      ...filtered.map((c) => [
        c.reference,
        c.dealReference ?? "",
        c.propertyDetails?.title ?? "",
        c.clientName ?? "",
        ARRANGEMENT_LABELS[c.arrangementType] ?? c.arrangementType,
        c.basisAmount?.toString() ?? "",
        c.amount.toString(),
        STATUS_META[c.status].label,
        formatDate(c.createdAt),
        c.payment?.paidAt ? formatDate(c.payment.paidAt) : "",
      ]),
    ];

    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rentme-osun-commissions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardShell
      title="My Commissions"
      description="Track your earnings, monitor commission approvals and view your payment history."
      role="AGENT"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-sm text-zinc-500">
            <CalendarDays size={15} className="text-zinc-600" />
            {todayLabel || " "}
          </p>
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={isLoading}
            className="flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-semibold text-zinc-300 transition hover:border-white/20 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {errorMessage && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => void load()}
              className="shrink-0 text-xs font-semibold text-red-200 underline underline-offset-2"
            >
              Retry
            </button>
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

        {/* Stats */}
        {isLoading ? (
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-[92px]" />
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label="Total Commission"
              value={formatNaira(stats.total)}
              icon={Wallet}
              accent="bg-blue-500/10 text-blue-400"
            />
            <StatCard
              label="Pending"
              value={formatNaira(stats.pending)}
              icon={Clock}
              accent="bg-amber-500/10 text-amber-400"
            />
            <StatCard
              label="Approved / Processing"
              value={formatNaira(stats.approved)}
              icon={ShieldCheck}
              accent="bg-violet-500/10 text-violet-400"
            />
            <StatCard
              label="Paid"
              value={formatNaira(stats.paid)}
              icon={CheckCircle2}
              accent="bg-emerald-500/10 text-emerald-400"
            />
            <StatCard
              label="Rejected / Reversed"
              value={formatNaira(stats.rejected)}
              icon={XCircle}
              accent="bg-red-500/10 text-red-400"
            />
            <StatCard
              label="Records"
              value={String(stats.count)}
              icon={FileText}
              accent="bg-sky-500/10 text-sky-400"
            />
          </section>
        )}

        {/* Analytics */}
        {!isLoading && commissions.length > 0 && (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className={`${cardClass} p-5`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <BarChart3 size={15} className="text-[#60A5FA]" />
                Monthly earnings
              </h3>
              {monthly.length === 0 ? (
                <p className="mt-4 text-xs text-zinc-600">
                  No payable commissions yet.
                </p>
              ) : (
                <div className="mt-4 flex h-36 items-end gap-2">
                  {monthly.map((month) => (
                    <div
                      key={month.key}
                      className="flex flex-1 flex-col items-center gap-1.5"
                      title={`${month.label}: ${formatNaira(month.total)}`}
                    >
                      <span className="max-w-[90px] truncate text-[10px] font-semibold text-zinc-400">
                        {formatNaira(month.total)}
                      </span>
                      <div
                        className="w-full rounded-t-md bg-[#2563EB]/80 transition hover:bg-[#2563EB]"
                        style={{
                          height: `${Math.max(8, (month.total / maxMonthTotal) * 100)}%`,
                        }}
                      />
                      <span className="text-[10px] text-zinc-600">
                        {month.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-3 text-[11px] text-zinc-600">
                Excludes rejected and reversed commissions.
              </p>
            </div>

            <div className={`${cardClass} p-5`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <BadgePercent size={15} className="text-[#60A5FA]" />
                Status breakdown
              </h3>
              <div className="mt-4 space-y-2.5">
                {statusBreakdown
                  .filter((item) => item.count > 0)
                  .map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between rounded-lg border border-white/5 bg-black/20 px-3 py-2"
                    >
                      <span className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                        <span
                          className={`h-2 w-2 rounded-full ${STATUS_META[item.status].dot}`}
                        />
                        {STATUS_META[item.status].label}
                      </span>
                      <span className="text-xs font-semibold text-white">
                        {formatNaira(item.total)}
                        <span className="ml-1.5 text-[10px] font-normal text-zinc-600">
                          ({item.count})
                        </span>
                      </span>
                    </div>
                  ))}
                {statusBreakdown.every((item) => item.count === 0) && (
                  <p className="text-xs text-zinc-600">No commissions yet.</p>
                )}
              </div>
            </div>

            <div className={`${cardClass} p-5`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Landmark size={15} className="text-[#60A5FA]" />
                Payout summary
              </h3>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Gross recorded</dt>
                  <dd className="font-semibold text-white">
                    {formatNaira(stats.total)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Approved, awaiting payout</dt>
                  <dd className="font-semibold text-white">
                    {formatNaira(stats.approved)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Successfully paid</dt>
                  <dd className="font-semibold text-emerald-400">
                    {formatNaira(stats.paid)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Pending approval</dt>
                  <dd className="font-semibold text-amber-400">
                    {formatNaira(stats.pending)}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 border-t border-white/5 pt-3 text-[11px] leading-5 text-zinc-500">
                Commissions are assigned, approved and paid exclusively by
                platform administrators. Payouts are processed through the
                platform's payment integration — agents cannot request or
                confirm payments.
              </p>
            </div>
          </section>
        )}

        {/* Commission table */}
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4 sm:px-6">
            <h2 className="text-base font-bold text-white">
              Commission History
            </h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
                {filtered.length}
              </span>
              <button
                type="button"
                onClick={() => setStatementOpen(true)}
                disabled={filtered.length === 0}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-semibold text-zinc-300 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FileText size={12} />
                Statement
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 border-b border-white/5 p-4 sm:grid-cols-2 lg:grid-cols-5 sm:px-6">
            <div className="relative sm:col-span-2 lg:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference, deal, property or client..."
                className={`${inputClass} pl-9`}
              />
            </div>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | CommissionStatus)
                }
                className={selectClass}
                aria-label="Filter by status"
              >
                <option value="ALL">All statuses</option>
                {COMMISSION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_META[status].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <select
                value={propertyFilter}
                onChange={(e) => setPropertyFilter(e.target.value)}
                className={selectClass}
                aria-label="Filter by property"
              >
                <option value="ALL">All properties</option>
                {propertyOptions.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <select
                value={sortMode}
                onChange={(e) =>
                  setSortMode(e.target.value as typeof sortMode)
                }
                className={selectClass}
                aria-label="Sort commissions"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="amount">Highest amount</option>
              </select>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-5">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className={`${inputClass} flex-1`}
                aria-label="Commissions from"
              />
              <span className="text-xs text-zinc-600">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className={`${inputClass} flex-1`}
                aria-label="Commissions until"
              />
              <div className="relative w-32">
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className={selectClass}
                  aria-label="Rows per page"
                >
                  {[10, 25, 50].map((size) => (
                    <option key={size} value={size}>
                      {size} / page
                    </option>
                  ))}
                </select>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex h-10 shrink-0 items-center rounded-xl border border-white/10 px-4 text-xs font-medium text-zinc-400 transition hover:border-white/20 hover:text-white"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-16" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
                <BadgePercent size={26} className="text-zinc-600" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                {commissions.length === 0
                  ? "No commissions yet"
                  : "No commissions match your filters"}
              </h3>
              <p className="mt-1 max-w-md text-xs leading-5 text-zinc-500">
                {commissions.length === 0
                  ? "Commissions appear here once a platform administrator assigns one to your eligible deals. You cannot create or modify commission arrangements yourself."
                  : "Try adjusting your search or filters."}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="px-5 py-3">Reference</th>
                      <th className="px-4 py-3">Deal</th>
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Rental Amount</th>
                      <th className="px-4 py-3">Arrangement</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Assigned</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginated.map((commission) => (
                      <tr
                        key={commission.id}
                        className="cursor-pointer transition hover:bg-white/[0.02]"
                        onClick={() => openDetails(commission)}
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-mono text-xs font-semibold text-white">
                            {commission.reference}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-mono text-xs text-zinc-400">
                            {commission.dealReference ?? "—"}
                          </p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-wide text-zinc-600">
                            {commission.dealStatus ?? ""}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="max-w-[180px] truncate text-xs font-medium text-zinc-200">
                            {commission.propertyDetails?.title ?? "—"}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-600">
                            <MapPin size={10} />
                            {commission.propertyDetails?.town ?? "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="max-w-[140px] truncate text-xs text-zinc-300">
                            {commission.clientName ?? "—"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-300">
                          {formatNaira(commission.agreedRent)}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-xs text-zinc-300">
                            {ARRANGEMENT_LABELS[commission.arrangementType] ??
                              commission.arrangementType}
                          </p>
                          <p className="mt-0.5 text-[10px] text-zinc-600">
                            {commission.arrangementType === "PERCENTAGE" &&
                              commission.percentage !== undefined &&
                              `${commission.percentage}%`}
                            {commission.arrangementType === "FIXED" &&
                              commission.fixedAmount !== undefined &&
                              formatNaira(commission.fixedAmount)}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-white">
                          {formatNaira(commission.amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-400">
                          {formatDate(commission.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_META[commission.status].chip}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${STATUS_META[commission.status].dot}`}
                            />
                            {STATUS_META[commission.status].label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetails(commission);
                            }}
                            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#3B82F6]/50 hover:text-white"
                          >
                            View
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
                  {filtered.length} commissions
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
                  <span className="px-2 text-xs text-zinc-400">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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

      {/* Commission detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close commission details"
            onClick={() => setSelected(null)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l border-white/10 bg-[#080808] shadow-2xl">
            {detailLoading && !selected.propertyDetails ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-blue-400">
                      {selected.reference}
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold text-white">
                      {formatNaira(selected.amount)}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {selected.propertyDetails?.title ?? "Property"} · Deal{" "}
                      {selected.dealReference ?? "—"}
                    </p>
                    <div className="mt-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_META[selected.status].chip}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${STATUS_META[selected.status].dot}`}
                        />
                        {STATUS_META[selected.status].label}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  {detailError && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                      {detailError}
                    </div>
                  )}

                  {/* Commission info */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <BadgePercent size={15} className="text-[#60A5FA]" />
                      Commission details
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                      <Field label="Reference" value={selected.reference} />
                      <Field
                        label="Amount"
                        value={formatNaira(selected.amount)}
                      />
                      <Field label="Currency" value={selected.currency} />
                      <Field
                        label="Arrangement"
                        value={
                          ARRANGEMENT_LABELS[selected.arrangementType] ??
                          selected.arrangementType
                        }
                      />
                      <Field
                        label="Assigned"
                        value={formatDateTime(selected.createdAt)}
                      />
                      <Field
                        label="Approved"
                        value={
                          selected.approvedAt
                            ? formatDateTime(selected.approvedAt)
                            : undefined
                        }
                      />
                    </div>
                  </section>

                  {/* Calculation */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <Wallet size={15} className="text-[#60A5FA]" />
                      Commission calculation
                    </h3>
                    {selected.arrangementType === "PERCENTAGE" ? (
                      <div className="space-y-2 rounded-xl border border-white/5 bg-black/20 p-4 text-sm">
                        <div className="flex justify-between">
                          <span className="text-zinc-500">
                            Eligible rental amount
                          </span>
                          <span className="font-medium text-white">
                            {formatNaira(selected.basisAmount)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">
                            Assigned rate
                          </span>
                          <span className="font-medium text-white">
                            {selected.percentage}%
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-white/10 pt-2">
                          <span className="font-semibold text-white">
                            Commission amount
                          </span>
                          <span className="font-bold text-emerald-400">
                            {formatNaira(selected.amount)}
                          </span>
                        </div>
                      </div>
                    ) : selected.arrangementType === "FIXED" ? (
                      <div className="space-y-2 rounded-xl border border-white/5 bg-black/20 p-4 text-sm">
                        <div className="flex justify-between">
                          <span className="text-zinc-500">
                            Fixed commission amount
                          </span>
                          <span className="font-bold text-emerald-400">
                            {formatNaira(selected.fixedAmount)}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-600">
                          Assigned as a fixed amount by the platform
                          administrator.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 rounded-xl border border-white/5 bg-black/20 p-4 text-sm">
                        {selected.arrangementDescription && (
                          <p className="text-xs leading-5 text-zinc-400">
                            {selected.arrangementDescription}
                          </p>
                        )}
                        <div className="flex justify-between border-t border-white/10 pt-2">
                          <span className="font-semibold text-white">
                            Commission amount
                          </span>
                          <span className="font-bold text-emerald-400">
                            {formatNaira(selected.amount)}
                          </span>
                        </div>
                      </div>
                    )}
                    <p className="mt-3 text-[11px] leading-5 text-zinc-500">
                      This amount was fixed at assignment and will not be
                      recalculated under any newer commission policy.
                    </p>
                  </section>

                  {/* Deal info */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <Building2 size={15} className="text-[#60A5FA]" />
                      Related deal
                    </h3>
                    <div className="flex items-start gap-4">
                      <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-[#0A0A0A]">
                        {selected.propertyDetails?.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={selected.propertyDetails.images[0]}
                            alt={selected.propertyDetails.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Building2 size={18} className="text-zinc-700" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white">
                          {selected.propertyDetails?.title ?? "Property"}
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
                          <Field
                            label="Deal"
                            value={selected.dealReference}
                          />
                          <Field
                            label="Client"
                            value={selected.clientName}
                          />
                          <Field
                            label="Agreed rent"
                            value={formatNaira(selected.agreedRent)}
                          />
                          <Field
                            label="Payment period"
                            value={selected.paymentPeriod}
                          />
                          <Field
                            label="Deal status"
                            value={selected.dealStatus}
                          />
                        </div>
                        {selected.propertyDetails?.slug && (
                          <Link
                            href={`/properties/${selected.propertyDetails.slug}`}
                            target="_blank"
                            className="mt-2 inline-block text-[11px] font-semibold text-blue-400 hover:text-blue-300"
                          >
                            View public listing
                          </Link>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Payment */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <Landmark size={15} className="text-[#60A5FA]" />
                      Payment information
                    </h3>
                    {selected.payment ? (
                      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                        <Field
                          label="Amount paid"
                          value={formatNaira(selected.amount)}
                        />
                        <Field
                          label="Method"
                          value={selected.payment.method}
                        />
                        <Field
                          label="Paid at"
                          value={formatDateTime(selected.payment.paidAt)}
                        />
                        <Field
                          label="Payment ref"
                          value={selected.payment.reference}
                        />
                        <Field
                          label="Transaction ref"
                          value={selected.payment.transactionReference}
                        />
                        {selected.payment.notes && (
                          <div className="col-span-2 sm:col-span-3">
                            <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                              Notes
                            </p>
                            <p className="mt-1 text-sm text-zinc-300">
                              {selected.payment.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs leading-5 text-zinc-600">
                        No payment has been recorded for this commission yet.
                        Payouts are processed by platform administrators through
                        the payment integration.
                      </p>
                    )}
                  </section>

                  {/* Review info */}
                  {(selected.rejectedReason || selected.reversedReason) && (
                    <section className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                        <CircleSlash size={15} className="text-red-400" />
                        Review outcome
                      </h3>
                      {selected.rejectedReason && (
                        <div className="mb-2">
                          <p className="text-[11px] font-medium uppercase tracking-wide text-red-300/70">
                            Rejection reason
                          </p>
                          <p className="mt-1 text-sm text-zinc-200">
                            {selected.rejectedReason}
                          </p>
                        </div>
                      )}
                      {selected.reversedReason && (
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wide text-orange-300/70">
                            Reversal reason
                          </p>
                          <p className="mt-1 text-sm text-zinc-200">
                            {selected.reversedReason}
                          </p>
                        </div>
                      )}
                    </section>
                  )}

                  {/* History */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <History size={15} className="text-[#60A5FA]" />
                      Audit history
                    </h3>
                    <ol className="relative space-y-4 border-l border-white/10 pl-5">
                      {[...selected.history].reverse().map((entry, index) => (
                        <li key={index} className="relative">
                          <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#080808] bg-[#3B82F6]" />
                          <p className="text-sm font-medium text-white">
                            {HISTORY_LABELS[entry.action] ?? entry.action}
                            {entry.previousStatus && entry.newStatus && (
                              <span className="ml-1.5 text-xs font-normal text-zinc-400">
                                {STATUS_META[
                                  entry.previousStatus as CommissionStatus
                                ]?.label ?? entry.previousStatus}{" "}
                                →{" "}
                                {STATUS_META[
                                  entry.newStatus as CommissionStatus
                                ]?.label ?? entry.newStatus}
                              </span>
                            )}
                            {entry.amount !== undefined && (
                              <span className="ml-1.5 text-xs font-normal text-zinc-400">
                                {formatNaira(entry.amount)}
                              </span>
                            )}
                          </p>
                          {entry.reason && (
                            <p className="mt-0.5 text-xs text-zinc-500">
                              {entry.reason}
                            </p>
                          )}
                          <p className="mt-0.5 text-[11px] text-zinc-600">
                            {formatDateTime(entry.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* Statement modal */}
      {statementOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">
              Commission statement
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              {user?.fullName ?? "Agent"} · Generated{" "}
              {formatDateTime(new Date().toISOString())}
            </p>
            <div className="mt-4 space-y-3 rounded-xl border border-white/5 bg-black/30 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">Gross commission</span>
                <span className="font-medium text-white">
                  {formatNaira(stats.total)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Approved (awaiting payout)</span>
                <span className="font-medium text-white">
                  {formatNaira(stats.approved)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Paid</span>
                <span className="font-medium text-emerald-400">
                  {formatNaira(stats.paid)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Pending approval</span>
                <span className="font-medium text-amber-400">
                  {formatNaira(stats.pending)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3">
                <span className="font-semibold text-white">
                  Rejected / reversed
                </span>
                <span className="font-semibold text-red-400">
                  {formatNaira(stats.rejected)}
                </span>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-5 text-zinc-500">
              Pending commissions are not payable income. Only PAID records
              represent disbursed funds. Download the CSV for the full record
              list.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setStatementOpen(false)}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadStatement();
                  setStatementOpen(false);
                }}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                <Download size={15} />
                Download CSV
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Statement trigger — floating in header area via analytics? Place a small button */}
    </DashboardShell>
  );
}
