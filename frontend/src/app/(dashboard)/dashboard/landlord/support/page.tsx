"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Headset,
  LifeBuoy,
  Loader2,
  Plus,
  Send,
  ShieldCheck,
  User,
  Wrench,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import { listMyProperties, type MyProperty } from "@/lib/properties";
import {
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  createSupportTicket,
  getMyTicket,
  listMyTickets,
  replyToTicket,
  type SupportCategory,
  type SupportPriority,
  type SupportTicket,
  type SupportTicketStatus,
} from "@/lib/api/support";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";
const labelClass = "mb-2 block text-sm text-zinc-300";
const errorClass = "mt-1.5 text-xs text-red-400";

const categoryLabel = (value: string) =>
  SUPPORT_CATEGORIES.find((c) => c.value === value)?.label ?? value;
const priorityLabel = (value: string) =>
  SUPPORT_PRIORITIES.find((p) => p.value === value)?.label ?? value;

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

const ticketFaqs = [
  {
    q: "How do I update my property listings?",
    a: "Open your Listings page from the landlord dashboard to edit details, photos, pricing and availability for each property.",
  },
  {
    q: "How do I submit verification documents?",
    a: "Go to Agent Verification in your dashboard to upload identity and agency documents, then track their review status there.",
  },
  {
    q: "How are commissions assigned?",
    a: "Commission arrangements are configured by the platform administrator. Check your Commissions page for your assigned rates and deal records.",
  },
  {
    q: "How can I report a suspicious listing?",
    a: "Use the fraud report option on the listing or create a support ticket under Technical Issues / Other with the listing details.",
  },
  {
    q: "What should I do if I cannot access my account?",
    a: "Use the password reset flow on the login page, or create a support ticket under Account & Login and we'll help you regain access.",
  },
];

interface TicketFormState {
  subject: string;
  category: string;
  priority: string;
  relatedProperty: string;
  description: string;
}

const emptyTicketForm: TicketFormState = {
  subject: "",
  category: "",
  priority: "NORMAL",
  relatedProperty: "",
  description: "",
};

