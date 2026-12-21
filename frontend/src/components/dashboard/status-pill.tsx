const statusColors: Record<string, string> = {
  // Account / application statuses
  PENDING: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  UNDER_REVIEW: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  ACTIVE: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  APPROVED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  VERIFIED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  REJECTED: "text-red-300 border-red-500/30 bg-red-500/10",
  SUSPENDED: "text-red-300 border-red-500/30 bg-red-500/10",
  NO_SHOW: "text-red-300 border-red-500/30 bg-red-500/10",
  NOT_SUBMITTED: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
  EXPIRED: "text-red-300 border-red-500/30 bg-red-500/10",
  NOT_APPLICABLE: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
  WITHDRAWN: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
  UPCOMING: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  EXPIRING_SOON: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  TERMINATED: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
  // Payment statuses
  SUCCESSFUL: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  FAILED: "text-red-300 border-red-500/30 bg-red-500/10",
  REFUNDED: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  // Property statuses
  AVAILABLE: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  RENTED: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  // Enquiry statuses
  NEW: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  CONTACTED: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  VIEWING_SCHEDULED: "text-violet-300 border-violet-500/30 bg-violet-500/10",
  RESOLVED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  CLOSED: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        statusColors[status] ??
        "text-zinc-300 border-zinc-500/30 bg-zinc-500/10"
      }`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
