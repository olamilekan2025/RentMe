"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Search,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import {
  listAdminUsers,
  reactivateAccount,
  suspendAccount,
  type AdminUser,
} from "@/lib/admin";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | string;

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "PENDING", label: "Pending" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "REJECTED", label: "Rejected" },
  { value: "SUSPENDED", label: "Suspended" },
];

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

interface AdminUsersViewProps {
  title: string;
  description: string;
  role?: string;
}

export default function AdminUsersView({
  title,
  description,
  role,
}: AdminUsersViewProps) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [reactivateTarget, setReactivateTarget] = useState<AdminUser | null>(
    null
  );
  const [actionLoading, setActionLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAdminUsers({ role });
      setUsers(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => {
      if (statusFilter !== "ALL" && user.status !== statusFilter) return false;
      if (!term) return true;
      return [user.fullName, user.email, user.phone ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [users, search, statusFilter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: users.length };
    for (const user of users) {
      map[user.status] = (map[user.status] ?? 0) + 1;
    }
    return map;
  }, [users]);

  async function confirmSuspend() {
    if (!suspendTarget || !suspendReason.trim() || actionLoading) return;
    setActionLoading(true);
    setNotice(null);
    try {
      await suspendAccount(suspendTarget.id, suspendReason.trim());
      setUsers((prev) =>
        prev.map((user) =>
          user.id === suspendTarget.id ? { ...user, status: "SUSPENDED" } : user
        )
      );
      setNotice(`${suspendTarget.fullName} has been suspended.`);
      setSuspendTarget(null);
      setSuspendReason("");
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : "Failed to suspend account.");
    } finally {
      setActionLoading(false);
    }
  }

  async function confirmReactivate() {
    if (!reactivateTarget || actionLoading) return;
    setActionLoading(true);
    setNotice(null);
    try {
      await reactivateAccount(reactivateTarget.id);
      setUsers((prev) =>
        prev.map((user) =>
          user.id === reactivateTarget.id ? { ...user, status: "ACTIVE" } : user
        )
      );
      setNotice(`${reactivateTarget.fullName}'s account has been reactivated.`);
      setReactivateTarget(null);
    } catch (err) {
      setNotice(
        err instanceof ApiError ? err.message : "Failed to reactivate account."
      );
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <DashboardShell title={title} description={description} role="SUPER_ADMIN">
      <div className="space-y-6">
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <CheckCircle2 size={16} />
            {notice}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {STATUS_FILTERS.map((option) => (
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
              placeholder="Search by name, email or phone…"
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
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className={`${cardClass} h-20 animate-pulse`} />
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
            <UserRound className="text-zinc-600" size={32} />
            <p className="text-sm text-zinc-400">
              {users.length === 0
                ? "No users found."
                : "No users match your filters."}
            </p>
          </div>
        ) : (
          <div className={`${cardClass} divide-y divide-white/[0.06]`}>
            {filtered.map((user) => (
              <div
                key={user.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white">
                      {user.fullName}
                    </p>
                    <StatusPill status={user.status} />
                    {!user.emailVerifiedAt && (
                      <span className="rounded-full border border-zinc-600/40 px-2 py-0.5 text-[11px] text-zinc-500">
                        Email unverified
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-zinc-500">
                    {user.email}
                    {user.phone ? ` · ${user.phone}` : ""}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-600">
                    Joined {formatDate(user.createdAt)}
                    {user.lastLoginAt
                      ? ` · Last active ${formatDate(user.lastLoginAt)}`
                      : " · Never signed in"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {user.role !== "SUPER_ADMIN" &&
                    (user.status === "SUSPENDED" ? (
                      <button
                        onClick={() => setReactivateTarget(user)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                      >
                        <RotateCcw size={13} />
                        Reactivate
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setSuspendTarget(user);
                          setSuspendReason("");
                          setNotice(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20"
                      >
                        <Ban size={13} />
                        Suspend
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {suspendTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSuspendTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Suspend account"
            className={`${cardClass} w-full max-w-md overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <Ban size={18} className="text-red-400" />
                Suspend account
              </h2>
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 px-6 py-5">
              <p className="text-sm text-zinc-400">
                Suspending <span className="font-semibold text-white">{suspendTarget.fullName}</span> will
                revoke all active sessions immediately. A reason is required
                and will be recorded in the audit log.
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Reason <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={suspendReason}
                  onChange={(event) => setSuspendReason(event.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="Why is this account being suspended?"
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              <button
                onClick={() => setSuspendTarget(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => void confirmSuspend()}
                disabled={suspendReason.trim().length < 5 || actionLoading}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
              >
                {actionLoading ? "Suspending…" : "Suspend account"}
              </button>
            </div>
          </div>
        </div>
      )}

      {reactivateTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setReactivateTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reactivate account"
            className={`${cardClass} w-full max-w-md overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <RotateCcw size={18} className="text-emerald-400" />
                Reactivate account
              </h2>
              <button
                type="button"
                onClick={() => setReactivateTarget(null)}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-6 py-5">
              <p className="text-sm text-zinc-400">
                Reactivate <span className="font-semibold text-white">{reactivateTarget.fullName}</span>? They
                will be able to sign in again.
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              <button
                onClick={() => setReactivateTarget(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => void confirmReactivate()}
                disabled={actionLoading}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {actionLoading ? "Reactivating…" : "Reactivate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