export default function LandlordSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<TicketFormState>(emptyTicketForm);
  const [errors, setErrors] = useState<Partial<Record<keyof TicketFormState, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formNotice, setFormNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [ticketData, propertyData] = await Promise.allSettled([
        listMyTickets(),
        listMyProperties(),
      ]);

      if (ticketData.status === "fulfilled") {
        setTickets(ticketData.value);
      } else {
        throw ticketData.reason;
      }

      if (propertyData.status === "fulfilled") {
        setProperties(propertyData.value);
      }
    } catch (error) {
      setLoadError(
        error instanceof ApiError
          ? error.message
          : "Unable to load your support requests. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const stats = useMemo(() => {
    const total = tickets.length;
    const open = tickets.filter((t) => t.status === "OPEN").length;
    const inProgress = tickets.filter((t) => t.status === "IN_PROGRESS").length;
    const resolved = tickets.filter(
      (t) => t.status === "RESOLVED" || t.status === "CLOSED"
    ).length;
    return { total, open, inProgress, resolved };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (categoryFilter !== "ALL" && t.category !== categoryFilter) return false;
      return true;
    });
  }, [tickets, statusFilter, categoryFilter]);

  function updateForm(field: keyof TicketFormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormNotice(null);
  }

  function validateForm(): boolean {
    const next: Partial<Record<keyof TicketFormState, string>> = {};
    if (!form.subject.trim()) next.subject = "Subject is required.";
    else if (form.subject.trim().length > 150)
      next.subject = "Subject must be under 150 characters.";
    if (!form.category) next.category = "Please choose a category.";
    if (form.description.trim().length < 10)
      next.description = "Please describe the issue (at least 10 characters).";
    else if (form.description.trim().length > 5000)
      next.description = "Description must be under 5,000 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleCreate() {
    if (isSubmitting) return;
    if (!validateForm()) return;

    setIsSubmitting(true);
    setFormNotice(null);
    try {
      await createSupportTicket({
        subject: form.subject.trim(),
        category: form.category as SupportCategory,
        priority: (form.priority || "NORMAL") as SupportPriority,
        relatedProperty: form.relatedProperty || undefined,
        description: form.description.trim(),
      });
      setForm(emptyTicketForm);
      setErrors({});
      setShowForm(false);
      setFormNotice({
        type: "success",
        text: "Support request submitted — we'll review it and respond here.",
      });
      await loadTickets();
    } catch (error) {
      setFormNotice({
        type: "error",
        text:
          error instanceof ApiError
            ? error.message
            : "Unable to submit your request. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function openTicket(ticket: SupportTicket) {
    setIsDetailLoading(true);
    setReplyBody("");
    setReplyError("");
    try {
      const full = await getMyTicket(ticket.id);
      setSelectedTicket(full);
    } catch (error) {
      setSelectedTicket(ticket);
      setReplyError(
        error instanceof ApiError
          ? error.message
          : "Couldn't load the full conversation."
      );
    } finally {
      setIsDetailLoading(false);
    }
  }

  async function handleReply() {
    if (!selectedTicket || isReplying) return;
    const body = replyBody.trim();
    if (!body) {
      setReplyError("Please write a reply first.");
      return;
    }
    if (body.length > 5000) {
      setReplyError("Reply must be under 5,000 characters.");
      return;
    }

    setIsReplying(true);
    setReplyError("");
    try {
      const updated = await replyToTicket(selectedTicket.id, body);
      setSelectedTicket(updated);
      setReplyBody("");
      await loadTickets();
    } catch (error) {
      setReplyError(
        error instanceof ApiError
          ? error.message
          : "Unable to send your reply. Please try again."
      );
    } finally {
      setIsReplying(false);
    }
  }

  const overviewCards = [
    { icon: ClipboardList, label: "Total Requests", value: stats.total },
    { icon: LifeBuoy, label: "Open", value: stats.open },
    { icon: Wrench, label: "In Progress", value: stats.inProgress },
    { icon: CheckCircle2, label: "Resolved", value: stats.resolved },
  ];

  return (
    <DashboardShell
      title="Support Centre"
      description="Get assistance with your account, property listings, enquiries and other RentMe Osun services."
      role="LANDLORD"
    >
      <div className="space-y-6">
        {/* A. Header action */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-zinc-400">
            Track your support requests and conversations with the RentMe Osun
            team.
          </p>
          <button
            type="button"
            onClick={() => {
              setShowForm((v) => !v);
              setFormNotice(null);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? "Close Form" : "New Support Ticket"}
          </button>
        </div>

        {/* B. Overview cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {overviewCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className={`${cardClass} flex items-center gap-4 p-5`}>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                  <Icon className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{card.value}</p>
                  <p className="text-xs text-zinc-500">{card.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {formNotice && !showForm && (
          <p
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm ${
              formNotice.type === "error"
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {formNotice.text}
          </p>
        )}

        {/* C. Create form */}
        {showForm && (
          <section className={`${cardClass} p-6 sm:p-8`}>
            <h2 className="text-lg font-bold text-white">New Support Request</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Tell us what you need help with — our team will respond in this
              ticket.
            </p>

            {formNotice && (
              <p
                role="status"
                className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
                  formNotice.type === "error"
                    ? "border-red-500/30 bg-red-500/10 text-red-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                {formNotice.text}
              </p>
            )}

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="ticket-subject" className={labelClass}>
                  Subject <span className="text-blue-400">*</span>
                </label>
                <input
                  id="ticket-subject"
                  type="text"
                  maxLength={150}
                  value={form.subject}
                  onChange={(e) => updateForm("subject", e.target.value)}
                  placeholder="e.g. Cannot upload verification document"
                  className={inputClass}
                />
                {errors.subject && <p className={errorClass}>{errors.subject}</p>}
              </div>

              <div>
                <label htmlFor="ticket-category" className={labelClass}>
                  Category <span className="text-blue-400">*</span>
                </label>
                <select
                  id="ticket-category"
                  value={form.category}
                  onChange={(e) => updateForm("category", e.target.value)}
                  className={`${inputClass} cursor-pointer appearance-none bg-[#0A0A0A]`}
                >
                  <option value="" disabled className="bg-black">
                    Select a category
                  </option>
                  {SUPPORT_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value} className="bg-black">
                      {c.label}
                    </option>
                  ))}
                </select>
                {errors.category && <p className={errorClass}>{errors.category}</p>}
              </div>

              <div>
                <label htmlFor="ticket-priority" className={labelClass}>
                  Priority
                </label>
                <select
                  id="ticket-priority"
                  value={form.priority}
                  onChange={(e) => updateForm("priority", e.target.value)}
                  className={`${inputClass} cursor-pointer appearance-none bg-[#0A0A0A]`}
                >
                  {SUPPORT_PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value} className="bg-black">
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ticket-property" className={labelClass}>
                  Related property{" "}
                  <span className="text-xs text-zinc-500">(optional)</span>
                </label>
                <select
                  id="ticket-property"
                  value={form.relatedProperty}
                  onChange={(e) => updateForm("relatedProperty", e.target.value)}
                  className={`${inputClass} cursor-pointer appearance-none bg-[#0A0A0A]`}
                >
                  <option value="" className="bg-black">
                    Not related to a specific property
                  </option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id} className="bg-black">
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ticket-description" className={labelClass}>
                  Description <span className="text-blue-400">*</span>
                </label>
                <textarea
                  id="ticket-description"
                  rows={5}
                  maxLength={5000}
                  value={form.description}
                  onChange={(e) => updateForm("description", e.target.value)}
                  placeholder="Describe the issue in detail — what happened, what you expected, and any steps you've already tried..."
                  className={`${inputClass} resize-none`}
                />
                <div className="mt-1.5 flex justify-between text-xs text-zinc-600">
                  {errors.description ? (
                    <p className={errorClass}>{errors.description}</p>
                  ) : (
                    <span />
                  )}
                  <span>{form.description.length}/5000</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCreate()}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {isSubmitting ? "Submitting..." : "Submit Request"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setForm(emptyTicketForm);
                  setErrors({});
                }}
                className="rounded-xl border border-zinc-700 px-6 py-3 text-sm font-semibold text-white transition hover:border-blue-500 hover:bg-blue-500/10"
              >
                Cancel
              </button>
            </div>
          </section>
        )}

        {/* D. My Support Requests */}
        <section className={`${cardClass} p-6`}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-white">My Support Requests</h2>
            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="rounded-lg border border-zinc-800 bg-[#0A0A0A] px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              >
                <option value="ALL" className="bg-black">All statuses</option>
                <option value="OPEN" className="bg-black">Open</option>
                <option value="IN_PROGRESS" className="bg-black">In Progress</option>
                <option value="RESOLVED" className="bg-black">Resolved</option>
                <option value="CLOSED" className="bg-black">Closed</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="rounded-lg border border-zinc-800 bg-[#0A0A0A] px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              >
                <option value="ALL" className="bg-black">All categories</option>
                {SUPPORT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value} className="bg-black">
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-xl border border-white/[0.06] bg-[#0F0F10]"
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {loadError}{" "}
              <button onClick={() => void loadTickets()} className="font-semibold underline">
                Retry
              </button>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-black/40 px-6 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                <Headset className="h-6 w-6 text-blue-400" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">
                {tickets.length === 0
                  ? "No support requests yet"
                  : "No requests match your filters"}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-400">
                {tickets.length === 0
                  ? "Need help with your account, listings or enquiries? Create your first support ticket."
                  : "Try a different status or category filter."}
              </p>
              {tickets.length === 0 && (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  <Plus className="h-4 w-4" />
                  New Support Ticket
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-500">
                    <th className="pb-3 pr-4 font-semibold">Subject</th>
                    <th className="pb-3 pr-4 font-semibold">Category</th>
                    <th className="pb-3 pr-4 font-semibold">Priority</th>
                    <th className="pb-3 pr-4 font-semibold">Status</th>
                    <th className="pb-3 pr-4 font-semibold">Created</th>
                    <th className="pb-3 font-semibold">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      onClick={() => void openTicket(ticket)}
                      className="cursor-pointer border-b border-zinc-800/50 transition hover:bg-white/[0.02]"
                    >
                      <td className="max-w-[220px] truncate py-4 pr-4 font-medium text-white">
                        {ticket.subject}
                      </td>
                      <td className="py-4 pr-4 text-zinc-400">
                        {categoryLabel(ticket.category)}
                      </td>
                      <td className="py-4 pr-4 text-zinc-400">
                        {priorityLabel(ticket.priority)}
                      </td>
                      <td className="py-4 pr-4">
                        <StatusPill status={ticket.status} />
                      </td>
                      <td className="py-4 pr-4 text-zinc-500">
                        {formatDate(ticket.createdAt)}
                      </td>
                      <td className="py-4 text-zinc-500">
                        {formatDate(ticket.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* F. FAQ */}
        <section className={`${cardClass} p-6 sm:p-8`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
              <ShieldCheck className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Common Agent Questions
              </h2>
              <p className="text-xs text-zinc-500">
                Quick answers before you open a ticket.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {ticketFaqs.map((faq) => {
              const isOpen = openFaq === faq.q;
              return (
                <div
                  key={faq.q}
                  className={`overflow-hidden rounded-xl border transition-colors ${
                    isOpen ? "border-blue-500/40 bg-[#0C0F16]" : "border-zinc-800 bg-black/40"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : faq.q)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-white">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${
                        isOpen ? "rotate-180 text-blue-400" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-5 pb-4 text-sm leading-6 text-zinc-400">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/faq"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-blue-500 hover:bg-blue-500/10"
            >
              Visit full FAQ
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-blue-500 hover:bg-blue-500/10"
            >
              Contact RentMe Osun
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>

      {/* E. Ticket detail dialog */}
      {(selectedTicket || isDetailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setSelectedTicket(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Support request details"
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-zinc-800 bg-[#0A0A0A] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-6 py-5">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                  {selectedTicket ? categoryLabel(selectedTicket.category) : "Loading..."}
                </p>
                <h3 className="mt-1 truncate text-lg font-bold text-white">
                  {selectedTicket?.subject ?? "Support request"}
                </h3>
                {selectedTicket && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusPill status={selectedTicket.status} />
                    <span className="text-xs text-zinc-500">
                      {priorityLabel(selectedTicket.priority)} priority
                    </span>
                    <span className="text-xs text-zinc-500">
                      Opened {formatDateTime(selectedTicket.createdAt)}
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition hover:border-zinc-600 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {isDetailLoading || !selectedTicket ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-20 animate-pulse rounded-xl bg-[#0F0F10]"
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-xl border border-zinc-800 bg-black/40 px-5 py-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Your request
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-zinc-300">
                      {selectedTicket.description}
                    </p>
                    {selectedTicket.relatedProperty &&
                      typeof selectedTicket.relatedProperty === "object" && (
                        <p className="mt-3 flex items-center gap-2 text-xs text-zinc-500">
                          <Building2 className="h-3.5 w-3.5 text-blue-400" />
                          Related:{" "}
                          <Link
                            href={`/properties/${selectedTicket.relatedProperty.slug}`}
                            className="font-semibold text-blue-400 hover:text-blue-300"
                          >
                            {selectedTicket.relatedProperty.title}
                          </Link>
                        </p>
                      )}
                  </div>

                  <div>
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Conversation
                    </p>
                    {selectedTicket.replies.length === 0 ? (
                      <p className="rounded-xl border border-zinc-800 bg-black/40 px-5 py-6 text-center text-sm text-zinc-500">
                        No replies yet — the support team will respond here.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {selectedTicket.replies.map((reply, i) => (
                          <div
                            key={i}
                            className={`rounded-xl border px-5 py-4 ${
                              reply.isStaff
                                ? "border-blue-500/20 bg-blue-500/[0.06]"
                                : "border-zinc-800 bg-black/40"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`flex h-6 w-6 items-center justify-center rounded-full ${
                                  reply.isStaff
                                    ? "bg-blue-600 text-white"
                                    : "bg-zinc-700 text-zinc-300"
                                }`}
                              >
                                {reply.isStaff ? (
                                  <Headset className="h-3 w-3" />
                                ) : (
                                  <User className="h-3 w-3" />
                                )}
                              </span>
                              <span className="text-xs font-semibold text-white">
                                {reply.isStaff ? "RentMe Osun Support" : "You"}
                              </span>
                              <span className="text-xs text-zinc-600">
                                {formatDateTime(reply.createdAt)}
                              </span>
                            </div>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                              {reply.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedTicket.status !== "CLOSED" && (
                    <div>
                      <label
                        htmlFor="ticket-reply"
                        className="mb-2 block text-sm text-zinc-300"
                      >
                        Add a reply
                      </label>
                      <textarea
                        id="ticket-reply"
                        rows={3}
                        maxLength={5000}
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Write your reply..."
                        className={`${inputClass} resize-none`}
                      />
                      {replyError && <p className={errorClass}>{replyError}</p>}
                      <button
                        type="button"
                        onClick={() => void handleReply()}
                        disabled={isReplying || !replyBody.trim()}
                        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isReplying ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        {isReplying ? "Sending..." : "Send Reply"}
                      </button>
                    </div>
                  )}
                  {selectedTicket.status === "CLOSED" && (
                    <p className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3 text-sm text-zinc-500">
                      This ticket is closed. If you need further help, create a
                      new support request.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
