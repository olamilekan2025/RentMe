"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Eye,
  FileSearch,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import {
  addClientInteraction,
  createClient,
  getClient,
  listClients,
  updateClient,
  CLIENT_STATUSES,
  type Client,
  type ClientDetail,
  type ClientInteractionType,
  type ClientStatus,
} from "@/lib/clients";
import { ApiError } from "@/lib/api";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const labelClass = "mb-1.5 block text-xs font-medium text-zinc-300";
const selectClass = `${inputClass} appearance-none pr-8`;

type SortMode = "newest" | "oldest" | "name";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
];

const PROPERTY_TYPES = [
  "Self Contain",
  "Mini Flat",
  "Flat",
  "Duplex",
  "Detached House",
];

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const INTERACTION_TYPES: {
  value: ClientInteractionType;
  label: string;
}[] = [
  { value: "CALL", label: "Phone call" },
  { value: "MEETING", label: "Meeting / viewing" },
  { value: "NOTE", label: "Note" },
];

function formatBudget(client: Client): string {
  const { minBudget, maxBudget } = client;
  if (minBudget == null && maxBudget == null) return "—";
  const format = (value: number) => `₦${value.toLocaleString()}`;
  if (minBudget != null && maxBudget != null)
    return `${format(minBudget)} – ${format(maxBudget)}`;
  if (minBudget != null) return `From ${format(minBudget)}`;
  return `Up to ${format(maxBudget as number)}`;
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
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isOverdue(value: string | undefined, now: number) {
  if (!value || now === 0) return false;
  return new Date(value).getTime() < now - 24 * 60 * 60 * 1000;
}

function isUpcoming(value: string | undefined, now: number) {
  if (!value || now === 0) return false;
  const time = new Date(value).getTime();
  return (
    time >= now - 24 * 60 * 60 * 1000 &&
    time <= now + 7 * 24 * 60 * 60 * 1000
  );
}

function initialsOf(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "C"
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

const emptyForm = {
  fullName: "",
  email: "",
  phone: "",
  preferredType: "",
  preferredLocation: "",
  minBudget: "",
  maxBudget: "",
  bedrooms: "",
  requirements: "",
  notes: "",
};

export default function AgentClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ClientStatus>("ALL");
  const [locationFilter, setLocationFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ClientDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [statusDraft, setStatusDraft] = useState<ClientStatus>("NEW");
  const [notesDraft, setNotesDraft] = useState("");
  const [notesDirty, setNotesDirty] = useState(false);
  const [detailBusy, setDetailBusy] = useState(false);

  const [interactionType, setInteractionType] =
    useState<ClientInteractionType>("NOTE");
  const [interactionNote, setInteractionNote] = useState("");
  const [nextFollowUp, setNextFollowUp] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      setClients(await listClients());
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load your clients."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(
    () => ({
      total: clients.length,
      active: clients.filter((c) => c.status === "ACTIVE").length,
      new: clients.filter((c) => c.status === "NEW").length,
      converted: clients.filter((c) => c.status === "CONVERTED").length,
      inactive: clients.filter((c) => c.status === "INACTIVE").length,
      overdue: clients.filter((c) => isOverdue(c.nextFollowUpAt, now)).length,
      upcoming: clients.filter((c) => isUpcoming(c.nextFollowUpAt, now))
        .length,
    }),
    [clients, now]
  );

  const locations = useMemo(
    () =>
      Array.from(
        new Set(
          clients
            .map((c) => c.preferredLocation)
            .filter((v): v is string => Boolean(v))
        )
      ).sort(),
    [clients]
  );

  const preferredTypes = useMemo(
    () =>
      Array.from(
        new Set(
          clients
            .map((c) => c.preferredType)
            .filter((v): v is string => Boolean(v))
        )
      ).sort(),
    [clients]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = clients.filter((client) => {
      if (statusFilter !== "ALL" && client.status !== statusFilter) return false;
      if (locationFilter !== "ALL" && client.preferredLocation !== locationFilter)
        return false;
      if (typeFilter !== "ALL" && client.preferredType !== typeFilter)
        return false;

      if (query) {
        const haystack = [client.fullName, client.email, client.phone ?? ""]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortMode === "name") return a.fullName.localeCompare(b.fullName);
      const diff =
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sortMode === "oldest" ? diff : -diff;
    });

    return result;
  }, [clients, search, statusFilter, locationFilter, typeFilter, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, locationFilter, typeFilter, sortMode, pageSize]);

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "ALL" ||
    locationFilter !== "ALL" ||
    typeFilter !== "ALL" ||
    sortMode !== "newest";

  function resetFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setLocationFilter("ALL");
    setTypeFilter("ALL");
    setSortMode("newest");
  }

  function openAddModal() {
    setForm(emptyForm);
    setFormErrors({});
    setModalError("");
    setAddOpen(true);
  }

  function validateForm(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (form.fullName.trim().length < 2)
      errors.fullName = "Enter the client's full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      errors.email = "Enter a valid email address.";

    const min = form.minBudget.trim() ? Number(form.minBudget) : undefined;
    const max = form.maxBudget.trim() ? Number(form.maxBudget) : undefined;
    if (form.minBudget.trim() && (!Number.isFinite(min) || (min ?? 0) < 0))
      errors.minBudget = "Enter a valid minimum budget.";
    if (form.maxBudget.trim() && (!Number.isFinite(max) || (max ?? 0) < 0))
      errors.maxBudget = "Enter a valid maximum budget.";
    if (min != null && max != null && max < min)
      errors.maxBudget = "Max budget cannot be less than min budget.";
    if (
      form.bedrooms.trim() &&
      (!Number.isInteger(Number(form.bedrooms)) ||
        Number(form.bedrooms) < 0 ||
        Number(form.bedrooms) > 30)
    )
      errors.bedrooms = "Enter a valid number of bedrooms.";

    return errors;
  }

  async function handleCreateClient() {
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSaving(true);
    setModalError("");
    setFormErrors({});

    try {
      const client = await createClient({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        preferredType: form.preferredType || undefined,
        preferredLocation: form.preferredLocation.trim() || undefined,
        minBudget: form.minBudget.trim()
          ? Number(form.minBudget)
          : undefined,
        maxBudget: form.maxBudget.trim()
          ? Number(form.maxBudget)
          : undefined,
        bedrooms: form.bedrooms.trim() ? Number(form.bedrooms) : undefined,
        requirements: form.requirements.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });

      setClients((current) => [client, ...current]);
      setNotice(`Client "${client.fullName}" added successfully.`);
      setAddOpen(false);
    } catch (error) {
      setModalError(
        error instanceof ApiError
          ? error.message
          : "Unable to add this client."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setDetailError("");

    try {
      const result = await getClient(id);
      setDetail(result);
      setStatusDraft(result.client.status);
      setNotesDraft(result.client.notes ?? "");
      setNotesDirty(false);
    } catch (error) {
      setDetail(null);
      setDetailError(
        error instanceof ApiError ? error.message : "Unable to load client."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [selectedId]);

  function applyClient(updated: Client) {
    setClients((current) =>
      current.map((client) =>
        client.id === updated.id ? updated : client
      )
    );
    setDetail((current) =>
      current ? { ...current, client: updated } : current
    );
  }

  async function handleSaveStatus() {
    if (!detail) return;
    setDetailBusy(true);
    setDetailError("");

    try {
      const patch: Parameters<typeof updateClient>[1] = {};
      if (statusDraft !== detail.client.status) patch.status = statusDraft;
      if (notesDirty) patch.notes = notesDraft.trim() || "";

      if (Object.keys(patch).length === 0) return;

      const updated = await updateClient(detail.client.id, patch);
      applyClient(updated);
      setNotesDirty(false);
      setNotice("Client updated successfully.");
    } catch (error) {
      setDetailError(
        error instanceof ApiError ? error.message : "Unable to update client."
      );
    } finally {
      setDetailBusy(false);
    }
  }

  async function handleAddInteraction() {
    if (!detail || interactionNote.trim().length < 2) return;

    setDetailBusy(true);
    setDetailError("");

    try {
      const updated = await addClientInteraction(detail.client.id, {
        type: interactionType,
        note: interactionNote.trim(),
        nextFollowUpAt: nextFollowUp
          ? new Date(`${nextFollowUp}T09:00:00`).toISOString()
          : null,
      });

      applyClient(updated);
      setInteractionNote("");
      setNextFollowUp("");
      setNotice("Interaction recorded.");
    } catch (error) {
      setDetailError(
        error instanceof ApiError
          ? error.message
          : "Unable to record the interaction."
      );
    } finally {
      setDetailBusy(false);
    }
  }

  function pageNumbers(): (number | "ellipsis")[] {
    const pages: (number | "ellipsis")[] = [];
    if (totalPages <= 7) {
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

  const client = detail?.client;

  return (
    <DashboardShell
      title="My Clients"
      description="Manage prospective tenants, communicate with clients and track their property search progress."
      role="AGENT"
    >
      <div className="space-y-6">
        {/* Header actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {(stats.overdue > 0 || stats.upcoming > 0) && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
                stats.overdue > 0
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  : "border-blue-500/30 bg-blue-500/10 text-blue-300"
              }`}
            >
              {stats.overdue > 0 ? (
                <AlertTriangle size={14} />
              ) : (
                <CalendarClock size={14} />
              )}
              {stats.overdue > 0
                ? `${stats.overdue} follow-up${stats.overdue === 1 ? "" : "s"} overdue`
                : `${stats.upcoming} follow-up${stats.upcoming === 1 ? "" : "s"} due this week`}
            </div>
          )}
          <div className="ml-auto">
            <button
              type="button"
              onClick={openAddModal}
              className="flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              <Plus size={16} />
              Add Client
            </button>
          </div>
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
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-[92px]" />
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            <StatCard
              label="Total Clients"
              value={stats.total}
              icon={Users}
              accent="bg-blue-500/10 text-blue-400"
            />
            <StatCard
              label="Active Clients"
              value={stats.active}
              icon={UserCheck}
              accent="bg-emerald-500/10 text-emerald-400"
            />
            <StatCard
              label="New Clients"
              value={stats.new}
              icon={UserPlus}
              accent="bg-sky-500/10 text-sky-400"
            />
            <StatCard
              label="Converted Clients"
              value={stats.converted}
              icon={CheckCircle2}
              accent="bg-violet-500/10 text-violet-400"
            />
            <StatCard
              label="Inactive Clients"
              value={stats.inactive}
              icon={CircleUserRound}
              accent="bg-zinc-500/10 text-zinc-400"
            />
          </section>
        )}

        {/* Filters */}
        <section className={`${cardClass} p-4 sm:p-5`}>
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
                placeholder="Search name, email or phone..."
                className={`${inputClass} pl-9`}
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as "ALL" | ClientStatus)
                }
                className={selectClass}
                aria-label="Filter by client status"
              >
                <option value="ALL">All statuses</option>
                {CLIENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <select
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
                className={selectClass}
                aria-label="Filter by preferred location"
              >
                <option value="ALL">All locations</option>
                {locations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className={selectClass}
                aria-label="Filter by preferred property type"
              >
                <option value="ALL">All property types</option>
                {preferredTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <select
                value={sortMode}
                onChange={(event) => setSortMode(event.target.value as SortMode)}
                className={selectClass}
                aria-label="Sort clients"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <select
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                  className={selectClass}
                  aria-label="Rows per page"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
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
        </section>

        {/* Table */}
        <section className={`${cardClass} overflow-hidden`}>
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-16" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
                <FileSearch size={26} className="text-zinc-600" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                {clients.length === 0
                  ? "No clients yet"
                  : "No clients match your filters"}
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
                {clients.length === 0
                  ? "Add your first client to start tracking prospective tenants."
                  : "Try adjusting your search or filters."}
              </p>
              {clients.length === 0 && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-5 flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  <Plus size={14} />
                  Add Client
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
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Preferences</th>
                      <th className="px-4 py-3">Budget</th>
                      <th className="px-4 py-3">Added</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last interaction</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginated.map((clientItem) => (
                      <tr
                        key={clientItem.id}
                        className="cursor-pointer transition hover:bg-white/[0.02]"
                        onClick={() => setSelectedId(clientItem.id)}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-xs font-bold text-blue-400">
                              {initialsOf(clientItem.fullName)}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[180px] truncate font-medium text-white">
                                {clientItem.fullName}
                              </p>
                              {clientItem.nextFollowUpAt && (
                                <p
                                  className={`mt-0.5 flex items-center gap-1 text-[11px] ${
                                    isOverdue(clientItem.nextFollowUpAt, now)
                                      ? "text-amber-400"
                                      : "text-zinc-600"
                                  }`}
                                >
                                  <CalendarClock size={10} />
                                  Follow-up {formatDate(clientItem.nextFollowUpAt)}
                                  {isOverdue(clientItem.nextFollowUpAt, now)
                                    ? " (overdue)"
                                    : ""}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="max-w-[180px] truncate text-xs text-zinc-400">
                            {clientItem.email}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-600">
                            {clientItem.phone || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-400">
                          <p>{clientItem.preferredType || "Any type"}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-600">
                            {clientItem.preferredLocation || "Any location"}
                            {clientItem.bedrooms != null
                              ? ` · ${clientItem.bedrooms} bed`
                              : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-300">
                          {formatBudget(clientItem)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-400">
                          {formatDate(clientItem.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill status={clientItem.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-400">
                          {formatDate(
                            clientItem.lastInteractionAt ?? clientItem.createdAt
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedId(clientItem.id);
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
                  {filtered.length} clients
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
                      <span key={`e-${index}`} className="px-1 text-xs text-zinc-600">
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

      {/* Add client modal */}
      {addOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Add Client</h3>
                <p className="mt-1 text-sm text-zinc-500">
                  Save a prospective tenant's details and preferences.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSaving && setAddOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="clientName" className={labelClass}>
                  Full name <span className="text-red-400">*</span>
                </label>
                <input
                  id="clientName"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, fullName: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="e.g. Adaeze Okafor"
                />
                {formErrors.fullName && (
                  <p className="mt-1 text-xs text-red-400">
                    {formErrors.fullName}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="clientEmail" className={labelClass}>
                  Email address <span className="text-red-400">*</span>
                </label>
                <input
                  id="clientEmail"
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, email: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="client@example.com"
                />
                {formErrors.email && (
                  <p className="mt-1 text-xs text-red-400">
                    {formErrors.email}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="clientPhone" className={labelClass}>
                  Phone number
                </label>
                <input
                  id="clientPhone"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="e.g. 0803 000 0000"
                />
              </div>
              <div>
                <label htmlFor="clientLocation" className={labelClass}>
                  Preferred town / location
                </label>
                <input
                  id="clientLocation"
                  value={form.preferredLocation}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, preferredLocation: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="e.g. Osogbo"
                />
              </div>
              <div>
                <label htmlFor="clientType" className={labelClass}>
                  Preferred property type
                </label>
                <select
                  id="clientType"
                  value={form.preferredType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, preferredType: e.target.value }))
                  }
                  className={selectClass}
                >
                  <option value="">Any type</option>
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="clientBedrooms" className={labelClass}>
                  Preferred bedrooms
                </label>
                <input
                  id="clientBedrooms"
                  type="number"
                  min="0"
                  max="30"
                  value={form.bedrooms}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, bedrooms: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="e.g. 2"
                />
                {formErrors.bedrooms && (
                  <p className="mt-1 text-xs text-red-400">
                    {formErrors.bedrooms}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="clientMinBudget" className={labelClass}>
                  Minimum budget (₦/yr)
                </label>
                <input
                  id="clientMinBudget"
                  type="number"
                  min="0"
                  value={form.minBudget}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, minBudget: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="e.g. 300000"
                />
                {formErrors.minBudget && (
                  <p className="mt-1 text-xs text-red-400">
                    {formErrors.minBudget}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="clientMaxBudget" className={labelClass}>
                  Maximum budget (₦/yr)
                </label>
                <input
                  id="clientMaxBudget"
                  type="number"
                  min="0"
                  value={form.maxBudget}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, maxBudget: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="e.g. 800000"
                />
                {formErrors.maxBudget && (
                  <p className="mt-1 text-xs text-red-400">
                    {formErrors.maxBudget}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="clientRequirements" className={labelClass}>
                  Additional requirements
                </label>
                <textarea
                  id="clientRequirements"
                  value={form.requirements}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, requirements: e.target.value }))
                  }
                  rows={2}
                  maxLength={2000}
                  className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                  placeholder="e.g. Must have constant water, secure estate, parking"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="clientNotes" className={labelClass}>
                  Internal notes
                </label>
                <textarea
                  id="clientNotes"
                  value={form.notes}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, notes: e.target.value }))
                  }
                  rows={2}
                  maxLength={3000}
                  className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                  placeholder="Private notes only you can see..."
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
                onClick={() => setAddOpen(false)}
                disabled={isSaving}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleCreateClient()}
                disabled={isSaving}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {isSaving && <Loader2 size={15} className="animate-spin" />}
                {isSaving ? "Adding..." : "Add Client"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Client details drawer */}
      {selectedId && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close client details"
            onClick={() => setSelectedId(null)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l border-white/10 bg-[#080808] shadow-2xl">
            {detailLoading || !client ? (
              <div className="flex flex-1 items-center justify-center">
                {detailLoading ? (
                  <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
                ) : (
                  <div className="px-6 text-center">
                    <p className="text-sm text-red-300">
                      {detailError || "Client not found."}
                    </p>
                    <button
                      type="button"
                      onClick={() => selectedId && void loadDetail(selectedId)}
                      className="mt-3 text-xs font-semibold text-blue-400 underline"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/20 text-sm font-bold text-blue-400">
                      {initialsOf(client.fullName)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-white">
                        {client.fullName}
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        {client.email}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <StatusPill status={client.status} />
                        {client.nextFollowUpAt && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              isOverdue(client.nextFollowUpAt, now)
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                                : "border-blue-500/30 bg-blue-500/10 text-blue-300"
                            }`}
                          >
                            <CalendarClock size={10} />
                            Follow-up {formatDate(client.nextFollowUpAt)}
                            {isOverdue(client.nextFollowUpAt, now)
                              ? " · overdue"
                              : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Close"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Body */}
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

                  {/* Contact */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 text-sm font-semibold text-white">
                      Contact information
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                      <div className="flex items-center gap-2 text-sm text-zinc-300">
                        <Mail size={14} className="shrink-0 text-zinc-600" />
                        <span className="truncate">{client.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-zinc-300">
                        <Phone size={14} className="shrink-0 text-zinc-600" />
                        <span>{client.phone || "—"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-zinc-300">
                        <MapPin size={14} className="shrink-0 text-zinc-600" />
                        <span>{client.preferredLocation || "Any location"}</span>
                      </div>
                    </div>
                  </section>

                  {/* Preferences */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 text-sm font-semibold text-white">
                      Property preferences
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                          Property type
                        </p>
                        <p className="mt-1 text-sm text-zinc-200">
                          {client.preferredType || "Any"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                          Bedrooms
                        </p>
                        <p className="mt-1 text-sm text-zinc-200">
                          {client.bedrooms ?? "Any"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                          Budget (₦/yr)
                        </p>
                        <p className="mt-1 text-sm text-zinc-200">
                          {formatBudget(client)}
                        </p>
                      </div>
                    </div>
                    {client.requirements && (
                      <div className="mt-4 border-t border-white/5 pt-4">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                          Requirements
                        </p>
                        <p className="mt-1 text-sm leading-6 text-zinc-300">
                          {client.requirements}
                        </p>
                      </div>
                    )}
                  </section>

                  {/* Status & notes */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 text-sm font-semibold text-white">
                      Status & notes
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="clientStatus"
                          className="mb-1.5 block text-xs font-medium text-zinc-300"
                        >
                          Client status
                        </label>
                        <select
                          id="clientStatus"
                          value={statusDraft}
                          onChange={(e) =>
                            setStatusDraft(e.target.value as ClientStatus)
                          }
                          className={selectClass}
                        >
                          {CLIENT_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="clientNextFollowUp"
                          className="mb-1.5 block text-xs font-medium text-zinc-300"
                        >
                          Next follow-up date
                        </label>
                        <input
                          id="clientNextFollowUp"
                          type="date"
                          value={
                            client.nextFollowUpAt
                              ? client.nextFollowUpAt.slice(0, 10)
                              : ""
                          }
                          onChange={(e) => {
                            void (async () => {
                              setDetailBusy(true);
                              try {
                                const updated = await updateClient(client.id, {
                                  nextFollowUpAt: e.target.value
                                    ? new Date(
                                        `${e.target.value}T09:00:00`
                                      ).toISOString()
                                    : null,
                                });
                                applyClient(updated);
                              } catch (error) {
                                setDetailError(
                                  error instanceof ApiError
                                    ? error.message
                                    : "Unable to update follow-up date."
                                );
                              } finally {
                                setDetailBusy(false);
                              }
                            })();
                          }}
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <label
                        htmlFor="clientInternalNotes"
                        className="mb-1.5 block text-xs font-medium text-zinc-300"
                      >
                        Internal notes
                      </label>
                      <textarea
                        id="clientInternalNotes"
                        value={notesDraft}
                        onChange={(e) => {
                          setNotesDraft(e.target.value);
                          setNotesDirty(true);
                        }}
                        rows={3}
                        maxLength={3000}
                        className="h-auto w-full rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                        placeholder="Private notes about this client..."
                      />
                    </div>
                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() => void handleSaveStatus()}
                        disabled={
                          detailBusy ||
                          (statusDraft === client.status && !notesDirty)
                        }
                        className="flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {detailBusy && (
                          <Loader2 size={13} className="animate-spin" />
                        )}
                        Save changes
                      </button>
                    </div>
                  </section>

                  {/* Associated enquiries */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <div className="mb-4 flex items-center gap-2">
                      <MessageSquare size={15} className="text-[#60A5FA]" />
                      <h3 className="text-sm font-semibold text-white">
                        Related enquiries
                      </h3>
                      <span className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-zinc-400">
                        {detail?.enquiries.length ?? 0}
                      </span>
                    </div>
                    {!detail?.enquiries.length ? (
                      <p className="text-xs text-zinc-600">
                        No enquiries from this client yet.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {detail.enquiries.map((enquiry) => (
                          <li
                            key={enquiry.id}
                            className="rounded-xl border border-white/5 bg-black/30 px-4 py-3"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <p className="truncate text-xs font-semibold text-white">
                                {enquiry.property?.title ?? "Property enquiry"}
                              </p>
                              <StatusPill status={enquiry.status} />
                            </div>
                            <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-zinc-500">
                              {enquiry.message}
                            </p>
                            <p className="mt-1 text-[11px] text-zinc-600">
                              {formatDateTime(enquiry.createdAt)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* Interactions */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 text-sm font-semibold text-white">
                      Follow-ups & interactions
                    </h3>

                    {/* Add interaction */}
                    <div className="mb-5 space-y-3 rounded-xl border border-white/5 bg-black/30 p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <select
                          value={interactionType}
                          onChange={(e) =>
                            setInteractionType(
                              e.target.value as ClientInteractionType
                            )
                          }
                          className={selectClass}
                          aria-label="Interaction type"
                        >
                          {INTERACTION_TYPES.map((type) => (
                            <option key={type.value} value={type.value}>
                              {type.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="date"
                          value={nextFollowUp}
                          onChange={(e) => setNextFollowUp(e.target.value)}
                          className={inputClass}
                          aria-label="Next follow-up date"
                        />
                      </div>
                      <textarea
                        value={interactionNote}
                        onChange={(e) => setInteractionNote(e.target.value)}
                        rows={2}
                        maxLength={2000}
                        placeholder="What happened? e.g. Discussed 2-bedroom flat in Osogbo, budget ₦500k..."
                        className="h-auto w-full rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => void handleAddInteraction()}
                          disabled={
                            detailBusy || interactionNote.trim().length < 2
                          }
                          className="flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {detailBusy && (
                            <Loader2 size={13} className="animate-spin" />
                          )}
                          Record interaction
                        </button>
                      </div>
                    </div>

                    {/* Timeline */}
                    {client.interactions.length === 0 ? (
                      <p className="text-xs text-zinc-600">
                        No interactions recorded yet.
                      </p>
                    ) : (
                      <ol className="relative space-y-4 border-l border-white/10 pl-5">
                        {[...client.interactions].reverse().map((entry, index) => (
                          <li key={index} className="relative">
                            <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#080808] bg-[#3B82F6]" />
                            <div className="flex items-center gap-2">
                              <StatusPill status={entry.type} />
                              <span className="text-[11px] text-zinc-600">
                                {formatDateTime(entry.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-sm leading-6 text-zinc-300">
                              {entry.note}
                            </p>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </DashboardShell>
  );
}
