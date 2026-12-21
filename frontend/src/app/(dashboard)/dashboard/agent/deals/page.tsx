"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BadgePercent,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleSlash,
  FileSignature,
  Handshake,
  History,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  TrendingUp,
  UserRound,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { listClients, type Client } from "@/lib/clients";
import {
  createDeal,
  getDeal,
  listDeals,
  updateDeal,
  updateDealStatus,
  addDealNegotiation,
  DEAL_STATUSES,
  DEAL_TYPES,
  PAYMENT_PERIODS,
  type Deal,
  type DealStatus,
  type DealType,
  type NegotiationInput,
  type PaymentPeriod,
} from "@/lib/deals";
import { listReceivedEnquiries, type ReceivedEnquiry } from "@/lib/enquiries";
import { listInspections, type Inspection } from "@/lib/inspections";
import { listMyProperties, type MyProperty } from "@/lib/properties";
import { ApiError } from "@/lib/api";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const labelClass = "mb-1.5 block text-xs font-medium text-zinc-300";
const selectClass = `${inputClass} appearance-none pr-8`;

const STATUS_META: Record<
  DealStatus,
  { label: string; chip: string; dot: string }
> = {
  LEAD: {
    label: "Lead",
    chip: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
    dot: "bg-zinc-400",
  },
  NEGOTIATION: {
    label: "Negotiation",
    chip: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    dot: "bg-amber-400",
  },
  AGREEMENT_PENDING: {
    label: "Agreement pending",
    chip: "border-violet-500/30 bg-violet-500/10 text-violet-300",
    dot: "bg-violet-400",
  },
  PAYMENT_PENDING: {
    label: "Payment pending",
    chip: "border-blue-500/30 bg-blue-500/10 text-blue-300",
    dot: "bg-blue-400",
  },
  COMPLETED: {
    label: "Completed",
    chip: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    dot: "bg-emerald-400",
  },
  CANCELLED: {
    label: "Cancelled",
    chip: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
    dot: "bg-zinc-500",
  },
  FAILED: {
    label: "Failed",
    chip: "border-red-500/30 bg-red-500/10 text-red-300",
    dot: "bg-red-400",
  },
};

const ACTIVE_STATUSES: DealStatus[] = [
  "LEAD",
  "NEGOTIATION",
  "AGREEMENT_PENDING",
  "PAYMENT_PENDING",
];

// Mirrors backend STATUS_TRANSITIONS — COMPLETED is never offered here
// because it requires verified payment processing.
const NEXT_STATUSES: Partial<Record<DealStatus, DealStatus[]>> = {
  LEAD: ["NEGOTIATION", "CANCELLED", "FAILED"],
  NEGOTIATION: ["AGREEMENT_PENDING", "CANCELLED", "FAILED"],
  AGREEMENT_PENDING: ["PAYMENT_PENDING", "CANCELLED", "FAILED"],
  PAYMENT_PENDING: ["CANCELLED", "FAILED"],
};

const HISTORY_LABELS: Record<string, string> = {
  CREATED: "Deal created",
  STATUS_CHANGED: "Status changed",
  PRICE_UPDATED: "Rental price updated",
  NEGOTIATION_RECORDED: "Negotiation recorded",
  TERMS_UPDATED: "Terms updated",
  UPDATED: "Details updated",
};

