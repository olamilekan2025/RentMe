"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  UserRound,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import {
  ENQUIRY_STATUSES,
  listReceivedEnquiries,
  type EnquiryStatus,
  type ReceivedEnquiry,
} from "@/lib/enquiries";
import { ApiError } from "@/lib/api";

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<ReceivedEnquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | EnquiryStatus>(
    "ALL"
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      setEnquiries(await listReceivedEnquiries());
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load enquiries."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () =>
      statusFilter === "ALL"
        ? enquiries
        : enquiries.filter((enquiry) => enquiry.status === statusFilter),
    [enquiries, statusFilter]
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: enquiries.length };
    for (const status of ENQUIRY_STATUSES) {
      map[status] = enquiries.filter((e) => e.status === status).length;
    }
    return map;
  }, [enquiries]);

  return (
    <DashboardShell
      title="Enquiries"
      description="All property enquiries submitted across the platform."
      role="SUPER_ADMIN"
    >
      <div className="space-y-6">
        <Link
          href="/dashboard/admin"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-white"
        >
          <ArrowLeft size={13} />
          Back to overview
        </Link>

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

        {/* Status filter tabs */}
        <div className="flex flex-wrap gap-2">
          {(["ALL", ...ENQUIRY_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === status
                  ? "border-[#3B82F6] bg-[#2563EB]/15 text-blue-300"
                  : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
              }`}
            >
              {status === "ALL" ? "All" : status.replace(/_/g, " ")}
              <span className="ml-1.5 text-zinc-500">
                {counts[status] ?? 0}
              </span>
            </button>
          ))}
        </div>

        {/* Enquiry cards */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-2xl bg-white/[0.04]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
              <MessageSquare size={24} className="text-zinc-600" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-white">
              {enquiries.length === 0
                ? "No enquiries yet"
                : "No enquiries with this status"}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
              {enquiries.length === 0
                ? "Property enquiries submitted by house seekers will appear here."
                : "Try selecting a different status filter."}
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {filtered.map((enquiry) => (
              <li
                key={enquiry.id}
                className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-sm font-bold text-blue-400">
                      {(enquiry.houseSeeker?.fullName ?? enquiry.fullName)
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">
                          {enquiry.houseSeeker?.fullName ?? enquiry.fullName}
                        </h3>
                        <StatusPill status={enquiry.status} />
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                        <span className="flex items-center gap-1">
                          <Mail size={11} />
                          {enquiry.houseSeeker?.email ?? enquiry.email}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone size={11} />
                          {enquiry.houseSeeker?.phone ?? enquiry.phone}
                        </span>
                        <span>{formatDate(enquiry.createdAt)}</span>
                      </div>
                      {enquiry.recipient && (
                        <p className="mt-1.5 flex items-center gap-1 text-[11px] text-zinc-500">
                          <UserRound size={11} />
                          To: {enquiry.recipient.fullName} (
                          {enquiry.recipient.role.toLowerCase().replace(/_/g, " ")}
                          )
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {enquiry.property && (
                  <Link
                    href={`/properties/${enquiry.property.slug}`}
                    className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/5 bg-black/30 px-4 py-3 transition hover:border-[#3B82F6]/40"
                  >
                    <Building2 size={15} className="shrink-0 text-[#60A5FA]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        {enquiry.property.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                        <MapPin size={10} />
                        {enquiry.property.town}
                        {enquiry.property.price
                          ? ` · ₦${enquiry.property.price.toLocaleString()}/yr`
                          : ""}
                      </p>
                    </div>
                  </Link>
                )}

                <p className="mt-4 rounded-xl border border-white/5 bg-black/30 px-4 py-3 text-sm leading-6 text-zinc-300">
                  {enquiry.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardShell>
  );
}
