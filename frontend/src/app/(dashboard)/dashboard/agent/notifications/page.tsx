"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  BellOff,
  Building2,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Eye,
  FileText,
  LifeBuoy,
  Loader2,
  Mail,
  MailOpen,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { ApiError } from "@/lib/api";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATION_TYPES,
  type AppNotification,
  type NotificationPagination,
  type NotificationType,
} from "@/lib/api/notifications";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type ReadFilter = "all" | "unread" | "read";

const TYPE_META: Record<
  NotificationType,
  { label: string; icon: typeof Bell }
> = {
  ACCOUNT: { label: "Account", icon: UserRound },
  VERIFICATION: { label: "Verification", icon: ShieldCheck },
  SECURITY: { label: "Security", icon: ShieldCheck },
  ENQUIRY: { label: "Enquiries", icon: Mail },
  LISTING: { label: "Listings", icon: Building2 },
  INSPECTION: { label: "Inspections", icon: CalendarDays },
  DEAL: { label: "Deals", icon: ClipboardList },
  COMMISSION: { label: "Commissions", icon: Wallet },
  REVIEW: { label: "Reviews", icon: Star },
  SUPPORT: { label: "Support", icon: LifeBuoy },
  APPLICATION: { label: "Applications", icon: ClipboardList },
  RENTAL: { label: "Rentals", icon: Building2 },
  PAYMENT: { label: "Payments", icon: Wallet },
};

const FILTER_OPTIONS: Array<{ value: NotificationType | ""; label: string }> = [
  { value: "", label: "All categories" },
  ...NOTIFICATION_TYPES.map((t) => ({
    value: t as NotificationType | "",
    label: TYPE_META[t].label,
  })),
];