function formatNaira(value?: number) {
  if (value === undefined || value === null) return "—";
  return `₦${value.toLocaleString()}`;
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

export default function AgentDealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [enquiries, setEnquiries] = useState<ReceivedEnquiry[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [todayLabel, setTodayLabel] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | DealStatus>("ALL");
  const [propertyFilter, setPropertyFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [sortMode, setSortMode] = useState<"newest" | "oldest" | "price">(
    "newest"
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [createOpen, setCreateOpen] = useState(false);
  const [confirmCreate, setConfirmCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    propertyId: "",
    clientMode: "client" as "client" | "enquiry" | "manual",
    clientId: "",
    enquiryId: "",
    inspectionId: "",
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    dealType: "NEW_RENTAL" as DealType,
    agreedRent: "",
    paymentPeriod: "" as PaymentPeriod | "",
    proposedStartDate: "",
    expectedCompletionDate: "",
    terms: "",
    internalNotes: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [modalError, setModalError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [selected, setSelected] = useState<Deal | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailBusy, setDetailBusy] = useState(false);

  const [statusModal, setStatusModal] = useState<{
    target: DealStatus;
    reason: string;
  } | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    agreedRent: "",
    paymentPeriod: "" as PaymentPeriod | "",
    proposedStartDate: "",
    expectedCompletionDate: "",
    terms: "",
    internalNotes: "",
  });
  const [negotiationOpen, setNegotiationOpen] = useState(false);
  const [negotiationForm, setNegotiationForm] = useState({
    proposedPrice: "",
    counterOffer: "",
    landlordResponse: "",
    agreedPrice: "",
    notes: "",
  });

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const [dealList, propertyList, clientList, enquiryList, inspectionList] =
        await Promise.all([
          listDeals(),
          listMyProperties().catch(() => []),
          listClients().catch(() => []),
          listReceivedEnquiries().catch(() => []),
          listInspections().catch(() => []),
        ]);

      setDeals(dealList);
      setProperties(propertyList);
      setClients(clientList);
      setEnquiries(enquiryList);
      setInspections(inspectionList);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load deals."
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

  // Stats
  const stats = useMemo(() => {
    const total = deals.length;
    const active = deals.filter((d) => ACTIVE_STATUSES.includes(d.status))
      .length;
    const pending = deals.filter(
      (d) => d.status === "AGREEMENT_PENDING" || d.status === "PAYMENT_PENDING"
    ).length;
    const completed = deals.filter((d) => d.status === "COMPLETED").length;
    const cancelled = deals.filter(
      (d) => d.status === "CANCELLED" || d.status === "FAILED"
    ).length;
    const pipelineValue = deals
      .filter((d) => ACTIVE_STATUSES.includes(d.status) || d.status === "COMPLETED")
      .reduce((sum, d) => sum + (d.agreedRent ?? 0), 0);
    const expectedCommission = deals
      .filter((d) => d.expectedCommission !== undefined)
      .reduce((sum, d) => sum + (d.expectedCommission ?? 0), 0);

    return {
      total,
      active,
      pending,
      completed,
      cancelled,
      pipelineValue,
      expectedCommission,
    };
  }, [deals]);

  // Table filters
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const min = minRent.trim() ? Number(minRent) : undefined;
    const max = maxRent.trim() ? Number(maxRent) : undefined;
    const from = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : undefined;
    const to = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : undefined;

    const result = deals.filter((deal) => {
      if (statusFilter !== "ALL" && deal.status !== statusFilter) return false;
      if (propertyFilter !== "ALL" && deal.property !== propertyFilter)
        return false;
      if (
        min !== undefined &&
        (!Number.isFinite(min) || (deal.agreedRent ?? 0) < min)
      )
        return false;
      if (
        max !== undefined &&
        (!Number.isFinite(max) || (deal.agreedRent ?? Infinity) > max)
      )
        return false;

      const created = new Date(deal.createdAt).getTime();
      if (from !== undefined && created < from) return false;
      if (to !== undefined && created > to) return false;

      if (query) {
        const haystack = [
          deal.reference,
          deal.clientName,
          deal.clientPhone ?? "",
          deal.clientEmail ?? "",
          deal.propertyDetails?.title ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortMode === "price") {
        return (b.agreedRent ?? 0) - (a.agreedRent ?? 0);
      }
      if (sortMode === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });

    return result;
  }, [deals, search, statusFilter, propertyFilter, dateFrom, dateTo, minRent, maxRent, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, propertyFilter, dateFrom, dateTo, minRent, maxRent, sortMode, pageSize]);

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "ALL" ||
    propertyFilter !== "ALL" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    minRent !== "" ||
    maxRent !== "" ||
    sortMode !== "newest";

  function resetFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setPropertyFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setMinRent("");
    setMaxRent("");
    setSortMode("newest");
  }

  // Create form
  function openCreate() {
    setCreateForm({
      propertyId: properties[0]?.id ?? "",
      clientMode: "client",
      clientId: clients[0]?.id ?? "",
      enquiryId: "",
      inspectionId: "",
      clientName: "",
      clientPhone: "",
      clientEmail: "",
      dealType: "NEW_RENTAL",
      agreedRent: "",
      paymentPeriod: "",
      proposedStartDate: "",
      expectedCompletionDate: "",
      terms: "",
      internalNotes: "",
    });
    setFormErrors({});
    setModalError("");
    setConfirmCreate(false);
    setCreateOpen(true);
  }

  function validateCreate(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!createForm.propertyId) errors.propertyId = "Select a property.";
    if (createForm.clientMode === "client" && !createForm.clientId)
      errors.clientId = "Select a client.";
    if (createForm.clientMode === "enquiry" && !createForm.enquiryId)
      errors.enquiryId = "Select an enquiry.";
    if (createForm.clientMode === "manual" && createForm.clientName.trim().length < 2)
      errors.clientName = "Enter the client's name.";

    if (createForm.agreedRent.trim()) {
      const rent = Number(createForm.agreedRent);
      if (!Number.isFinite(rent) || rent < 0)
        errors.agreedRent = "Enter a valid rental amount.";
    }

    if (
      createForm.proposedStartDate &&
      createForm.expectedCompletionDate &&
      createForm.expectedCompletionDate < createForm.proposedStartDate
    ) {
      errors.expectedCompletionDate =
        "Expected completion cannot be before the start date.";
    }

    return errors;
  }

  async function handleCreate() {
    const errors = validateCreate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (!confirmCreate) {
      setConfirmCreate(true);
      return;
    }

    setIsSaving(true);
    setModalError("");
    setFormErrors({});

    try {
      const deal = await createDeal({
        propertyId: createForm.propertyId,
        clientId:
          createForm.clientMode === "client"
            ? createForm.clientId || undefined
            : undefined,
        enquiryId:
          createForm.clientMode === "enquiry"
            ? createForm.enquiryId || undefined
            : undefined,
        inspectionId: createForm.inspectionId || undefined,
        clientName:
          createForm.clientMode === "manual"
            ? createForm.clientName.trim()
            : undefined,
        clientPhone:
          createForm.clientMode === "manual"
            ? createForm.clientPhone.trim() || undefined
            : undefined,
        clientEmail:
          createForm.clientMode === "manual"
            ? createForm.clientEmail.trim() || undefined
            : undefined,
        dealType: createForm.dealType,
        agreedRent: createForm.agreedRent.trim()
          ? Number(createForm.agreedRent)
          : undefined,
        paymentPeriod: createForm.paymentPeriod || undefined,
        proposedStartDate: createForm.proposedStartDate || undefined,
        expectedCompletionDate: createForm.expectedCompletionDate || undefined,
        terms: createForm.terms.trim() || undefined,
        internalNotes: createForm.internalNotes.trim() || undefined,
      });

      setDeals((current) => [deal, ...current]);
      setNotice(`Deal ${deal.reference} created.`);
      setCreateOpen(false);
    } catch (error) {
      setModalError(
        error instanceof ApiError
          ? error.message
          : "Unable to create the deal."
      );
    } finally {
      setIsSaving(false);
    }
  }

  // Details drawer
  function openDetails(deal: Deal) {
    setSelected(deal);
    setDetailError("");
    setDetailLoading(true);
    setStatusModal(null);
    setEditOpen(false);
    setNegotiationOpen(false);
  }

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const deal = await getDeal(id);
      setSelected(deal);
      setDeals((current) =>
        current.map((item) => (item.id === id ? deal : item))
      );
    } catch (error) {
      setDetailError(
        error instanceof ApiError ? error.message : "Unable to load deal details."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selected) void loadDetail(selected.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  function applyDeal(updated: Deal) {
    setSelected(updated);
    setDeals((current) =>
      current.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  async function runDetailAction(
    action: () => Promise<Deal>,
    successMessage: string,
    closeModal?: () => void
  ) {
    if (!selected) return;
    setDetailBusy(true);
    setDetailError("");
    try {
      const updated = await action();
      applyDeal(updated);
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

  async function handleStatusChange() {
    if (!selected || !statusModal) return;
    await runDetailAction(
      () =>
        updateDealStatus(
          selected.id,
          statusModal.target,
          statusModal.reason.trim() || undefined
        ),
      `Deal moved to ${STATUS_META[statusModal.target].label}.`,
      () => setStatusModal(null)
    );
  }

  function openEdit() {
    if (!selected) return;
    setEditForm({
      agreedRent: selected.agreedRent?.toString() ?? "",
      paymentPeriod: selected.paymentPeriod ?? "",
      proposedStartDate: selected.proposedStartDate?.slice(0, 10) ?? "",
      expectedCompletionDate:
        selected.expectedCompletionDate?.slice(0, 10) ?? "",
      terms: selected.terms ?? "",
      internalNotes: selected.internalNotes ?? "",
    });
    setEditOpen(true);
  }

  async function handleEditSave() {
    if (!selected) return;
    setDetailBusy(true);
    setDetailError("");
    try {
      const updated = await updateDeal(selected.id, {
        agreedRent: editForm.agreedRent.trim()
          ? Number(editForm.agreedRent)
          : null,
        paymentPeriod: editForm.paymentPeriod || null,
        proposedStartDate: editForm.proposedStartDate || null,
        expectedCompletionDate: editForm.expectedCompletionDate || null,
        terms: editForm.terms,
        internalNotes: editForm.internalNotes,
      });
      applyDeal(updated);
      setEditOpen(false);
      setNotice("Deal details updated.");
    } catch (error) {
      setDetailError(
        error instanceof ApiError
          ? error.message
          : "Unable to update the deal."
      );
    } finally {
      setDetailBusy(false);
    }
  }

  async function handleAddNegotiation() {
    if (!selected) return;
    const input: NegotiationInput = {
      proposedPrice: negotiationForm.proposedPrice.trim()
        ? Number(negotiationForm.proposedPrice)
        : undefined,
      counterOffer: negotiationForm.counterOffer.trim()
        ? Number(negotiationForm.counterOffer)
        : undefined,
      landlordResponse: negotiationForm.landlordResponse.trim() || undefined,
      agreedPrice: negotiationForm.agreedPrice.trim()
        ? Number(negotiationForm.agreedPrice)
        : undefined,
      notes: negotiationForm.notes.trim() || undefined,
    };

    const hasContent = Object.values(input).some((v) => v !== undefined);
    if (!hasContent) {
      setDetailError("Add at least one negotiation detail.");
      return;
    }

    await runDetailAction(
      () => addDealNegotiation(selected.id, input),
      "Negotiation recorded.",
      () => {
        setNegotiationOpen(false);
        setNegotiationForm({
          proposedPrice: "",
          counterOffer: "",
          landlordResponse: "",
          agreedPrice: "",
          notes: "",
        });
      }
    );
  }

  const createProperty = properties.find((p) => p.id === createForm.propertyId);
  const createClient = clients.find((c) => c.id === createForm.clientId);
  const createEnquiry = enquiries.find((e) => e.id === createForm.enquiryId);
  const completedInspections = useMemo(
    () => inspections.filter((i) => i.status === "COMPLETED"),
    [inspections]
  );

  return (
    <DashboardShell
      title="Deals & Transactions"
      description="Track your rental deals, manage negotiations and monitor successful transactions."
      role="AGENT"
    >
      <div className="space-y-6">
        {/* Header actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-sm text-zinc-500">
            <CalendarDays size={15} className="text-zinc-600" />
            {todayLabel || " "}
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <Plus size={16} />
            Add New Deal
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
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-[92px]" />
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            <StatCard
              label="Total Deals"
              value={String(stats.total)}
              icon={Handshake}
              accent="bg-blue-500/10 text-blue-400"
            />
            <StatCard
              label="Active Deals"
              value={String(stats.active)}
              icon={TrendingUp}
              accent="bg-sky-500/10 text-sky-400"
            />
            <StatCard
              label="Pending Deals"
              value={String(stats.pending)}
              icon={FileSignature}
              accent="bg-amber-500/10 text-amber-400"
            />
            <StatCard
              label="Completed Deals"
              value={String(stats.completed)}
              icon={CheckCircle2}
              accent="bg-emerald-500/10 text-emerald-400"
            />
            <StatCard
              label="Cancelled / Failed"
              value={String(stats.cancelled)}
              icon={CircleSlash}
              accent="bg-zinc-500/10 text-zinc-400"
            />
            <StatCard
              label="Pipeline Value"
              value={formatNaira(stats.pipelineValue)}
              icon={Wallet}
              accent="bg-violet-500/10 text-violet-400"
            />
            <StatCard
              label="Expected Commission"
              value={formatNaira(stats.expectedCommission)}
              icon={BadgePercent}
              accent="bg-teal-500/10 text-teal-400"
            />
            <StatCard
              label="Commission Earned"
              value="₦0"
              icon={BadgePercent}
              accent="bg-emerald-500/10 text-emerald-400"
            />
          </section>
        )}

        {/* Deals table */}
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4 sm:px-6">
            <h2 className="text-base font-bold text-white">All Deals</h2>
            <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
              {filtered.length}
            </span>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 border-b border-white/5 p-4 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
            <div className="relative sm:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference, client or property..."
                className={`${inputClass} pl-9`}
              />
            </div>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | DealStatus)
                }
                className={selectClass}
                aria-label="Filter by status"
              >
                <option value="ALL">All statuses</option>
                {DEAL_STATUSES.map((status) => (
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
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className={`${inputClass} flex-1`}
                aria-label="Deals created from"
              />
              <span className="text-xs text-zinc-600">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className={`${inputClass} flex-1`}
                aria-label="Deals created until"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={minRent}
                onChange={(e) => setMinRent(e.target.value)}
                placeholder="Min rent"
                className={inputClass}
                aria-label="Minimum rental value"
              />
              <input
                type="number"
                min={0}
                value={maxRent}
                onChange={(e) => setMaxRent(e.target.value)}
                placeholder="Max rent"
                className={inputClass}
                aria-label="Maximum rental value"
              />
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <select
                  value={sortMode}
                  onChange={(e) =>
                    setSortMode(e.target.value as typeof sortMode)
                  }
                  className={selectClass}
                  aria-label="Sort deals"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="price">Highest rent</option>
                </select>
              </div>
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
            </div>
            {hasActiveFilters && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex h-10 items-center rounded-xl border border-white/10 px-4 text-xs font-medium text-zinc-400 transition hover:border-white/20 hover:text-white"
                >
                  Reset filters
                </button>
              </div>
            )}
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
                <Handshake size={26} className="text-zinc-600" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                {deals.length === 0
                  ? "No deals yet"
                  : "No deals match your filters"}
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
                {deals.length === 0
                  ? "Create your first deal to start tracking rental negotiations and transactions."
                  : "Try adjusting your search or filters."}
              </p>
              {deals.length === 0 && (
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-5 flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  <Plus size={14} />
                  Add New Deal
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="px-5 py-3">Deal</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Rental Price</th>
                      <th className="px-4 py-3">Deal Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Commission</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginated.map((deal) => (
                      <tr
                        key={deal.id}
                        className="cursor-pointer transition hover:bg-white/[0.02]"
                        onClick={() => openDetails(deal)}
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-mono text-xs font-semibold text-white">
                            {deal.reference}
                          </p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-wide text-zinc-600">
                            {DEAL_TYPES.find((t) => t.value === deal.dealType)
                              ?.label ?? deal.dealType}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-[10px] font-bold text-blue-400">
                              {deal.clientName
                                .split(" ")
                                .filter(Boolean)
                                .slice(0, 2)
                                .map((p) => p[0])
                                .join("")
                                .toUpperCase()}
                            </div>
                            <p className="max-w-[150px] truncate text-xs font-medium text-zinc-200">
                              {deal.clientName}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="max-w-[180px] truncate text-xs font-medium text-zinc-200">
                            {deal.propertyDetails?.title ?? "Property"}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-600">
                            <MapPin size={10} />
                            {deal.propertyDetails?.town ?? "—"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-white">
                          {formatNaira(deal.agreedRent)}/
                          {deal.paymentPeriod?.toLowerCase() ?? "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-300">
                          {formatDate(deal.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_META[deal.status].chip}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${STATUS_META[deal.status].dot}`}
                            />
                            {STATUS_META[deal.status].label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-400">
                          {formatNaira(deal.expectedCommission)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetails(deal);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#3B82F6]/50 hover:text-white"
                          >
                            View
                            <ArrowRight size={12} />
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
                  {filtered.length} deals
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

      {/* Create deal modal */}
      {createOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            {!confirmCreate ? (
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      New Deal
                    </h3>
                    <p className="mt-1 text-sm text-zinc-500">
                      Track a rental negotiation from lead to transaction.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => !isSaving && setCreateOpen(false)}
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
                        You need an active listing to create a deal.{" "}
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
                              setCreateForm((f) => ({
                                ...f,
                                propertyId: property.id,
                              }))
                            }
                            className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                              createForm.propertyId === property.id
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

                  {/* Client source */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className={labelClass} style={{ marginBottom: 0 }}>
                        Client
                      </p>
                      <div className="flex rounded-lg border border-white/10 p-0.5">
                        {(
                          [
                            { value: "client", label: "Client" },
                            { value: "enquiry", label: "Enquiry" },
                            { value: "manual", label: "Manual" },
                          ] as const
                        ).map((mode) => (
                          <button
                            key={mode.value}
                            type="button"
                            onClick={() =>
                              setCreateForm((f) => ({
                                ...f,
                                clientMode: mode.value,
                              }))
                            }
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                              createForm.clientMode === mode.value
                                ? "bg-[#2563EB] text-white"
                                : "text-zinc-400 hover:text-white"
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {createForm.clientMode === "client" && (
                      <select
                        value={createForm.clientId}
                        onChange={(e) =>
                          setCreateForm((f) => ({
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
                    )}
                    {createForm.clientMode === "enquiry" && (
                      <select
                        value={createForm.enquiryId}
                        onChange={(e) => {
                          const enquiry = enquiries.find(
                            (en) => en.id === e.target.value
                          );
                          setCreateForm((f) => ({
                            ...f,
                            enquiryId: e.target.value,
                            // Pre-fill the property when the enquiry has one.
                            propertyId:
                              enquiry?.property?.id &&
                              properties.some(
                                (p) => p.id === enquiry.property?.id
                              )
                                ? enquiry.property.id
                                : f.propertyId,
                          }));
                        }}
                        className={selectClass}
                      >
                        <option value="">Select an enquiry...</option>
                        {enquiries.map((enquiry) => (
                          <option key={enquiry.id} value={enquiry.id}>
                            {enquiry.fullName} —{" "}
                            {enquiry.property?.title ?? "Property enquiry"}
                          </option>
                        ))}
                      </select>
                    )}
                    {createForm.clientMode === "manual" && (
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          value={createForm.clientName}
                          onChange={(e) =>
                            setCreateForm((f) => ({
                              ...f,
                              clientName: e.target.value,
                            }))
                          }
                          placeholder="Full name *"
                          className={inputClass}
                        />
                        <input
                          value={createForm.clientPhone}
                          onChange={(e) =>
                            setCreateForm((f) => ({
                              ...f,
                              clientPhone: e.target.value,
                            }))
                          }
                          placeholder="Phone"
                          className={inputClass}
                        />
                        <input
                          type="email"
                          value={createForm.clientEmail}
                          onChange={(e) =>
                            setCreateForm((f) => ({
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
                      formErrors.enquiryId ||
                      formErrors.clientName) && (
                      <p className="mt-1 text-xs text-red-400">
                        {formErrors.clientId ??
                          formErrors.enquiryId ??
                          formErrors.clientName}
                      </p>
                    )}
                  </div>

                  {/* Deal details */}
                  <div>
                    <p className={labelClass}>
                      Deal details <span className="text-red-400">*</span>
                    </p>
                    <div className="grid gap-3 sm:grid-cols-4">
                      <select
                        value={createForm.dealType}
                        onChange={(e) =>
                          setCreateForm((f) => ({
                            ...f,
                            dealType: e.target.value as DealType,
                          }))
                        }
                        className={selectClass}
                        aria-label="Deal type"
                      >
                        {DEAL_TYPES.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={createForm.agreedRent}
                        onChange={(e) =>
                          setCreateForm((f) => ({
                            ...f,
                            agreedRent: e.target.value,
                          }))
                        }
                        placeholder="Agreed rent (₦)"
                        className={inputClass}
                        aria-label="Agreed rental amount"
                      />
                      <select
                        value={createForm.paymentPeriod}
                        onChange={(e) =>
                          setCreateForm((f) => ({
                            ...f,
                            paymentPeriod: e.target.value as PaymentPeriod | "",
                          }))
                        }
                        className={selectClass}
                        aria-label="Payment period"
                      >
                        <option value="">Payment period</option>
                        {PAYMENT_PERIODS.map((period) => (
                          <option key={period.value} value={period.value}>
                            {period.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={createForm.inspectionId}
                        onChange={(e) =>
                          setCreateForm((f) => ({
                            ...f,
                            inspectionId: e.target.value,
                          }))
                        }
                        className={selectClass}
                        aria-label="Linked inspection"
                      >
                        <option value="">No linked inspection</option>
                        {completedInspections.map((inspection) => (
                          <option key={inspection.id} value={inspection.id}>
                            {inspection.clientName} ·{" "}
                            {formatDate(inspection.scheduledAt)}
                          </option>
                        ))}
                      </select>
                    </div>
                    {formErrors.agreedRent && (
                      <p className="mt-1 text-xs text-red-400">
                        {formErrors.agreedRent}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="dealStart"
                        className={labelClass}
                      >
                        Proposed start date
                      </label>
                      <input
                        id="dealStart"
                        type="date"
                        value={createForm.proposedStartDate}
                        onChange={(e) =>
                          setCreateForm((f) => ({
                            ...f,
                            proposedStartDate: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="dealExpected"
                        className={labelClass}
                      >
                        Expected completion
                      </label>
                      <input
                        id="dealExpected"
                        type="date"
                        value={createForm.expectedCompletionDate}
                        onChange={(e) =>
                          setCreateForm((f) => ({
                            ...f,
                            expectedCompletionDate: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                      {formErrors.expectedCompletionDate && (
                        <p className="mt-1 text-xs text-red-400">
                          {formErrors.expectedCompletionDate}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="dealTerms" className={labelClass}>
                      Additional terms
                    </label>
                    <textarea
                      id="dealTerms"
                      value={createForm.terms}
                      onChange={(e) =>
                        setCreateForm((f) => ({
                          ...f,
                          terms: e.target.value,
                        }))
                      }
                      rows={2}
                      maxLength={3000}
                      placeholder="e.g. 12-month lease, 2 months upfront, agent fee separate"
                      className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="dealNotes" className={labelClass}>
                      Internal notes (private)
                    </label>
                    <textarea
                      id="dealNotes"
                      value={createForm.internalNotes}
                      onChange={(e) =>
                        setCreateForm((f) => ({
                          ...f,
                          internalNotes: e.target.value,
                        }))
                      }
                      rows={2}
                      maxLength={3000}
                      placeholder="Only visible to you"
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
                    onClick={() => setCreateOpen(false)}
                    disabled={isSaving}
                    className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreate()}
                    disabled={isSaving || properties.length === 0}
                    className="h-11 flex-1 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {isSaving ? "Creating..." : "Review & create"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-lg font-bold text-white">
                  Confirm new deal
                </h3>
                <div className="mt-4 space-y-3 rounded-xl border border-white/5 bg-black/30 p-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">Property</span>
                    <span className="text-right font-medium text-white">
                      {createProperty?.title ?? createForm.propertyId}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">Client</span>
                    <span className="text-right font-medium text-white">
                      {createForm.clientMode === "client"
                        ? createClient?.fullName ?? createForm.clientId
                        : createForm.clientMode === "enquiry"
                          ? createEnquiry?.fullName ?? createForm.enquiryId
                          : createForm.clientName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">Deal type</span>
                    <span className="font-medium text-white">
                      {DEAL_TYPES.find((t) => t.value === createForm.dealType)
                        ?.label}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">Agreed rent</span>
                    <span className="font-medium text-white">
                      {formatNaira(
                        createForm.agreedRent.trim()
                          ? Number(createForm.agreedRent)
                          : undefined
                      )}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-zinc-500">
                  The deal will start in <strong>Lead</strong> status. You can
                  advance it through negotiation as the deal progresses.
                </p>

                {modalError && (
                  <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {modalError}
                  </p>
                )}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmCreate(false)}
                    disabled={isSaving}
                    className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreate()}
                    disabled={isSaving}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    {isSaving && <Loader2 size={15} className="animate-spin" />}
                    {isSaving ? "Creating..." : "Confirm & create"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Deal details drawer */}
      {selected && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close deal details"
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
                    <h2 className="mt-0.5 truncate text-lg font-bold text-white">
                      {selected.clientName}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {selected.propertyDetails?.title ?? "Property"} ·{" "}
                      {DEAL_TYPES.find((t) => t.value === selected.dealType)
                        ?.label ?? selected.dealType}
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

                  {/* Status actions */}
                  {NEXT_STATUSES[selected.status] &&
                    NEXT_STATUSES[selected.status]!.length > 0 && (
                      <div className="rounded-2xl border border-white/10 bg-[#0F0F10] p-4">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                          Move deal forward
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {NEXT_STATUSES[selected.status]!.map((target) => (
                            <button
                              key={target}
                              type="button"
                              disabled={detailBusy}
                              onClick={() =>
                                setStatusModal({ target, reason: "" })
                              }
                              className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                                target === "CANCELLED" || target === "FAILED"
                                  ? "border-zinc-500/30 text-zinc-300 hover:bg-zinc-500/10"
                                  : "border-blue-500/30 text-blue-300 hover:bg-blue-500/10"
                              }`}
                            >
                              {target === "CANCELLED" ? (
                                <XCircle size={13} />
                              ) : target === "FAILED" ? (
                                <CircleSlash size={13} />
                              ) : (
                                <ArrowRight size={13} />
                              )}
                              {STATUS_META[target].label}
                            </button>
                          ))}
                        </div>
                        {selected.status === "PAYMENT_PENDING" && (
                          <p className="mt-3 text-[11px] leading-5 text-zinc-500">
                            Completion requires verified payment processing,
                            which is not yet integrated. The deal will remain
                            in Payment Pending until then.
                          </p>
                        )}
                      </div>
                    )}

                  {/* Client */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <UserRound size={15} className="text-[#60A5FA]" />
                      Client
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
                            label="List price"
                            value={
                              selected.propertyDetails?.price
                                ? formatNaira(selected.propertyDetails.price)
                                : undefined
                            }
                          />
                        </div>
                        {selected.propertyDetails?.slug && (
                          <Link
                            href={`/properties/${selected.propertyDetails.slug}`}
                            target="_blank"
                            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
                          >
                            View public listing
                            <ArrowRight size={11} />
                          </Link>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Deal info */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                        <FileSignature size={15} className="text-[#60A5FA]" />
                        Deal details
                      </h3>
                      {!ACTIVE_STATUSES.includes(selected.status) ? null : (
                        <button
                          type="button"
                          onClick={() => (editOpen ? setEditOpen(false) : openEdit())}
                          className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/20 hover:text-white"
                        >
                          <Pencil size={12} />
                          Edit
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                      <Field label="Created" value={formatDateTime(selected.createdAt)} />
                      <Field
                        label="Start date"
                        value={formatDate(selected.proposedStartDate)}
                      />
                      <Field
                        label="Expected completion"
                        value={formatDate(selected.expectedCompletionDate)}
                      />
                      <Field
                        label="Payment period"
                        value={
                          selected.paymentPeriod
                            ? PAYMENT_PERIODS.find(
                                (p) => p.value === selected.paymentPeriod
                              )?.label
                            : undefined
                        }
                      />
                      <Field
                        label="Linked inspection"
                        value={selected.inspection ? "Linked" : undefined}
                      />
                      <Field
                        label="Last updated"
                        value={formatDateTime(selected.updatedAt)}
                      />
                    </div>
                    {selected.terms && (
                      <div className="mt-4 border-t border-white/5 pt-4">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                          Terms
                        </p>
                        <p className="mt-1 text-sm leading-6 text-zinc-300">
                          {selected.terms}
                        </p>
                      </div>
                    )}
                    {selected.internalNotes && (
                      <div className="mt-4 border-t border-white/5 pt-4">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                          Internal notes (private)
                        </p>
                        <p className="mt-1 text-sm leading-6 text-zinc-300">
                          {selected.internalNotes}
                        </p>
                      </div>
                    )}

                    {/* Edit form */}
                    {editOpen && (
                      <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-black/30 p-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className={labelClass}>Agreed rent (₦)</label>
                            <input
                              type="number"
                              min={0}
                              value={editForm.agreedRent}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  agreedRent: e.target.value,
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Payment period</label>
                            <select
                              value={editForm.paymentPeriod}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  paymentPeriod: e.target.value as PaymentPeriod | "",
                                }))
                              }
                              className={selectClass}
                            >
                              <option value="">Not set</option>
                              {PAYMENT_PERIODS.map((p) => (
                                <option key={p.value} value={p.value}>
                                  {p.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelClass}>Start date</label>
                            <input
                              type="date"
                              value={editForm.proposedStartDate}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  proposedStartDate: e.target.value,
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Expected completion</label>
                            <input
                              type="date"
                              value={editForm.expectedCompletionDate}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  expectedCompletionDate: e.target.value,
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass}>Terms</label>
                          <textarea
                            value={editForm.terms}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                terms: e.target.value,
                              }))
                            }
                            rows={2}
                            maxLength={3000}
                            className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Internal notes</label>
                          <textarea
                            value={editForm.internalNotes}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                internalNotes: e.target.value,
                              }))
                            }
                            rows={2}
                            maxLength={3000}
                            className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditOpen(false)}
                            disabled={detailBusy}
                            className="rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleEditSave()}
                            disabled={detailBusy}
                            className="flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
                          >
                            {detailBusy && (
                              <Loader2 size={12} className="animate-spin" />
                            )}
                            Save changes
                          </button>
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Financial */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <Wallet size={15} className="text-[#60A5FA]" />
                      Financial summary
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                      <Field
                        label="Agreed rent"
                        value={formatNaira(selected.agreedRent)}
                      />
                      <Field
                        label="Commission rate"
                        value={`${(selected.commissionRate * 100).toFixed(1)}%`}
                      />
                      <Field
                        label="Expected commission"
                        value={formatNaira(selected.expectedCommission)}
                      />
                    </div>
                    <div className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs leading-5 text-zinc-500">
                      No payment or commission records exist for this deal yet.
                      Payment verification and commission payout require the
                      platform payment integration, which is not yet available.
                      Agents cannot mark payments or deals as financially
                      completed.
                    </div>
                  </section>

                  {/* Negotiations */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Handshake size={15} className="text-[#60A5FA]" />
                        Negotiations
                      </h3>
                      {ACTIVE_STATUSES.includes(selected.status) && (
                        <button
                          type="button"
                          onClick={() =>
                            negotiationOpen
                              ? setNegotiationOpen(false)
                              : setNegotiationOpen(true)
                          }
                          className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/20 hover:text-white"
                        >
                          <Plus size={12} />
                          Record
                        </button>
                      )}
                    </div>

                    {negotiationOpen && (
                      <div className="mb-4 space-y-3 rounded-xl border border-white/10 bg-black/30 p-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div>
                            <label className={labelClass}>Proposed (₦)</label>
                            <input
                              type="number"
                              min={0}
                              value={negotiationForm.proposedPrice}
                              onChange={(e) =>
                                setNegotiationForm((f) => ({
                                  ...f,
                                  proposedPrice: e.target.value,
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Counter (₦)</label>
                            <input
                              type="number"
                              min={0}
                              value={negotiationForm.counterOffer}
                              onChange={(e) =>
                                setNegotiationForm((f) => ({
                                  ...f,
                                  counterOffer: e.target.value,
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Agreed (₦)</label>
                            <input
                              type="number"
                              min={0}
                              value={negotiationForm.agreedPrice}
                              onChange={(e) =>
                                setNegotiationForm((f) => ({
                                  ...f,
                                  agreedPrice: e.target.value,
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass}>Landlord response</label>
                          <input
                            value={negotiationForm.landlordResponse}
                            onChange={(e) =>
                              setNegotiationForm((f) => ({
                                ...f,
                                landlordResponse: e.target.value,
                              }))
                            }
                            maxLength={2000}
                            placeholder="e.g. Landlord countered at ₦850,000"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>
                            Private negotiation notes
                          </label>
                          <textarea
                            value={negotiationForm.notes}
                            onChange={(e) =>
                              setNegotiationForm((f) => ({
                                ...f,
                                notes: e.target.value,
                              }))
                            }
                            rows={2}
                            maxLength={3000}
                            placeholder="Internal notes — not visible to clients"
                            className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setNegotiationOpen(false)}
                            disabled={detailBusy}
                            className="rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleAddNegotiation()}
                            disabled={detailBusy}
                            className="flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
                          >
                            {detailBusy && (
                              <Loader2 size={12} className="animate-spin" />
                            )}
                            Record negotiation
                          </button>
                        </div>
                      </div>
                    )}

                    {selected.negotiations.length === 0 ? (
                      <p className="text-xs text-zinc-600">
                        No negotiations recorded yet.
                      </p>
                    ) : (
                      <ol className="space-y-3">
                        {[...selected.negotiations]
                          .reverse()
                          .map((entry, index) => (
                            <li
                              key={index}
                              className="rounded-xl border border-white/5 bg-black/20 p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-white">
                                  {[
                                    entry.proposedPrice !== undefined &&
                                      `Proposed ${formatNaira(entry.proposedPrice)}`,
                                    entry.counterOffer !== undefined &&
                                      `Counter ${formatNaira(entry.counterOffer)}`,
                                    entry.agreedPrice !== undefined &&
                                      `Agreed ${formatNaira(entry.agreedPrice)}`,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") || "Negotiation update"}
                                </p>
                                <p className="text-[11px] text-zinc-600">
                                  {formatDateTime(entry.date)}
                                </p>
                              </div>
                              {entry.landlordResponse && (
                                <p className="mt-1.5 text-xs text-zinc-400">
                                  {entry.landlordResponse}
                                </p>
                              )}
                              {entry.notes && (
                                <p className="mt-1.5 text-[11px] italic text-zinc-500">
                                  {entry.notes}
                                </p>
                              )}
                            </li>
                          ))}
                      </ol>
                    )}
                  </section>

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
                            {entry.previousStatus && entry.newStatus && (
                              <span className="ml-1.5 text-xs font-normal text-zinc-400">
                                {STATUS_META[entry.previousStatus as DealStatus]
                                  ?.label ?? entry.previousStatus}{" "}
                                →{" "}
                                {STATUS_META[entry.newStatus as DealStatus]
                                  ?.label ?? entry.newStatus}
                              </span>
                            )}
                            {entry.previousRent !== undefined &&
                              entry.newRent !== undefined && (
                                <span className="ml-1.5 text-xs font-normal text-zinc-400">
                                  {formatNaira(entry.previousRent)} →{" "}
                                  {formatNaira(entry.newRent)}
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

      {/* Status change modal */}
      {statusModal && selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">
              Move to {STATUS_META[statusModal.target].label}?
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-zinc-400">
              Deal {selected.reference} for {selected.clientName} will move
              from {STATUS_META[selected.status].label} to{" "}
              {STATUS_META[statusModal.target].label}.
            </p>
            <div className="mt-4">
              <label htmlFor="statusReason" className={labelClass}>
                Reason (optional)
              </label>
              <textarea
                id="statusReason"
                value={statusModal.reason}
                onChange={(e) =>
                  setStatusModal((m) =>
                    m ? { ...m, reason: e.target.value } : m
                  )
                }
                rows={2}
                maxLength={500}
                placeholder="e.g. Client accepted the proposed terms"
                className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
              />
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setStatusModal(null)}
                disabled={detailBusy}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={detailBusy}
                onClick={() => void handleStatusChange()}
                className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white transition disabled:opacity-60 ${
                  statusModal.target === "CANCELLED" ||
                  statusModal.target === "FAILED"
                    ? "bg-zinc-700 hover:bg-zinc-600"
                    : "bg-[#2563EB] hover:bg-[#1D4ED8]"
                }`}
              >
                {detailBusy && <Loader2 size={15} className="animate-spin" />}
                Confirm change
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
