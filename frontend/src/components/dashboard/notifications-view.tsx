"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  Home,
  LifeBuoy,
  Loader2,
  Mail,
  MailOpen,
  MessageSquare,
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
import { useAuth } from "@/context/auth-context";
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

const READ_FILTERS: Array<{ value: ReadFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

const TYPE_META: Record<
  NotificationType,
  { label: string; icon: typeof Bell; fallbackLink?: string }
> = {
  ACCOUNT: { label: "Account", icon: UserRound },
  VERIFICATION: { label: "Verification", icon: ShieldCheck },
  SECURITY: { label: "Security", icon: ShieldCheck },
  ENQUIRY: {
    label: "Enquiries",
    icon: MessageSquare,
    fallbackLink: "/dashboard/user/enquiries",
  },
  LISTING: { label: "Listings", icon: Building2 },
  INSPECTION: {
    label: "Inspections",
    icon: CalendarDays,
    fallbackLink: "/dashboard/user/inspections",
  },
  DEAL: { label: "Deals", icon: FileText },
  COMMISSION: { label: "Commissions", icon: Wallet },
  REVIEW: {
    label: "Reviews",
    icon: Star,
    fallbackLink: "/dashboard/user/reviews",
  },
  SUPPORT: { label: "Support", icon: LifeBuoy },
  APPLICATION: {
    label: "Applications",
    icon: ClipboardList,
    fallbackLink: "/dashboard/user/applications",
  },
  RENTAL: {
    label: "Rentals",
    icon: Home,
    fallbackLink: "/dashboard/user/rentals",
  },
  PAYMENT: {
    label: "Payments",
    icon: CreditCard,
    fallbackLink: "/dashboard/user/payments",
  },
};

// Role-specific overrides — only routes that actually exist may appear here.
const ROLE_FALLBACK_LINKS: Record<string, Partial<Record<NotificationType, string>>> = {
  USER: {},
  AGENT: {},
  LANDLORD: {
    LISTING: "/dashboard/landlord/properties",
  },
  SUPER_ADMIN: {
    VERIFICATION: "/dashboard/admin/verifications",
    APPLICATION: "/dashboard/admin/applications",
    REVIEW: "/dashboard/admin/reviews",
  },
};

function resolveLink(
  link: string | undefined,
  type: NotificationType,
  role: string
): string | null {
  if (link && link.startsWith("/") && !link.startsWith("//")) return link;
  const override = ROLE_FALLBACK_LINKS[role]?.[type];
  if (override) return override;
  // USER-scoped fallbacks only apply to USER notifications.
  if (role === "USER") return TYPE_META[type].fallbackLink ?? null;
  return null;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface NotificationsViewProps {
  role: "USER" | "LANDLORD" | "SUPER_ADMIN";
  title?: string;
  description?: string;
  accountRequiredLabel?: string;
}

export default function NotificationsView({
  role,
  title = "Notifications",
  description = "Stay updated on your activity across RentMe Osun.",
  accountRequiredLabel = "The correct account type is required to view these notifications.",
}: NotificationsViewProps) {
  const { user, isLoading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pagination, setPagination] = useState<NotificationPagination>({
    page: 1,
    pageSize: 20,
    total: 0,
    pages: 0,
  });
  const [stats, setStats] = useState({ total: 0, unread: 0, read: 0 });
  const [readFilter, setReadFilter] = useState<ReadFilter>("all");
  const [typeFilter, setTypeFilter] = useState<NotificationType | "ALL">("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listNotifications({
        page,
        unread: readFilter === "unread" || undefined,
        read: readFilter === "read" || undefined,
        type: typeFilter === "ALL" ? undefined : typeFilter,
        search: search || undefined,
      });
      setNotifications(data.notifications);
      setPagination(data.pagination);
      setStats(data.stats);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [page, readFilter, typeFilter, search]);

  const roleMatches = user?.role === role;

  useEffect(() => {
    if (!authLoading && roleMatches) {
      void load();
    }
  }, [authLoading, roleMatches, load]);

  async function handleMarkAllRead() {
    if (markingAll || stats.unread === 0) return;
    setMarkingAll(true);
    setError(null);
    try {
      const marked = await markAllNotificationsRead();
      setNotice(
        marked > 0
          ? `${marked} notification${marked === 1 ? "" : "s"} marked as read.`
          : "All notifications are already read."
      );
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to mark notifications as read. Please try again."
      );
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleMarkRead(notification: AppNotification) {
    if (notification.readAt || actionId) return;
    setActionId(notification.id);
    setError(null);
    try {
      const updated = await markNotificationRead(notification.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === updated.id ? updated : n))
      );
      setStats((s) => ({
        total: s.total,
        unread: Math.max(0, s.unread - 1),
        read: s.read + 1,
      }));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to update this notification. Please try again."
      );
    } finally {
      setActionId(null);
    }
  }

  async function handleDelete(notification: AppNotification) {
    if (actionId) return;
    setActionId(notification.id);
    setError(null);
    try {
      await deleteNotification(notification.id);
      setNotifications((prev) => prev.filter((n) => n.id !== notification.id));
      setStats((s) => ({
        total: Math.max(0, s.total - 1),
        unread: notification.readAt ? s.unread : Math.max(0, s.unread - 1),
        read: notification.readAt ? Math.max(0, s.read - 1) : s.read,
      }));
      setPagination((p) => ({
        ...p,
        total: Math.max(0, p.total - 1),
        pages: Math.max(0, Math.ceil(Math.max(0, p.total - 1) / p.pageSize)),
      }));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to delete this notification. Please try again."
      );
    } finally {
      setActionId(null);
    }
  }

  function applySearch() {
    setPage(1);
    setSearch(searchInput.trim());
  }

  function changeReadFilter(value: ReadFilter) {
    setPage(1);
    setReadFilter(value);
  }

  function changeTypeFilter(value: NotificationType | "ALL") {
    setPage(1);
    setTypeFilter(value);
  }

  const hasActiveFilters =
    readFilter !== "all" || typeFilter !== "ALL" || search !== "";

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setTypeFilter("ALL");
    setReadFilter("all");
    setPage(1);
  }

  if (authLoading) {
    return (
      <DashboardShell title={title} description={description} role={role}>
        <div className="animate-pulse space-y-4">
          <div className="h-24 rounded-2xl bg-[#0F0F10]" />
          <div className="h-72 rounded-2xl bg-[#0F0F10]" />
        </div>
      </DashboardShell>
    );
  }

  if (!user || !roleMatches) {
    return (
      <DashboardShell title={title} description={description} role={role}>
        <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
          <Bell className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            Access restricted
          </h2>
          <p className="mt-2 text-sm text-zinc-500">{accountRequiredLabel}</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title={title} description={description} role={role}>
      <div className="space-y-6">
        {/* Summary + actions */}
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: "Total", value: stats.total, icon: Bell },
            { label: "Unread", value: stats.unread, icon: Mail },
            { label: "Read", value: stats.read, icon: MailOpen },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className={`${cardClass} p-5`}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-500">{label}</p>
                <Icon size={18} className="text-blue-500" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-white">{value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {READ_FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => changeReadFilter(value)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                  readFilter === value
                    ? "border-blue-500/60 bg-blue-600/15 text-blue-300"
                    : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            disabled={markingAll || stats.unread === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-600/10 px-4 py-2 text-sm font-semibold text-blue-300 transition hover:bg-blue-600/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {markingAll ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <CheckCheck size={15} />
            )}
            Mark all as read
          </button>
        </div>

        {/* Search + type filter */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") applySearch();
              }}
              placeholder="Search notifications..."
              className={`${inputClass} pl-11`}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) =>
              changeTypeFilter(e.target.value as NotificationType | "ALL")
            }
            className={`${inputClass} sm:w-52`}
          >
            <option value="ALL">All categories</option>
            {NOTIFICATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_META[t].label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={applySearch}
            className="rounded-lg border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/10"
          >
            Search
          </button>
        </div>

        {notice && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-300/70 hover:text-emerald-200"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {error && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-200 transition hover:bg-red-500/10"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        )}

        {/* Notification list */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`${cardClass} flex animate-pulse items-start gap-4 p-5`}
              >
                <div className="h-11 w-11 rounded-xl bg-white/5" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 rounded bg-white/5" />
                  <div className="h-3 w-2/3 rounded bg-white/5" />
                  <div className="h-3 w-1/4 rounded bg-white/5" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
            <Bell className="mx-auto text-zinc-500" size={38} />
            <h2 className="mt-5 text-xl font-bold text-white">
              {hasActiveFilters
                ? "No matching notifications"
                : "No notifications yet"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
              {hasActiveFilters
                ? "Try adjusting your filters or search to find what you're looking for."
                : "When there is activity on your account, it will appear here."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-600/10 px-4 py-2 text-sm font-semibold text-blue-300 transition hover:bg-blue-600/20"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => {
              const meta = TYPE_META[notification.type] ?? {
                label: notification.type,
                icon: Bell,
              };
              const Icon = meta.icon;
              const unread = !notification.readAt;
              const href = resolveLink(notification.link, notification.type, role);
              const busy = actionId === notification.id;
              const confirming = confirmDeleteId === notification.id;

              return (
                <div
                  key={notification.id}
                  className={`${cardClass} flex items-start gap-4 p-5 transition ${
                    unread ? "border-blue-500/25 bg-blue-500/[0.04]" : ""
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      unread
                        ? "bg-blue-600/15 text-blue-400"
                        : "bg-white/5 text-zinc-500"
                    }`}
                  >
                    <Icon size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p
                        className={`text-sm font-semibold ${
                          unread ? "text-white" : "text-zinc-300"
                        }`}
                      >
                        {notification.title}
                      </p>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400">
                        {meta.label}
                      </span>
                      {unread && (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-blue-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                      {notification.message}
                    </p>
                    <p className="mt-1.5 text-xs text-zinc-600">
                      {formatDateTime(notification.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {href && (
                      <Link
                        href={href}
                        className="hidden items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-blue-500/40 hover:text-blue-300 sm:inline-flex"
                      >
                        View
                        <ArrowRight size={12} />
                      </Link>
                    )}
                    {unread && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(notification)}
                        disabled={busy}
                        title="Mark as read"
                        className="rounded-lg border border-white/10 p-2 text-zinc-400 transition hover:border-blue-500/40 hover:text-blue-300 disabled:opacity-50"
                      >
                        {busy ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Check size={15} />
                        )}
                      </button>
                    )}
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDelete(notification)}
                          disabled={busy}
                          className="rounded-lg bg-red-600/80 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-600 disabled:opacity-50"
                        >
                          {busy ? "Deleting..." : "Confirm"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={busy}
                          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(notification.id)}
                        disabled={busy}
                        title="Delete notification"
                        className="rounded-lg border border-white/10 p-2 text-zinc-500 transition hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
                      >
                        {busy ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.pages > 1 && (
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0A0A0A] px-5 py-4">
            <p className="text-sm text-zinc-500">
              Page {pagination.page} of {pagination.pages} · {pagination.total}{" "}
              notification{pagination.total === 1 ? "" : "s"}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-400 transition hover:text-white disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={pagination.page >= pagination.pages}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-400 transition hover:text-white disabled:opacity-40"
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
