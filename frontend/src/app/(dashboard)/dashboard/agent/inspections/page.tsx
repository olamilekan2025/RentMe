"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleSlash,
  ClipboardList,
  ExternalLink,
  Eye,
  FileSearch,
  History,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  ThumbsUp,
  Timer,
  UserRound,
  UserX,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { listClients, type Client } from "@/lib/clients";
import {
  createInspection,
  getInspection,
  listInspections,
  rescheduleInspection,
  updateInspectionDetails,
  updateInspectionStatus,
  INSPECTION_STATUSES,
  type Inspection,
  type InspectionStatus,
  type InterestLevel,
} from "@/lib/inspections";
import { listMyProperties, type MyProperty } from "@/lib/properties";
import { ApiError } from "@/lib/api";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const labelClass = "mb-1.5 block text-xs font-medium text-zinc-300";
const selectClass = `${inputClass} appearance-none pr-8`;

const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS_META: Record<
  InspectionStatus,
  { label: string; dot: string; chip: string }
> = {
  PENDING: {
    label: "Pending",
    dot: "bg-amber-400",
    chip: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  CONFIRMED: {
    label: "Confirmed",
    dot: "bg-blue-400",
    chip: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  },
  COMPLETED: {
    label: "Completed",
    dot: "bg-emerald-400",
    chip: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  CANCELLED: {
    label: "Cancelled",
    dot: "bg-zinc-500",
    chip: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
  },
  NO_SHOW: {
    label: "No show",
    dot: "bg-red-400",
    chip: "border-red-500/30 bg-red-500/10 text-red-300",
  },
};

const HISTORY_LABELS: Record<string, string> = {
  CREATED: "Inspection scheduled",
  CONFIRMED: "Inspection confirmed",
  RESCHEDULED: "Inspection rescheduled",
  COMPLETED: "Inspection completed",
  CANCELLED: "Inspection cancelled",
  NO_SHOW: "Marked as no-show",
  OUTCOME_RECORDED: "Outcome recorded",
  UPDATED: "Details updated",
};

function toDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string) {
  if (!value) return "—";
  return `${formatDate(value)} · ${formatTime(value)}`;
}

function combineDateTime(date: string, time: string) {
  return new Date(`${date}T${time || "09:00"}`).toISOString();
}

function initialsOf(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "I"
  );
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
  value: number;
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
      <p className="mt-3 text-xl font-bold text-white">{value}</p>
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

export default function AgentInspectionsPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [todayKey, setTodayKey] = useState("");

  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [propertyFilter, setPropertyFilter] = useState("ALL");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | InspectionStatus>(
    "ALL"
  );
  const [periodFilter, setPeriodFilter] = useState<
    "ALL" | "UPCOMING" | "TODAY" | "PAST"
  >("ALL");
  const [sortMode, setSortMode] = useState<"newest" | "oldest" | "date">(
    "date"
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [confirmSchedule, setConfirmSchedule] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    propertyId: "",
    clientId: "",
    clientMode: "existing" as "existing" | "manual",
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    date: "",
    time: "09:00",
    durationMinutes: "60",
    location: "",
    instructions: "",
    internalNotes: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [modalError, setModalError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [selected, setSelected] = useState<Inspection | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailBusy, setDetailBusy] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleForm, setRescheduleForm] = useState({
    date: "",
    time: "09:00",
    reason: "",
  });
  const [completeOpen, setCompleteOpen] = useState(false);
  const [outcomeForm, setOutcomeForm] = useState({
    interestLevel: "" as InterestLevel | "",
    wantsToProceed: "" as "" | "yes" | "no",
    followUpRequired: false,
    followUpAt: "",
    clientFeedback: "",
    notes: "",
  });
  const [internalNotesDraft, setInternalNotesDraft] = useState("");
  const [notesDirty, setNotesDirty] = useState(false);

  useEffect(() => {
    setTodayKey(toDateKey(new Date()));
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const [inspectionList, propertyList, clientList] =
        await Promise.all([
          listInspections(),
          listMyProperties().catch(() => []),
          listClients().catch(() => []),
        ]);

      setInspections(inspectionList);
      setProperties(propertyList);
      setClients(clientList);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load inspections."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Calendar-filtered inspections (property filter only).
  const calendarInspections = useMemo(
    () =>
      propertyFilter === "ALL"
        ? inspections
        : inspections.filter((i) => i.property === propertyFilter),
    [inspections, propertyFilter]
  );

  const inspectionsByDay = useMemo(() => {
    const map = new Map<string, Inspection[]>();
    for (const inspection of calendarInspections) {
      const key = toDateKey(new Date(inspection.scheduledAt));
      const list = map.get(key) ?? [];
      list.push(inspection);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
    }
    return map;
  }, [calendarInspections]);

  // Stats
  const stats = useMemo(() => {
    const now = Date.now();
    const upcoming = inspections.filter(
      (i) =>
        ["PENDING", "CONFIRMED"].includes(i.status) &&
        new Date(i.scheduledAt).getTime() >= now - DAY_MS
    ).length;
    const pendingConfirmation = inspections.filter(
      (i) => i.status === "PENDING"
    ).length;
    const completed = inspections.filter((i) => i.status === "COMPLETED")
      .length;
    const cancelled = inspections.filter((i) => i.status === "CANCELLED")
      .length;
    const missed = inspections.filter((i) => i.status === "NO_SHOW").length;

    return {
      total: inspections.length,
      upcoming,
      pendingConfirmation,
      completed,
      cancelled,
      missed,
    };
  }, [inspections]);

  // Table filters
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = Date.now();
    const todayStart = new Date(todayKey + "T00:00:00").getTime();
    const todayEnd = todayStart + DAY_MS;

    const result = inspections.filter((inspection) => {
      if (statusFilter !== "ALL" && inspection.status !== statusFilter)
        return false;
      if (propertyFilter !== "ALL" && inspection.property !== propertyFilter)
        return false;

      const time = new Date(inspection.scheduledAt).getTime();
      if (periodFilter === "UPCOMING" && !(time >= now - DAY_MS)) return false;
      if (periodFilter === "PAST" && !(time < todayStart)) return false;
      if (periodFilter === "TODAY" && !(time >= todayStart && time < todayEnd))
        return false;

      if (query) {
        const haystack = [
          inspection.clientName,
          inspection.clientPhone ?? "",
          inspection.clientEmail ?? "",
          inspection.id,
          inspection.propertyDetails?.title ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortMode === "newest") {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sortMode === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      return (
        new Date(a.scheduledAt).getTime() -
        new Date(b.scheduledAt).getTime()
      );
    });

    return result;
  }, [
    inspections,
    search,
    statusFilter,
    propertyFilter,
    periodFilter,
    sortMode,
    todayKey,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, propertyFilter, periodFilter, sortMode, pageSize]);

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "ALL" ||
    propertyFilter !== "ALL" ||
    periodFilter !== "ALL" ||
    sortMode !== "date";

  function resetFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setPropertyFilter("ALL");
    setPeriodFilter("ALL");
    setSortMode("date");
  }

  // Calendar helpers
  function shiftCursor(direction: -1 | 1) {
    setCursor((current) => {
      const next = new Date(current);
      if (viewMode === "month") {
        next.setMonth(next.getMonth() + direction);
      } else {
        next.setDate(next.getDate() + direction * 7);
      }
      return next;
    });
  }

  function goToday() {
    setCursor(new Date());
  }

  const monthDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const gridStart = new Date(year, month, 1 - startOffset);

    const days: Date[] = [];
    for (let i = 0; i < 42; i++) {
      days.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
    }
    return days;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    const day = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - day);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  function openDetails(inspection: Inspection) {
    setSelected(inspection);
    setDetailError("");
    setDetailLoading(true);
    setCancelReason("");
    setRescheduleForm({ date: "", time: "09:00", reason: "" });
    setInternalNotesDraft(inspection.internalNotes ?? "");
    setNotesDirty(false);
    setOutcomeForm({
      interestLevel: inspection.outcome?.interestLevel ?? "",
      wantsToProceed:
        inspection.outcome?.wantsToProceed === true
          ? "yes"
          : inspection.outcome?.wantsToProceed === false
            ? "no"
            : "",
      followUpRequired: inspection.outcome?.followUpRequired ?? false,
      followUpAt: inspection.outcome?.followUpAt
        ? inspection.outcome.followUpAt.slice(0, 10)
        : "",
      clientFeedback: inspection.outcome?.clientFeedback ?? "",
      notes: inspection.outcome?.notes ?? "",
    });
  }

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const inspection = await getInspection(id);
      setSelected(inspection);
      setInspections((current) =>
        current.map((item) => (item.id === id ? inspection : item))
      );
    } catch (error) {
      setDetailError(
        error instanceof ApiError
          ? error.message
          : "Unable to load inspection details."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selected) {
      void loadDetail(selected.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  function applyInspection(updated: Inspection) {
    setSelected(updated);
    setInspections((current) =>
      current.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  async function runDetailAction(
    action: () => Promise<Inspection>,
    successMessage: string,
    closeModal?: () => void
  ) {
    if (!selected) return;
    setDetailBusy(true);
    setDetailError("");
    try {
      const updated = await action();
      applyInspection(updated);
      setNotice(successMessage);
      closeModal?.();
    } catch (error) {
      setDetailError(
        error instanceof ApiError
          ? error.message
          : "The action could not be completed."
      );
    } finally {
      setDetailBusy(false);
    }
  }

  // Schedule form
  function openSchedule() {
    setScheduleForm({
      propertyId: properties[0]?.id ?? "",
      clientId: clients[0]?.id ?? "",
      clientMode: "existing",
      clientName: "",
      clientPhone: "",
      clientEmail: "",
      date: "",
      time: "09:00",
      durationMinutes: "60",
      location: "",
      instructions: "",
      internalNotes: "",
    });
    setFormErrors({});
    setModalError("");
    setConfirmSchedule(false);
    setScheduleOpen(true);
  }

  function validateSchedule(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!scheduleForm.propertyId) errors.propertyId = "Select a property.";
    if (!scheduleForm.date) errors.date = "Choose an inspection date.";
    if (!scheduleForm.time) errors.time = "Choose a start time.";
    const duration = Number(scheduleForm.durationMinutes);
    if (!Number.isInteger(duration) || duration < 15 || duration > 480)
      errors.durationMinutes = "Duration must be 15–480 minutes.";

    if (scheduleForm.clientMode === "existing") {
      if (!scheduleForm.clientId) errors.clientId = "Select a client.";
    } else {
      if (scheduleForm.clientName.trim().length < 2)
        errors.clientName = "Enter the client's name.";
      if (
        scheduleForm.clientEmail.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(scheduleForm.clientEmail.trim())
      )
        errors.clientEmail = "Enter a valid email or leave it empty.";
    }

    if (scheduleForm.date) {
      const scheduled = new Date(
        `${scheduleForm.date}T${scheduleForm.time || "09:00"}`
      );
      if (Number.isNaN(scheduled.getTime())) {
        errors.date = "Enter a valid date and time.";
      } else if (scheduled.getTime() <= Date.now()) {
        errors.date = "Inspection cannot be scheduled in the past.";
      }
    }

    return errors;
  }

  async function handleSchedule() {
    const errors = validateSchedule();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (!confirmSchedule) {
      setConfirmSchedule(true);
      return;
    }

    setIsSaving(true);
    setModalError("");
    setFormErrors({});

    try {
      const selectedClient = clients.find(
        (c) => c.id === scheduleForm.clientId
      );

      const inspection = await createInspection({
        propertyId: scheduleForm.propertyId,
        clientId:
          scheduleForm.clientMode === "existing"
            ? scheduleForm.clientId || undefined
            : undefined,
        clientName:
          scheduleForm.clientMode === "existing"
            ? selectedClient?.fullName ?? "Client"
            : scheduleForm.clientName.trim(),
        clientPhone:
          scheduleForm.clientMode === "existing"
            ? selectedClient?.phone
            : scheduleForm.clientPhone.trim() || undefined,
        clientEmail:
          scheduleForm.clientMode === "existing"
            ? selectedClient?.email
            : scheduleForm.clientEmail.trim() || undefined,
        scheduledAt: combineDateTime(
          scheduleForm.date,
          scheduleForm.time
        ),
        durationMinutes: Number(scheduleForm.durationMinutes),
        location: scheduleForm.location.trim() || undefined,
        instructions: scheduleForm.instructions.trim() || undefined,
        internalNotes: scheduleForm.internalNotes.trim() || undefined,
      });

      setInspections((current) => [inspection, ...current]);
      setNotice("Inspection scheduled successfully.");
      setScheduleOpen(false);
    } catch (error) {
      setModalError(
        error instanceof ApiError
          ? error.message
          : "Unable to schedule the inspection."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleReschedule() {
    if (!selected) return;

    const scheduledAt = combineDateTime(
      rescheduleForm.date,
      rescheduleForm.time
    );
    const when = new Date(scheduledAt);

    if (
      !rescheduleForm.date ||
      !rescheduleForm.reason.trim() ||
      Number.isNaN(when.getTime()) ||
      when.getTime() <= Date.now()
    ) {
      setDetailError("Choose a future date and provide a reason.");
      return;
    }

    await runDetailAction(
      () =>
        rescheduleInspection(
          selected.id,
          scheduledAt,
          rescheduleForm.reason.trim()
        ),
      "Inspection rescheduled.",
      () => setRescheduleOpen(false)
    );
  }

  async function handleComplete() {
    if (!selected) return;

    const outcome = {
      interestLevel: outcomeForm.interestLevel || undefined,
      wantsToProceed:
        outcomeForm.wantsToProceed === ""
          ? undefined
          : outcomeForm.wantsToProceed === "yes",
      followUpRequired: outcomeForm.followUpRequired || undefined,
      followUpAt: outcomeForm.followUpAt
        ? new Date(`${outcomeForm.followUpAt}T09:00:00`).toISOString()
        : undefined,
      clientFeedback: outcomeForm.clientFeedback.trim() || undefined,
      notes: outcomeForm.notes.trim() || undefined,
    };

    await runDetailAction(
      () =>
        updateInspectionStatus(
          selected.id,
          "COMPLETE",
          undefined,
          outcome
        ),
      "Inspection marked as completed.",
      () => setCompleteOpen(false)
    );
  }

  const selectedProperty = properties.find(
    (p) => p.id === scheduleForm.propertyId
  );
  const selectedScheduleClient = clients.find(
    (c) => c.id === scheduleForm.clientId
  );

  return (
    <DashboardShell
      title="Property Inspections"
      description="Schedule, organize and manage property viewings with prospective tenants."
      role="AGENT"
    >
      <div className="space-y-6">
        {/* Header actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-sm text-zinc-500">
            <CalendarDays size={15} className="text-zinc-600" />
            {todayKey
              ? parseDateKey(todayKey).toLocaleDateString(undefined, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : " "}
          </p>
          <button
            type="button"
            onClick={openSchedule}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <CalendarPlus size={16} />
            Schedule Inspection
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
              label="Total Inspections"
              value={stats.total}
              icon={ClipboardList}
              accent="bg-blue-500/10 text-blue-400"
            />
            <StatCard
              label="Upcoming"
              value={stats.upcoming}
              icon={CalendarClock}
              accent="bg-sky-500/10 text-sky-400"
            />
            <StatCard
              label="Pending Confirmation"
              value={stats.pendingConfirmation}
              icon={Timer}
              accent="bg-amber-500/10 text-amber-400"
            />
            <StatCard
              label="Completed"
              value={stats.completed}
              icon={CheckCircle2}
              accent="bg-emerald-500/10 text-emerald-400"
            />
            <StatCard
              label="Cancelled"
              value={stats.cancelled}
              icon={CircleSlash}
              accent="bg-zinc-500/10 text-zinc-400"
            />
            <StatCard
              label="No Shows"
              value={stats.missed}
              icon={UserX}
              accent="bg-red-500/10 text-red-400"
            />
          </section>
        )}

        {/* Calendar */}
        <section className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-bold text-white">
                {cursor.toLocaleDateString(undefined, {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <div className="flex rounded-lg border border-white/10 p-0.5">
                {(["month", "week"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition ${
                      viewMode === mode
                        ? "bg-[#2563EB] text-white"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={propertyFilter}
                  onChange={(e) => setPropertyFilter(e.target.value)}
                  className={`${selectClass} h-9 w-auto text-xs`}
                  aria-label="Filter calendar by property"
                >
                  <option value="ALL">All properties</option>
                  {properties.map((property) => (
                    <option key={property.id} value={property.id}>
                      {property.title}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={goToday}
                className="h-9 rounded-lg border border-white/10 px-3 text-xs font-semibold text-zinc-300 transition hover:border-white/20 hover:text-white"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftCursor(-1)}
                aria-label="Previous period"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-white/20 hover:text-white"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => shiftCursor(1)}
                aria-label="Next period"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-white/20 hover:text-white"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-b border-white/5 px-5 py-3 sm:px-6">
            {INSPECTION_STATUSES.map((status) => (
              <span
                key={status}
                className="flex items-center gap-1.5 text-[11px] text-zinc-500"
              >
                <span
                  className={`h-2 w-2 rounded-full ${STATUS_META[status].dot}`}
                />
                {STATUS_META[status].label}
              </span>
            ))}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-7 gap-px bg-white/5">
              {Array.from({ length: 35 }).map((_, index) => (
                <Skeleton key={index} className="h-24 rounded-none" />
              ))}
            </div>
          ) : viewMode === "month" ? (
            <div className="grid grid-cols-7 gap-px bg-white/5">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                (day) => (
                  <div
                    key={day}
                    className="bg-[#0A0A0A] px-2 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-zinc-600"
                  >
                    {day}
                  </div>
                )
              )}
              {monthDays.map((day) => {
                const key = toDateKey(day);
                const dayInspections = inspectionsByDay.get(key) ?? [];
                const inMonth = day.getMonth() === cursor.getMonth();
                const isToday = key === todayKey;

                return (
                  <div
                    key={key}
                    className={`min-h-[96px] bg-[#0A0A0A] p-1.5 ${
                      inMonth ? "" : "opacity-40"
                    }`}
                  >
                    <p
                      className={`mb-1 text-right text-[11px] font-semibold ${
                        isToday
                          ? "flex h-5 w-5 items-center justify-center rounded-full bg-[#2563EB] text-white"
                          : "text-zinc-500"
                      }`}
                    >
                      {day.getDate()}
                    </p>
                    <div className="space-y-1">
                      {dayInspections.slice(0, 3).map((inspection) => (
                        <button
                          key={inspection.id}
                          type="button"
                          onClick={() => openDetails(inspection)}
                          className={`flex w-full items-center gap-1.5 truncate rounded-md border px-1.5 py-1 text-left text-[10px] font-medium transition hover:opacity-80 ${STATUS_META[inspection.status].chip}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[inspection.status].dot}`}
                          />
                          <span className="truncate">
                            {formatTime(inspection.scheduledAt)} ·{" "}
                            {inspection.clientName}
                          </span>
                        </button>
                      ))}
                      {dayInspections.length > 3 && (
                        <p className="px-1 text-[10px] text-zinc-600">
                          +{dayInspections.length - 3} more
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-px bg-white/5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              {weekDays.map((day) => {
                const key = toDateKey(day);
                const dayInspections = inspectionsByDay.get(key) ?? [];
                const isToday = key === todayKey;

                return (
                  <div key={key} className="bg-[#0A0A0A] p-3">
                    <p
                      className={`mb-3 text-center text-xs font-bold uppercase tracking-wide ${
                        isToday ? "text-blue-400" : "text-zinc-500"
                      }`}
                    >
                      {day.toLocaleDateString(undefined, { weekday: "short" })}{" "}
                      {day.getDate()}
                    </p>
                    <div className="space-y-2">
                      {dayInspections.length === 0 ? (
                        <p className="py-4 text-center text-[11px] text-zinc-700">
                          No inspections
                        </p>
                      ) : (
                        dayInspections.map((inspection) => (
                          <button
                            key={inspection.id}
                            type="button"
                            onClick={() => openDetails(inspection)}
                            className={`w-full rounded-lg border px-2.5 py-2 text-left transition hover:opacity-80 ${STATUS_META[inspection.status].chip}`}
                          >
                            <p className="text-[11px] font-bold">
                              {formatTime(inspection.scheduledAt)}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] font-medium">
                              {inspection.clientName}
                            </p>
                            <p className="mt-0.5 truncate text-[10px] opacity-80">
                              {inspection.propertyDetails?.title ?? "Property"}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Inspection list */}
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4 sm:px-6">
            <h2 className="text-base font-bold text-white">All Inspections</h2>
            <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
              {filtered.length}
            </span>
          </div>

          {/* List filters */}
          <div className="grid grid-cols-1 gap-3 border-b border-white/5 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 sm:px-6">
            <div className="relative sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search client, property or ID..."
                className={`${inputClass} pl-9`}
              />
            </div>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | InspectionStatus)
                }
                className={selectClass}
                aria-label="Filter by status"
              >
                <option value="ALL">All statuses</option>
                {INSPECTION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_META[status].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <select
                value={periodFilter}
                onChange={(e) =>
                  setPeriodFilter(e.target.value as typeof periodFilter)
                }
                className={selectClass}
                aria-label="Filter by period"
              >
                <option value="ALL">Any period</option>
                <option value="UPCOMING">Upcoming</option>
                <option value="TODAY">Today</option>
                <option value="PAST">Past</option>
              </select>
            </div>
            <div className="relative">
              <select
                value={sortMode}
                onChange={(e) =>
                  setSortMode(e.target.value as typeof sortMode)
                }
                className={selectClass}
                aria-label="Sort inspections"
              >
                <option value="date">By inspection date</option>
                <option value="newest">Newest created</option>
                <option value="oldest">Oldest created</option>
              </select>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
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
                  className="flex h-10 shrink-0 items-center rounded-xl border border-white/10 px-3 text-xs font-medium text-zinc-400 transition hover:border-white/20 hover:text-white"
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
                <CalendarClock size={26} className="text-zinc-600" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                {inspections.length === 0
                  ? "No inspections scheduled"
                  : "No inspections match your filters"}
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
                {inspections.length === 0
                  ? "Schedule your first property viewing to start coordinating with tenants."
                  : "Try adjusting your search or filters."}
              </p>
              {inspections.length === 0 && (
                <button
                  type="button"
                  onClick={openSchedule}
                  className="mt-5 flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  <CalendarPlus size={14} />
                  Schedule Inspection
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="px-5 py-3">Client</th>
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Created</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginated.map((inspection) => (
                      <tr
                        key={inspection.id}
                        className="cursor-pointer transition hover:bg-white/[0.02]"
                        onClick={() => openDetails(inspection)}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-xs font-bold text-blue-400">
                              {initialsOf(inspection.clientName)}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[160px] truncate font-medium text-white">
                                {inspection.clientName}
                              </p>
                              <p className="font-mono text-[10px] text-zinc-600">
                                {inspection.id.slice(-6).toUpperCase()}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="max-w-[200px] truncate text-xs font-medium text-zinc-200">
                            {inspection.propertyDetails?.title ?? "Property"}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-600">
                            <MapPin size={10} />
                            {inspection.propertyDetails?.town ??
                              inspection.location ??
                              "—"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-300">
                          {formatDate(inspection.scheduledAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-300">
                          {formatTime(inspection.scheduledAt)}
                          <span className="ml-1 text-[10px] text-zinc-600">
                            ({inspection.durationMinutes}m)
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-500">
                          <p className="max-w-[140px] truncate">
                            {inspection.clientPhone || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_META[inspection.status].chip}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${STATUS_META[inspection.status].dot}`}
                            />
                            {STATUS_META[inspection.status].label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-500">
                          {formatDate(inspection.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetails(inspection);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#3B82F6]/50 hover:text-white"
                          >
                            <Eye size={13} />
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
                  {filtered.length} inspections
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

      {/* Schedule inspection modal */}
      {scheduleOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            {!confirmSchedule ? (
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      Schedule Inspection
                    </h3>
                    <p className="mt-1 text-sm text-zinc-500">
                      Book a property viewing with a prospective tenant.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => !isSaving && setScheduleOpen(false)}
                    aria-label="Close"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="mt-5 space-y-5">
                  {/* Property */}
                  <div>
                    <p className={labelClass}>
                      Property <span className="text-red-400">*</span>
                    </p>
                    {properties.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs text-zinc-500">
                        You need an active listing before scheduling
                        inspections.{" "}
                        <Link
                          href="/dashboard/agent/properties/new"
                          className="font-semibold text-blue-400"
                        >
                          Add a property
                        </Link>
                      </p>
                    ) : (
                      <div className="grid max-h-44 gap-2 overflow-y-auto sm:grid-cols-2">
                        {properties.map((property) => (
                          <button
                            key={property.id}
                            type="button"
                            onClick={() =>
                              setScheduleForm((f) => ({
                                ...f,
                                propertyId: property.id,
                              }))
                            }
                            className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                              scheduleForm.propertyId === property.id
                                ? "border-[#3B82F6] bg-[#2563EB]/10"
                                : "border-white/10 hover:border-white/20"
                            }`}
                          >
                            <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#0F0F10]">
                              {property.images?.[0] ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={property.images[0]}
                                  alt={property.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <Building2 size={15} className="text-zinc-700" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-white">
                                {property.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-zinc-500">
                                {property.town} · ₦
                                {property.price.toLocaleString()}/yr
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    {formErrors.propertyId && (
                      <p className="mt-1 text-xs text-red-400">
                        {formErrors.propertyId}
                      </p>
                    )}
                  </div>

                  {/* Client */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className={labelClass} style={{ marginBottom: 0 }}>
                        Client <span className="text-red-400">*</span>
                      </p>
                      <div className="flex rounded-lg border border-white/10 p-0.5">
                        {(
                          [
                            { value: "existing", label: "Saved client" },
                            { value: "manual", label: "New contact" },
                          ] as const
                        ).map((mode) => (
                          <button
                            key={mode.value}
                            type="button"
                            onClick={() =>
                              setScheduleForm((f) => ({
                                ...f,
                                clientMode: mode.value,
                              }))
                            }
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                              scheduleForm.clientMode === mode.value
                                ? "bg-[#2563EB] text-white"
                                : "text-zinc-400 hover:text-white"
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {scheduleForm.clientMode === "existing" ? (
                      clients.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs text-zinc-500">
                          No saved clients yet.{" "}
                          <Link
                            href="/dashboard/agent/clients"
                            className="font-semibold text-blue-400"
                          >
                            Add a client
                          </Link>{" "}
                          or use “New contact”.
                        </p>
                      ) : (
                        <select
                          value={scheduleForm.clientId}
                          onChange={(e) =>
                            setScheduleForm((f) => ({
                              ...f,
                              clientId: e.target.value,
                            }))
                          }
                          className={selectClass}
                        >
                          <option value="">Select a client...</option>
                          {clients.map((client) => (
                            <option key={client.id} value={client.id}>
                              {client.fullName} — {client.email}
                            </option>
                          ))}
                        </select>
                      )
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          value={scheduleForm.clientName}
                          onChange={(e) =>
                            setScheduleForm((f) => ({
                              ...f,
                              clientName: e.target.value,
                            }))
                          }
                          placeholder="Full name *"
                          className={inputClass}
                        />
                        <input
                          value={scheduleForm.clientPhone}
                          onChange={(e) =>
                            setScheduleForm((f) => ({
                              ...f,
                              clientPhone: e.target.value,
                            }))
                          }
                          placeholder="Phone"
                          className={inputClass}
                        />
                        <input
                          type="email"
                          value={scheduleForm.clientEmail}
                          onChange={(e) =>
                            setScheduleForm((f) => ({
                              ...f,
                              clientEmail: e.target.value,
                            }))
                          }
                          placeholder="Email"
                          className={inputClass}
                        />
                      </div>
                    )}
                    {(formErrors.clientId ||
                      formErrors.clientName ||
                      formErrors.clientEmail) && (
                      <p className="mt-1 text-xs text-red-400">
                        {formErrors.clientId ??
                          formErrors.clientName ??
                          formErrors.clientEmail}
                      </p>
                    )}
                  </div>

                  {/* Appointment */}
                  <div>
                    <p className={labelClass}>
                      Appointment <span className="text-red-400">*</span>
                    </p>
                    <div className="grid gap-3 sm:grid-cols-4">
                      <div className="sm:col-span-2">
                        <input
                          type="date"
                          value={scheduleForm.date}
                          min={todayKey || undefined}
                          onChange={(e) =>
                            setScheduleForm((f) => ({
                              ...f,
                              date: e.target.value,
                            }))
                          }
                          className={inputClass}
                          aria-label="Inspection date"
                        />
                      </div>
                      <input
                        type="time"
                        value={scheduleForm.time}
                        onChange={(e) =>
                          setScheduleForm((f) => ({
                            ...f,
                            time: e.target.value,
                          }))
                        }
                        className={inputClass}
                        aria-label="Start time"
                      />
                      <select
                        value={scheduleForm.durationMinutes}
                        onChange={(e) =>
                          setScheduleForm((f) => ({
                            ...f,
                            durationMinutes: e.target.value,
                          }))
                        }
                        className={selectClass}
                        aria-label="Duration"
                      >
                        {[30, 45, 60, 90, 120].map((minutes) => (
                          <option key={minutes} value={minutes}>
                            {minutes} min
                          </option>
                        ))}
                      </select>
                    </div>
                    {(formErrors.date ||
                      formErrors.time ||
                      formErrors.durationMinutes) && (
                      <p className="mt-1 text-xs text-red-400">
                        {formErrors.date ??
                          formErrors.time ??
                          formErrors.durationMinutes}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="inspLocation" className={labelClass}>
                        Meeting point / location
                      </label>
                      <input
                        id="inspLocation"
                        value={scheduleForm.location}
                        onChange={(e) =>
                          setScheduleForm((f) => ({
                            ...f,
                            location: e.target.value,
                          }))
                        }
                        placeholder={
                          selectedProperty?.address ??
                          selectedProperty?.town ??
                          "Property address"
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="inspNotes" className={labelClass}>
                        Internal notes (private)
                      </label>
                      <input
                        id="inspNotes"
                        value={scheduleForm.internalNotes}
                        onChange={(e) =>
                          setScheduleForm((f) => ({
                            ...f,
                            internalNotes: e.target.value,
                          }))
                        }
                        placeholder="Only visible to you"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="inspInstructions" className={labelClass}>
                      Instructions for the client
                    </label>
                    <textarea
                      id="inspInstructions"
                      value={scheduleForm.instructions}
                      onChange={(e) =>
                        setScheduleForm((f) => ({
                          ...f,
                          instructions: e.target.value,
                        }))
                      }
                      rows={2}
                      maxLength={2000}
                      placeholder="e.g. Please arrive 10 minutes early, bring a valid ID"
                      className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                    />
                  </div>
                </div>

                {modalError && (
                  <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {modalError}
                  </p>
                )}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setScheduleOpen(false)}
                    disabled={isSaving}
                    className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSchedule()}
                    disabled={isSaving || properties.length === 0}
                    className="h-11 flex-1 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {isSaving ? "Scheduling..." : "Review & schedule"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-lg font-bold text-white">
                  Confirm inspection
                </h3>
                <div className="mt-4 space-y-3 rounded-xl border border-white/5 bg-black/30 p-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">Property</span>
                    <span className="text-right font-medium text-white">
                      {selectedProperty?.title ?? scheduleForm.propertyId}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">Client</span>
                    <span className="text-right font-medium text-white">
                      {scheduleForm.clientMode === "existing"
                        ? selectedScheduleClient?.fullName ??
                          scheduleForm.clientId
                        : scheduleForm.clientName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">Date & time</span>
                    <span className="text-right font-medium text-white">
                      {formatDateTime(
                        combineDateTime(scheduleForm.date, scheduleForm.time)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">Duration</span>
                    <span className="font-medium text-white">
                      {scheduleForm.durationMinutes} minutes
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-zinc-500">
                  Conflicting time slots with your other pending or confirmed
                  inspections will be rejected by the server.
                </p>

                {modalError && (
                  <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {modalError}
                  </p>
                )}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmSchedule(false)}
                    disabled={isSaving}
                    className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSchedule()}
                    disabled={isSaving}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    {isSaving && <Loader2 size={15} className="animate-spin" />}
                    {isSaving ? "Scheduling..." : "Confirm & schedule"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Inspection details drawer */}
      {selected && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close inspection details"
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
                    <h2 className="truncate text-lg font-bold text-white">
                      {selected.clientName}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {selected.propertyDetails?.title ?? "Property"} ·{" "}
                      {formatDateTime(selected.scheduledAt)}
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
                  {notice && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                      {notice}
                    </div>
                  )}

                  {/* Actions */}
                  {["PENDING", "CONFIRMED"].includes(selected.status) && (
                    <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#0F0F10] p-4">
                      {selected.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={detailBusy}
                          onClick={() =>
                            void runDetailAction(
                              () =>
                                updateInspectionStatus(selected.id, "CONFIRM"),
                              "Inspection confirmed."
                            )
                          }
                          className="flex items-center gap-1.5 rounded-lg border border-blue-500/30 px-3.5 py-2 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/10 disabled:opacity-50"
                        >
                          <Check size={13} />
                          Confirm
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={detailBusy}
                        onClick={() => setRescheduleOpen(true)}
                        className="flex items-center gap-1.5 rounded-lg border border-violet-500/30 px-3.5 py-2 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/10 disabled:opacity-50"
                      >
                        <RotateCcw size={13} />
                        Reschedule
                      </button>
                      <button
                        type="button"
                        disabled={detailBusy}
                        onClick={() => setCompleteOpen(true)}
                        className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/10 disabled:opacity-50"
                      >
                        <CheckCircle2 size={13} />
                        Complete
                      </button>
                      <button
                        type="button"
                        disabled={detailBusy}
                        onClick={() =>
                          void runDetailAction(
                            () =>
                              updateInspectionStatus(
                                selected.id,
                                "NO_SHOW"
                              ),
                            "Marked as no-show."
                          )
                        }
                        className="flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3.5 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
                      >
                        <UserX size={13} />
                        No-show
                      </button>
                      <button
                        type="button"
                        disabled={detailBusy}
                        onClick={() => setCancelOpen(true)}
                        className="flex items-center gap-1.5 rounded-lg border border-zinc-500/30 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-500/10 disabled:opacity-50"
                      >
                        <X size={13} />
                        Cancel
                      </button>
                    </div>
                  )}

                  {/* Client */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <UserRound size={15} className="text-[#60A5FA]" />
                      Client details
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                      <Field label="Name" value={selected.clientName} />
                      <Field
                        label="Phone"
                        value={
                          selected.clientPhone ? (
                            <span className="flex items-center gap-1.5">
                              <Phone size={11} className="text-zinc-600" />
                              {selected.clientPhone}
                            </span>
                          ) : undefined
                        }
                      />
                      <Field
                        label="Email"
                        value={
                          selected.clientEmail ? (
                            <span className="flex items-center gap-1.5">
                              <Mail size={11} className="text-zinc-600" />
                              {selected.clientEmail}
                            </span>
                          ) : undefined
                        }
                      />
                    </div>
                  </section>

                  {/* Property */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <Building2 size={15} className="text-[#60A5FA]" />
                      Property
                    </h3>
                    <div className="flex items-start gap-4">
                      {selected.propertyDetails?.images?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selected.propertyDetails.images[0]}
                          alt={selected.propertyDetails.title}
                          className="h-20 w-28 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/10">
                          <Building2 size={22} className="text-zinc-700" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white">
                          {selected.propertyDetails?.title ?? "Property"}
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
                          <Field
                            label="Location"
                            value={
                              [
                                selected.propertyDetails?.town,
                                selected.propertyDetails?.address,
                              ]
                                .filter(Boolean)
                                .join(", ") || undefined
                            }
                          />
                          <Field
                            label="Type"
                            value={selected.propertyDetails?.type}
                          />
                          <Field
                            label="Rent"
                            value={
                              selected.propertyDetails?.price
                                ? `₦${selected.propertyDetails.price.toLocaleString()}/yr`
                                : undefined
                            }
                          />
                          <Field
                            label="Meeting point"
                            value={selected.location}
                          />
                        </div>
                        {selected.propertyDetails?.slug && (
                          <Link
                            href={`/properties/${selected.propertyDetails.slug}`}
                            target="_blank"
                            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
                          >
                            View public listing
                            <ExternalLink size={11} />
                          </Link>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Appointment */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <CalendarClock size={15} className="text-[#60A5FA]" />
                      Appointment
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                      <Field
                        label="Date"
                        value={formatDate(selected.scheduledAt)}
                      />
                      <Field
                        label="Time"
                        value={formatTime(selected.scheduledAt)}
                      />
                      <Field
                        label="Duration"
                        value={`${selected.durationMinutes} minutes`}
                      />
                      <Field
                        label="Created"
                        value={formatDateTime(selected.createdAt)}
                      />
                      <Field
                        label="Last updated"
                        value={formatDateTime(selected.updatedAt)}
                      />
                    </div>
                    {selected.instructions && (
                      <div className="mt-4 border-t border-white/5 pt-4">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                          Client instructions
                        </p>
                        <p className="mt-1 text-sm leading-6 text-zinc-300">
                          {selected.instructions}
                        </p>
                      </div>
                    )}
                  </section>

                  {/* Outcome */}
                  {selected.status === "COMPLETED" && (
                    <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                        <ThumbsUp size={15} className="text-emerald-400" />
                        Outcome
                      </h3>
                      {selected.outcome ? (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                          <Field
                            label="Interest level"
                            value={selected.outcome.interestLevel}
                          />
                          <Field
                            label="Wants to proceed"
                            value={
                              selected.outcome.wantsToProceed === undefined
                                ? undefined
                                : selected.outcome.wantsToProceed
                                  ? "Yes"
                                  : "No"
                            }
                          />
                          <Field
                            label="Follow-up"
                            value={
                              selected.outcome.followUpRequired
                                ? selected.outcome.followUpAt
                                  ? `Required · ${formatDate(selected.outcome.followUpAt)}`
                                  : "Required"
                                : "Not required"
                            }
                          />
                          {selected.outcome.clientFeedback && (
                            <div className="col-span-2 sm:col-span-3">
                              <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                                Client feedback
                              </p>
                              <p className="mt-1 text-sm leading-6 text-zinc-300">
                                {selected.outcome.clientFeedback}
                              </p>
                            </div>
                          )}
                          {selected.outcome.notes && (
                            <div className="col-span-2 sm:col-span-3">
                              <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                                Private notes
                              </p>
                              <p className="mt-1 text-sm leading-6 text-zinc-300">
                                {selected.outcome.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-600">
                          No outcome recorded yet.
                        </p>
                      )}
                    </section>
                  )}

                  {/* Internal notes */}
                  {["PENDING", "CONFIRMED", "COMPLETED"].includes(
                    selected.status
                  ) && (
                    <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                      <h3 className="mb-3 text-sm font-semibold text-white">
                        Internal notes
                      </h3>
                      <textarea
                        value={internalNotesDraft}
                        onChange={(e) => {
                          setInternalNotesDraft(e.target.value);
                          setNotesDirty(true);
                        }}
                        rows={2}
                        maxLength={3000}
                        placeholder="Private notes — not visible to the client..."
                        className="h-auto w-full rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                      />
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          disabled={!notesDirty || detailBusy}
                          onClick={() =>
                            void runDetailAction(
                              () =>
                                updateInspectionDetails(selected.id, {
                                  internalNotes: internalNotesDraft.trim(),
                                }),
                              "Notes saved."
                            ).then(() => setNotesDirty(false))
                          }
                          className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Save notes
                        </button>
                      </div>
                    </section>
                  )}

                  {/* History */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <History size={15} className="text-[#60A5FA]" />
                      Activity history
                    </h3>
                    <ol className="relative space-y-4 border-l border-white/10 pl-5">
                      {[...selected.history].reverse().map((entry, index) => (
                        <li key={index} className="relative">
                          <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#080808] bg-[#3B82F6]" />
                          <p className="text-sm font-medium text-white">
                            {HISTORY_LABELS[entry.action] ?? entry.action}
                          </p>
                          {entry.reason && (
                            <p className="mt-0.5 text-xs text-zinc-500">
                              {entry.reason}
                            </p>
                          )}
                          {(entry.previousScheduledAt ||
                            entry.newScheduledAt) && (
                            <p className="mt-0.5 text-[11px] text-zinc-600">
                              {entry.previousScheduledAt &&
                                `${formatDateTime(entry.previousScheduledAt)} → `}
                              {entry.newScheduledAt &&
                                formatDateTime(entry.newScheduledAt)}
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

      {/* Cancel inspection modal */}
      {cancelOpen && selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
              <CircleSlash size={22} className="text-red-400" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-white">
              Cancel inspection?
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-zinc-400">
              This cancels the viewing with{" "}
              <span className="font-semibold text-white">
                {selected.clientName}
              </span>{" "}
              on {formatDateTime(selected.scheduledAt)}.
            </p>
            <div className="mt-4">
              <label
                htmlFor="cancelReason"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Reason (optional)
              </label>
              <textarea
                id="cancelReason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="e.g. Client requested a different date"
                className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-red-500/60 focus:ring-4 focus:ring-red-500/10"
              />
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                disabled={detailBusy}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Keep inspection
              </button>
              <button
                type="button"
                disabled={detailBusy}
                onClick={() =>
                  void runDetailAction(
                    () =>
                      updateInspectionStatus(
                        selected.id,
                        "CANCEL",
                        cancelReason.trim() || undefined
                      ),
                    "Inspection cancelled.",
                    () => setCancelOpen(false)
                  )
                }
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
              >
                {detailBusy && <Loader2 size={15} className="animate-spin" />}
                Cancel inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule modal */}
      {rescheduleOpen && selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Reschedule inspection</h3>
            <p className="mt-1 text-sm text-zinc-500">
              Current: {formatDateTime(selected.scheduledAt)} with{" "}
              {selected.clientName}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reschedDate" className={labelClass}>
                  New date
                </label>
                <input
                  id="reschedDate"
                  type="date"
                  min={todayKey || undefined}
                  value={rescheduleForm.date}
                  onChange={(e) =>
                    setRescheduleForm((f) => ({
                      ...f,
                      date: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="reschedTime" className={labelClass}>
                  New time
                </label>
                <input
                  id="reschedTime"
                  type="time"
                  value={rescheduleForm.time}
                  onChange={(e) =>
                    setRescheduleForm((f) => ({ ...f, time: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div className="mt-4">
              <label htmlFor="reschedReason" className={labelClass}>
                Reason <span className="text-red-400">*</span>
              </label>
              <textarea
                id="reschedReason"
                value={rescheduleForm.reason}
                onChange={(e) =>
                  setRescheduleForm((f) => ({ ...f, reason: e.target.value }))
                }
                rows={2}
                minLength={3}
                maxLength={500}
                placeholder="e.g. Client requested a later time"
                className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
              />
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setRescheduleOpen(false)}
                disabled={detailBusy}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={
                  detailBusy ||
                  !rescheduleForm.date ||
                  rescheduleForm.reason.trim().length < 3
                }
                onClick={() => void handleReschedule()}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {detailBusy && <Loader2 size={15} className="animate-spin" />}
                Confirm reschedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete inspection modal */}
      {completeOpen && selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">
              Complete inspection
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              Record the outcome of the viewing with {selected.clientName}.
            </p>
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Client interest</label>
                  <select
                    value={outcomeForm.interestLevel}
                    onChange={(e) =>
                      setOutcomeForm((f) => ({
                        ...f,
                        interestLevel: e.target.value as InterestLevel | "",
                      }))
                    }
                    className={selectClass}
                  >
                    <option value="">Not recorded</option>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="VERY_HIGH">Very high</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Wants to proceed?</label>
                  <select
                    value={outcomeForm.wantsToProceed}
                    onChange={(e) =>
                      setOutcomeForm((f) => ({
                        ...f,
                        wantsToProceed: e.target.value as "" | "yes" | "no",
                      }))
                    }
                    className={selectClass}
                  >
                    <option value="">Not recorded</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelClass}>Client feedback</label>
                <textarea
                  value={outcomeForm.clientFeedback}
                  onChange={(e) =>
                    setOutcomeForm((f) => ({
                      ...f,
                      clientFeedback: e.target.value,
                    }))
                  }
                  rows={2}
                  maxLength={2000}
                  placeholder="What did the client think of the property?"
                  className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={outcomeForm.followUpRequired}
                  onChange={(e) =>
                    setOutcomeForm((f) => ({
                      ...f,
                      followUpRequired: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-[#262626] bg-[#0F0F10] accent-[#2563EB]"
                />
                Follow-up required
              </label>
              {outcomeForm.followUpRequired && (
                <div>
                  <label htmlFor="followUpDate" className={labelClass}>
                    Follow-up date
                  </label>
                  <input
                    id="followUpDate"
                    type="date"
                    value={outcomeForm.followUpAt}
                    onChange={(e) =>
                      setOutcomeForm((f) => ({
                        ...f,
                        followUpAt: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              )}
              <div>
                <label className={labelClass}>
                  Private agent notes
                </label>
                <textarea
                  value={outcomeForm.notes}
                  onChange={(e) =>
                    setOutcomeForm((f) => ({ ...f, notes: e.target.value }))
                  }
                  rows={2}
                  maxLength={3000}
                  placeholder="Internal notes about this viewing..."
                  className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setCompleteOpen(false)}
                disabled={detailBusy}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={detailBusy}
                onClick={() => void handleComplete()}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
              >
                {detailBusy && <Loader2 size={15} className="animate-spin" />}
                Mark completed
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
