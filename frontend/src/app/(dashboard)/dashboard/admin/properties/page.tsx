"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  ExternalLink,
  RefreshCw,
  Search,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import { listAdminProperties, type AdminProperty } from "@/lib/admin";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

const AVAILABILITY_FILTERS = [
  { value: "ALL", label: "All listings" },
  { value: "AVAILABLE", label: "Available" },
  { value: "RENTED", label: "Rented" },
];

const VERIFICATION_FILTERS = [
  { value: "ALL", label: "All verification" },
  { value: "NOT_SUBMITTED", label: "Not submitted" },
  { value: "PENDING", label: "Pending" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "VERIFIED", label: "Verified" },
  { value: "REJECTED", label: "Rejected" },
  { value: "SUSPENDED", label: "Suspended" },
];

function formatNaira(value: number) {
  return `₦${value.toLocaleString()}`;
}

export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState<AdminProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [availability, setAvailability] = useState("ALL");
  const [verification, setVerification] = useState("ALL");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAdminProperties({
        status: availability === "ALL" ? undefined : availability,
        verificationStatus:
          verification === "ALL" ? undefined : verification,
      });
      setProperties(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load properties."
      );
    } finally {
      setLoading(false);
    }
  }, [availability, verification]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return properties;
    return properties.filter((property) =>
      [
        property.title,
        property.town ?? "",
        property.address ?? "",
        property.owner?.fullName ?? "",
        property.owner?.email ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [properties, search]);

  return (
    <DashboardShell
      title="Properties"
      description="Every property listing on the platform — including sample records and verification state."
      role="SUPER_ADMIN"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-1 flex-wrap gap-2">
            {AVAILABILITY_FILTERS.map((option) => (
              <button
                key={option.value}
                onClick={() => setAvailability(option.value)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                  availability === option.value
                    ? "border-blue-500/60 bg-blue-500/10 text-blue-300"
                    : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
                }`}
              >
                {option.label}
              </button>
            ))}
            <span className="mx-1 hidden h-6 w-px bg-white/10 lg:block" />
            {VERIFICATION_FILTERS.map((option) => (
              <button
                key={option.value}
                onClick={() => setVerification(option.value)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                  verification === option.value
                    ? "border-blue-500/60 bg-blue-500/10 text-blue-300"
                    : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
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
              placeholder="Search title, location or owner…"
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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className={`${cardClass} h-52 animate-pulse`} />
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
            <Building2 className="text-zinc-600" size={32} />
            <p className="text-sm text-zinc-400">
              {properties.length === 0
                ? "No properties found."
                : "No properties match your filters."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((property) => (
              <article key={property.id} className={`${cardClass} overflow-hidden`}>
                <div className="relative h-36 bg-zinc-900">
                  {property.images?.[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={property.images[0]}
                      alt={property.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-zinc-700">
                      <Building2 size={28} />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    {property.isSample && (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        Sample
                      </span>
                    )}
                    {property.isFeatured && (
                      <span className="rounded-full border border-blue-500/40 bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-300">
                        Featured
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-sm font-semibold text-white">
                      {property.title}
                    </h3>
                    <p className="shrink-0 text-sm font-bold text-blue-400">
                      {formatNaira(property.price)}
                      <span className="text-[10px] font-normal text-zinc-500">/yr</span>
                    </p>
                  </div>
                  <p className="truncate text-xs text-zinc-500">
                    {[property.town, property.address].filter(Boolean).join(" · ") ||
                      "No location set"}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusPill status={property.status} />
                    <StatusPill status={property.verificationStatus} />
                    {property.bedrooms != null && (
                      <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-400">
                        {property.bedrooms} bed
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-zinc-600">
                    Owner:{" "}
                    {property.owner?.fullName ??
                      property.owner?.email ??
                      "Unknown"}
                    {property.owner?.role ? ` (${property.owner.role})` : ""}
                  </p>
                  {property.slug && (
                    <Link
                      href={`/properties/${property.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                    >
                      View public listing
                      <ExternalLink size={11} />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