function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isToday(value: string) {
  const d = new Date(value);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function isYesterday(value: string) {
  const d = new Date(value);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return (
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()
  );
}

function formatWhen(value: string) {
  if (isToday(value)) {
    return `Today, ${new Date(value).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    })}`;
  }
  if (isYesterday(value)) {
    return `Yesterday, ${new Date(value).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    })}`;
  }
  return formatDateTime(value);
}

export default function AgentNotificationsPage() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [stats, setStats] = useState({ total: 0, unread: 0, read: 0 });
  const [pagination, setPagination] = useState<NotificationPagination | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [typeFilter, setTypeFilter] = useState<NotificationType | "">("");
  const [readFilter, setReadFilter] = useState<ReadFilter>("all");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);

  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const result = await listNotifications({
        page,
        type: typeFilter || undefined,
        unread: readFilter === "unread" ? true : undefined,
        read: readFilter === "read" ? true : undefined,
        search: search || undefined,
      });
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setStats(result.stats);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load notifications. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, typeFilter, readFilter, search]);

  useEffect(() => {
    void load();
  }, [load]);

  function applyFilters() {
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setTypeFilter("");
    setReadFilter("all");
    setSearchInput("");
    setSearch("");
    setPage(1);
  }

  const hasActiveFilters =
    typeFilter !== "" || readFilter !== "all" || search !== "";

  async function handleMarkRead(notification: AppNotification) {
    if (notification.readAt || pendingIds.has(notification.id)) return;
    setPendingIds((prev) => new Set(prev).add(notification.id));
    setActionError("");
    try {
      const updated = await markNotificationRead(notification.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === updated.id ? updated : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setStats((prev) => ({
        ...prev,
        unread: Math.max(0, prev.unread - 1),
        read: prev.read + 1,
      }));
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Unable to mark this notification as read."
      );
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(notification.id);
        return next;
      });
    }
  }

  async function handleMarkAllRead() {
    if (isMarkingAll || unreadCount === 0) return;
    setIsMarkingAll(true);
    setActionError("");
    try {
      await markAllNotificationsRead();
      await load();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Unable to mark all notifications as read."
      );
    } finally {
      setIsMarkingAll(false);
    }
  }

  async function handleDelete(id: string) {
    setPendingIds((prev) => new Set(prev).add(id));
    setActionError("");
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setStats((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        read: notifications.find((n) => n.id === id)?.readAt
          ? Math.max(0, prev.read - 1)
          : prev.read,
        unread: notifications.find((n) => n.id === id)?.readAt
          ? prev.unread
          : Math.max(0, prev.unread - 1),
      }));
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Unable to delete this notification."
      );
      setConfirmDeleteId(null);
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  const summaryCards = [
    { label: "Total", value: stats.total, icon: Bell },
    { label: "Unread", value: stats.unread, icon: Mail },
    { label: "Read", value: stats.read, icon: MailOpen },
  ];

  return (
    <DashboardShell
      title="Notifications"
      description="Stay updated on your listings, enquiries, clients, deals and account activities."
      role="AGENT"
    >
      <div className="space-y-6">
        {/* Header actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                {unreadCount} unread
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={isMarkingAll || unreadCount === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isMarkingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              Mark all as read
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className={`${cardClass} p-5`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">{card.label}</p>
                  <Icon className="h-4 w-4 text-blue-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {card.value}
                </p>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className={`${cardClass} p-4`}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyFilters();
                }}
                placeholder="Search notifications..."
                aria-label="Search notifications"
                className={`${inputClass} pl-10`}
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as NotificationType | "");
                setPage(1);
              }}
              aria-label="Filter by category"
              className={`${inputClass} lg:w-48`}
            >
              {FILTER_OPTIONS.map((option) => (
                <option key={option.label} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={readFilter}
              onChange={(e) => {
                setReadFilter(e.target.value as ReadFilter);
                setPage(1);
              }}
              aria-label="Filter by read status"
              className={`${inputClass} lg:w-40`}
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={applyFilters}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Search
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                >
                  <X className="h-4 w-4" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {actionError && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {actionError}
          </p>
        )}

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-8 text-center">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 text-sm font-semibold text-red-200 underline"
            >
              Retry
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] px-5 py-16 text-center">
            <BellOff className="mx-auto h-10 w-10 text-zinc-600" />
            <h3 className="mt-4 text-lg font-bold text-white">
              {hasActiveFilters
                ? "No matching notifications"
                : "You're all caught up"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
              {hasActiveFilters
                ? "Try adjusting your filters or search terms."
                : "When there's activity on your listings, enquiries or account, it will appear here."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-sm font-semibold text-blue-400 hover:text-blue-300"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => {
              const meta = TYPE_META[notification.type] ?? TYPE_META.ACCOUNT;
              const Icon = meta.icon;
              const unread = !notification.readAt;
              const isPending = pendingIds.has(notification.id);

              return (
                <article
                  key={notification.id}
                  className={`${cardClass} flex flex-col gap-4 p-5 transition sm:flex-row sm:items-start ${
                    unread ? "border-blue-500/20" : ""
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                      unread
                        ? "border-blue-500/30 bg-blue-500/10"
                        : "border-zinc-800 bg-black/40"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${unread ? "text-blue-400" : "text-zinc-500"}`}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-bold ${
                          unread ? "text-white" : "text-zinc-300"
                        }`}
                      >
                        {notification.title}
                      </h3>
                      {unread && (
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm leading-6 text-zinc-400">
                      {notification.message}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                      <span>{meta.label}</span>
                      <span>{formatWhen(notification.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {notification.link && (
                      <Link
                        href={notification.link}
                        onClick={() => {
                          if (unread) void handleMarkRead(notification);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-blue-500/50 hover:text-white"
                      >
                        View
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    {unread && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(notification)}
                        disabled={isPending}
                        aria-label="Mark as read"
                        title="Mark as read"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-60"
                      >
                        {isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden sm:inline">Mark read</span>
                      </button>
                    )}
                    {confirmDeleteId === notification.id ? (
                      <span className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDelete(notification.id)}
                          disabled={isPending}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
                        >
                          {isPending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            "Delete"
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:text-white"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(notification.id)}
                        aria-label="Delete notification"
                        title="Delete notification"
                        className="rounded-lg border border-zinc-800 p-2 text-zinc-500 transition hover:border-red-500/50 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-zinc-500">
              Page {pagination.page} of {pagination.pages} · {pagination.total}{" "}
              matching
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((p) => Math.min(pagination.pages, p + 1))
                }
                disabled={page >= pagination.pages || isLoading}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Preferences link */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#0A0A0A] px-5 py-4">
          <p className="text-sm text-zinc-400">
            Control which email notifications you receive.
          </p>
          <Link
            href="/dashboard/agent/settings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 transition hover:text-blue-300"
          >
            Notification preferences
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
