"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  createInspection,
  listInspections,
  rescheduleInspection,
  updateInspectionStatus,
  type Inspection,
  type InspectionStatus,
} from "@/lib/inspections";
import { listReceivedEnquiries } from "@/lib/enquiries";
import { listMyProperties, type MyProperty } from "@/lib/properties";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

const STATUS_FILTERS: Array<{ value: "ALL" | InspectionStatus; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "NO_SHOW", label: "No-show" },
];

function formatDateTime(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function toLocalInputValue(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function LandlordInspectionsPage() {
  const { user, isLoading: authLoading } = useAuth();

  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [enquiries, setEnquiries] = useState<
    Awaited<ReturnType<typeof listReceivedEnquiries>>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | InspectionStatus>(
    "ALL"
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    propertyId: "",
    enquiryId: "",
    clientName: "",
    scheduledAt: "",
    durationMinutes: "60",
    location: "",
    instructions: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<Inspection | null>(
    null
  );
  const [rescheduleAt, setRescheduleAt] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [insp, props, enqs] = await Promise.all([
        listInspections(),
        listMyProperties(),
        listReceivedEnquiries().catch(() => []),
      ]);
      setInspections(insp);
      setProperties(props);
      setEnquiries(enqs);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load inspections. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "LANDLORD") {
      void load();
    }
  }, [authLoading, user?.role, load]);

  const filtered = useMemo(
    () =>
      statusFilter === "ALL"
        ? inspections
        : inspections.filter((i) => i.status === statusFilter),
    [inspections, statusFilter]
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: inspections.length };
    for (const i of inspections) {
      map[i.status] = (map[i.status] ?? 0) + 1;
    }
    return map;
  }, [inspections]);

  // Enquiries that belong to the selected property and can be linked.
  const propertyEnquiries = useMemo(() => {
    if (!form.propertyId) return [];
    return enquiries.filter(
      (e) => e.property?.id === form.propertyId && e.status !== "CLOSED"
    );
  }, [enquiries, form.propertyId]);

  function openCreate() {
    setFormError(null);
    const firstProp = properties[0]?.id ?? "";
    setForm({
      propertyId: firstProp,
      enquiryId: "",
      clientName: "",
      scheduledAt: "",
      durationMinutes: "60",
      location: "",
      instructions: "",
    });
    setCreateOpen(true);
  }

  async function handleCreate() {
    if (submitting) return;
    if (!form.propertyId || !form.clientName.trim() || !form.scheduledAt) {
      setFormError("Property, visitor name and date/time are required.");
      return;
    }
    const when = new Date(form.scheduledAt);
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      setFormError("Choose a valid future date and time.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const selectedEnquiry = propertyEnquiries.find(
        (e) => e.id === form.enquiryId
      );
      await createInspection({
        propertyId: form.propertyId,
        enquiryId: form.enquiryId || undefined,
        clientName: form.clientName.trim(),
        scheduledAt: when.toISOString(),
        durationMinutes: Number(form.durationMinutes) || 60,
        location: form.location.trim() || undefined,
        instructions: form.instructions.trim() || undefined,
      });
      setCreateOpen(false);
      setNotice(
        selectedEnquiry
          ? "Inspection scheduled — the house seeker has been notified."
          : "Inspection scheduled."
      );
      await load();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Unable to schedule the inspection. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatus(
    inspection: Inspection,
    action: "CONFIRM" | "COMPLETE" | "CANCEL" | "NO_SHOW"
  ) {
    if (actionId) return;
    setActionId(inspection.id);
    setNotice(null);
    setError(null);
    try {
      const updated = await updateInspectionStatus(inspection.id, action);
      setInspections((prev) =>
        prev.map((i) => (i.id === updated.id ? updated : i))
      );
      setNotice(`Inspection ${action.toLowerCase().replace("_", " ")}.`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to update the inspection. Please try again."
      );
    } finally {
      setActionId(null);
    }
  }

  async function handleReschedule() {
    if (!rescheduleTarget || submitting) return;
    const when = new Date(rescheduleAt);
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      setFormError("Choose a valid future date and time.");
      return;
    }
    if (rescheduleReason.trim().length < 3) {
      setFormError("Please give a short reason for rescheduling.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const updated = await rescheduleInspection(
        rescheduleTarget.id,
        when.toISOString(),
        rescheduleReason.trim()
      );
      setInspections((prev) =>
        prev.map((i) => (i.id === updated.id ? updated : i))
      );
      setRescheduleTarget(null);
      setNotice("Inspection rescheduled — the house seeker has been notified.");
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Unable to reschedule the inspection. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <DashboardShell
        title="Inspections"
        description="Schedule and manage property viewings."
        role="LANDLORD"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-24 rounded-2xl bg-[#0F0F10]" />
          <div className="h-72 rounded-2xl bg-[#0F0F10]" />
        </div>
      </DashboardShell>
    );
  }

  if (!user || user.role !== "LANDLORD") {
    return (
      <DashboardShell
        title="Inspections"
        description="Schedule and manage property viewings."
        role="LANDLORD"
      >
        <div className={`${cardClass} px-6 py-16 text-center`}>
          <CalendarDays className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            Landlord account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Sign in with a landlord account to manage inspections.
          </p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Inspections"
      description="Schedule and manage property viewings."
      role="LANDLORD"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard/landlord"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-white"
          >
            <ArrowLeft size={13} />
            Back to overview
          </Link>
          <button
            type="button"
            onClick={openCreate}
            disabled={properties.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} />
            Schedule inspection
          </button>
        </div>

        {properties.length === 0 && !loading && (
          <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-zinc-500">
            Add a property first before scheduling inspections.{" "}
            <Link
              href="/dashboard/landlord/properties"
              className="font-semibold text-blue-400 hover:text-blue-300"
            >
              Go to Properties →
            </Link>
          </p>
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

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatusFilter(value)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === value
                  ? "border-[#3B82F6] bg-[#2563EB]/15 text-blue-300"
                  : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
              }`}
            >
              {label}
              <span className="ml-1.5 text-zinc-500">
                {counts[value] ?? 0}
              </span>
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={`${cardClass} h-36 animate-pulse`} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
              <CalendarDays size={24} className="text-zinc-600" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-white">
              {inspections.length === 0
                ? "No inspections yet"
                : "No inspections with this status"}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
              {inspections.length === 0
                ? "Schedule a viewing for one of your properties and the house seeker will be notified."
                : "Try a different status filter."}
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {filtered.map((inspection) => {
              const busy = actionId === inspection.id;
              return (
                <li key={inspection.id} className={`${cardClass} p-5`}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-sm font-bold text-blue-400">
                        <UserRound size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-white">
                            {inspection.clientName}
                          </h3>
                          <StatusPill status={inspection.status} />
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                          <span className="flex items-center gap-1">
                            <CalendarDays size={11} />
                            {formatDateTime(inspection.scheduledAt)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={11} />
                            {inspection.durationMinutes} min
                          </span>
                          {inspection.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={11} />
                              {inspection.location}
                            </span>
                          )}
                        </div>
                        {inspection.clientPhone && (
                          <p className="mt-1 text-[11px] text-zinc-600">
                            {inspection.clientPhone}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      {busy && (
                        <Loader2
                          size={14}
                          className="animate-spin text-blue-400"
                        />
                      )}
                      {inspection.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleStatus(inspection, "CONFIRM")
                            }
                            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              setRescheduleTarget(inspection)
                            }
                            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:text-white disabled:opacity-50"
                          >
                            Reschedule
                          </button>
                        </>
                      )}
                      {(inspection.status === "PENDING" ||
                        inspection.status === "CONFIRMED") && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleStatus(inspection, "COMPLETE")
                            }
                            className="rounded-lg border border-blue-500/40 bg-blue-600/10 px-3 py-1.5 text-xs font-semibold text-blue-300 transition hover:bg-blue-600/20 disabled:opacity-50"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleStatus(inspection, "NO_SHOW")
                            }
                            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:text-white disabled:opacity-50"
                          >
                            No-show
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleStatus(inspection, "CANCEL")
                            }
                            className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {(inspection.status === "PENDING" ||
                        inspection.status === "CONFIRMED") && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setRescheduleTarget(inspection)}
                          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:text-white disabled:opacity-50"
                        >
                          Reschedule
                        </button>
                      )}
                    </div>
                  </div>

                  {inspection.propertyDetails && (
                    <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/5 bg-black/30 px-4 py-3">
                      <Building2 size={15} className="shrink-0 text-[#60A5FA]" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {inspection.propertyDetails.title}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {inspection.propertyDetails.town}
                        </p>
                      </div>
                    </div>
                  )}

                  {inspection.instructions && (
                    <p className="mt-3 rounded-xl border border-white/5 bg-black/30 px-4 py-3 text-xs leading-5 text-zinc-400">
                      {inspection.instructions}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Schedule dialog */}
      {createOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Schedule inspection"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => !submitting && setCreateOpen(false)}
            className="absolute inset-0"
          />
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0A0A] p-6">
            <h2 className="text-lg font-bold text-white">
              Schedule inspection
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              The house seeker linked to this inspection will be notified.
            </p>
            {formError && (
              <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {formError}
              </p>
            )}
            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Property
                </label>
                <select
                  value={form.propertyId}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      propertyId: e.target.value,
                      enquiryId: "",
                    }))
                  }
                  className={inputClass}
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} — {p.town}
                    </option>
                  ))}
                </select>
              </div>

              {propertyEnquiries.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Link enquiry (optional — notifies the seeker)
                  </label>
                  <select
                    value={form.enquiryId}
                    onChange={(e) => {
                      const enq = propertyEnquiries.find(
                        (x) => x.id === e.target.value
                      );
                      setForm((f) => ({
                        ...f,
                        enquiryId: e.target.value,
                        clientName:
                          f.clientName || enq?.fullName || "",
                      }));
                    }}
                    className={inputClass}
                  >
                    <option value="">No linked enquiry</option>
                    {propertyEnquiries.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.fullName} — {formatDateTime(e.createdAt)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Visitor name
                  </label>
                  <input
                    value={form.clientName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, clientName: e.target.value }))
                    }
                    placeholder="Full name"
                    maxLength={100}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Date & time
                  </label>
                  <input
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, scheduledAt: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min="15"
                    max="480"
                    value={form.durationMinutes}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        durationMinutes: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Location (optional)
                  </label>
                  <input
                    value={form.location}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, location: e.target.value }))
                    }
                    placeholder="Defaults to property address"
                    maxLength={300}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Instructions for visitor (optional)
                </label>
                <textarea
                  value={form.instructions}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, instructions: e.target.value }))
                  }
                  rows={3}
                  maxLength={2000}
                  placeholder="What to bring, who to ask for, parking info..."
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                disabled={submitting}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleCreate()}
                disabled={submitting}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule dialog */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reschedule inspection"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => !submitting && setRescheduleTarget(null)}
            className="absolute inset-0"
          />
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6">
            <h2 className="text-lg font-bold text-white">Reschedule</h2>
            <p className="mt-1 text-sm text-zinc-500">
              {rescheduleTarget.clientName} · currently{" "}
              {formatDateTime(rescheduleTarget.scheduledAt)}
            </p>
            {formError && (
              <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {formError}
              </p>
            )}
            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  New date & time
                </label>
                <input
                  type="datetime-local"
                  value={rescheduleAt}
                  onChange={(e) => setRescheduleAt(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Reason
                </label>
                <input
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  maxLength={500}
                  placeholder="e.g. Property not ready"
                  className={inputClass}
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                disabled={submitting}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleReschedule()}
                disabled={submitting}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                Reschedule
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
