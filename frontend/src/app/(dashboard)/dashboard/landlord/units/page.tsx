"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bath,
  BedDouble,
  Building2,
  CalendarClock,
  DoorOpen,
  ExternalLink,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import { listMyProperties, type MyProperty } from "@/lib/properties";
import { listManagedRentals, type Rental } from "@/lib/rentals";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type UnitOccupancy = "OCCUPIED" | "UPCOMING" | "AVAILABLE";

interface UnitRow {
  property: MyProperty;
  occupancy: UnitOccupancy;
  currentRental: Rental | null;
  rentals: Rental[];
}

const OCCUPIED_STATUSES = new Set(["ACTIVE", "EXPIRING_SOON"]);

function formatNaira(value: number) {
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

function unitLocation(property: MyProperty) {
  return [property.town, property.address].filter(Boolean).join(" · ");
}

export default function LandlordUnitsPage() {
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [occupancyFilter, setOccupancyFilter] = useState<
    "ALL" | UnitOccupancy
  >("ALL");
  const [propertyFilter, setPropertyFilter] = useState("ALL");
  const [selected, setSelected] = useState<UnitRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [props, rents] = await Promise.all([
        listMyProperties(),
        listManagedRentals(),
      ]);
      setProperties(props);
      setRentals(rents);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load units.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const units = useMemo<UnitRow[]>(() => {
    return properties.map((property) => {
      const propertyRentals = rentals
        .filter((rental) => rental.property?.id === property.id)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

      const activeRental =
        propertyRentals.find((rental) =>
          OCCUPIED_STATUSES.has(rental.derivedStatus)
        ) ?? null;
      const upcomingRental =
        activeRental ??
        propertyRentals.find((rental) => rental.derivedStatus === "UPCOMING") ??
        null;

      const occupancy: UnitOccupancy = activeRental
        ? "OCCUPIED"
        : upcomingRental
          ? "UPCOMING"
          : "AVAILABLE";

      return {
        property,
        occupancy,
        currentRental: upcomingRental,
        rentals: propertyRentals,
      };
    });
  }, [properties, rentals]);

  const stats = useMemo(() => {
    const occupied = units.filter((u) => u.occupancy === "OCCUPIED").length;
    const upcoming = units.filter((u) => u.occupancy === "UPCOMING").length;
    const total = units.length;
    return {
      total,
      occupied,
      upcoming,
      available: total - occupied - upcoming,
      rate: total === 0 ? 0 : Math.round((occupied / total) * 100),
    };
  }, [units]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return units.filter((unit) => {
      if (occupancyFilter !== "ALL" && unit.occupancy !== occupancyFilter) {
        return false;
      }
      if (
        propertyFilter !== "ALL" &&
        unit.property.id !== propertyFilter
      ) {
        return false;
      }
      if (!term) return true;
      return [unit.property.title, unitLocation(unit.property), unit.property.type ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [units, search, occupancyFilter, propertyFilter]);

  return (
    <DashboardShell
      title="Units"
      description="Manage your rental units, monitor occupancy and keep track of availability across your properties. Each property listing represents one rentable unit."
      role="LANDLORD"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-500">
            {stats.total} unit{stats.total === 1 ? "" : "s"} across your
            properties
          </p>
          <Link
            href="/dashboard/landlord/properties/new"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500"
          >
            <Plus size={16} />
            Add unit (new listing)
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total units", value: stats.total },
            { label: "Occupied", value: stats.occupied },
            { label: "Available", value: stats.available },
            { label: "Occupancy rate", value: `${stats.rate}%` },
          ].map((card) => (
            <div key={card.label} className={`${cardClass} p-4`}>
              <p className="text-xs text-zinc-500">{card.label}</p>
              <p className="mt-1 text-2xl font-bold text-white">{card.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by unit name or location…"
              className={`${inputClass} pl-9`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["ALL", "All"],
                ["OCCUPIED", "Occupied"],
                ["UPCOMING", "Upcoming"],
                ["AVAILABLE", "Available"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                onClick={() => setOccupancyFilter(value)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                  occupancyFilter === value
                    ? "border-blue-500/60 bg-blue-500/10 text-blue-300"
                    : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
            <select
              value={propertyFilter}
              onChange={(event) => setPropertyFilter(event.target.value)}
              className="rounded-lg border border-zinc-700/50 bg-black/50 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              aria-label="Filter by property"
            >
              <option value="ALL">All properties</option>
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
            </select>
            <button
              onClick={() => void load()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2 text-xs text-zinc-300 transition hover:border-white/20 hover:text-white"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className={`${cardClass} h-64 animate-pulse`} />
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
            <DoorOpen className="text-zinc-600" size={32} />
            <p className="text-sm text-zinc-400">
              {units.length === 0
                ? "You don't have any rental units yet. Create your first property listing to add a unit."
                : "No units match your filters."}
            </p>
            {units.length === 0 && (
              <Link
                href="/dashboard/landlord/properties/new"
                className="mt-1 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
              >
                <Plus size={15} />
                Add your first unit
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((unit) => {
              const { property, occupancy, currentRental } = unit;
              return (
                <article
                  key={property.id}
                  className={`${cardClass} flex flex-col overflow-hidden`}
                >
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
                    <div className="absolute left-3 top-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          occupancy === "OCCUPIED"
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            : occupancy === "UPCOMING"
                              ? "border-blue-500/40 bg-blue-500/15 text-blue-300"
                              : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {occupancy === "OCCUPIED"
                          ? "Occupied"
                          : occupancy === "UPCOMING"
                            ? "Upcoming tenancy"
                            : "Available"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-1 text-sm font-semibold text-white">
                        {property.title}
                      </h3>
                      <p className="shrink-0 text-sm font-bold text-blue-400">
                        {formatNaira(property.price)}
                        <span className="text-[10px] font-normal text-zinc-500">
                          /yr
                        </span>
                      </p>
                    </div>

                    <p className="flex items-center gap-1.5 truncate text-xs text-zinc-500">
                      <MapPin size={12} className="shrink-0" />
                      {unitLocation(property) || "No location set"}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                      {property.type && <span>{property.type}</span>}
                      {property.bedrooms != null && (
                        <span className="inline-flex items-center gap-1">
                          <BedDouble size={12} /> {property.bedrooms}
                        </span>
                      )}
                      {property.bathrooms != null && (
                        <span className="inline-flex items-center gap-1">
                          <Bath size={12} /> {property.bathrooms}
                        </span>
                      )}
                    </div>

                    {currentRental && (
                      <div className="rounded-lg border border-white/[0.07] bg-black/40 px-3 py-2 text-xs">
                        <p className="flex items-center gap-1.5 text-zinc-400">
                          <UserRound size={12} />
                          {currentRental.tenant?.fullName ?? "Tenant"}
                          <span className="text-zinc-600">·</span>
                          <StatusPill status={currentRental.derivedStatus} />
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-zinc-500">
                          <CalendarClock size={12} />
                          {formatDate(currentRental.startDate)} →{" "}
                          {formatDate(currentRental.endDate)}
                        </p>
                      </div>
                    )}

                    <div className="mt-auto flex items-center gap-2 pt-1">
                      <button
                        onClick={() => setSelected(unit)}
                        className="flex-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
                      >
                        Details
                      </button>
                      {property.slug && (
                        <Link
                          href={`/properties/${property.slug}`}
                          aria-label="View public listing"
                          className="rounded-lg border border-white/10 p-2 text-zinc-400 transition hover:border-white/25 hover:text-white"
                        >
                          <ExternalLink size={14} />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Unit details"
            className={`${cardClass} flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {selected.property.title}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {unitLocation(selected.property) || "No location set"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Type", selected.property.type ?? "—"],
                  ["Bedrooms", String(selected.property.bedrooms ?? "—")],
                  ["Bathrooms", String(selected.property.bathrooms ?? "—")],
                  ["Rent", `${formatNaira(selected.property.price)}/yr`],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/[0.07] bg-black/40 px-3 py-2.5"
                  >
                    <p className="text-[10px] uppercase tracking-wide text-zinc-600">
                      {label}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-white">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={selected.property.status} />
                <StatusPill status={selected.property.verificationStatus} />
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    selected.occupancy === "OCCUPIED"
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                      : selected.occupancy === "UPCOMING"
                        ? "border-blue-500/40 bg-blue-500/10 text-blue-300"
                        : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  }`}
                >
                  {selected.occupancy === "OCCUPIED"
                    ? "Occupied"
                    : selected.occupancy === "UPCOMING"
                      ? "Upcoming tenancy"
                      : "Available"}
                </span>
              </div>

              {selected.currentRental ? (
                <div className="rounded-xl border border-white/[0.07] bg-black/40 p-4">
                  <h3 className="text-sm font-semibold text-white">
                    Current tenancy
                  </h3>
                  <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-zinc-500">Tenant</dt>
                      <dd className="text-zinc-200">
                        {selected.currentRental.tenant?.fullName ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-zinc-500">Agreement</dt>
                      <dd className="font-mono text-xs text-zinc-200">
                        {selected.currentRental.agreementReference}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-zinc-500">Start date</dt>
                      <dd className="text-zinc-200">
                        {formatDate(selected.currentRental.startDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-zinc-500">End date</dt>
                      <dd className="text-zinc-200">
                        {formatDate(selected.currentRental.endDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-zinc-500">Rent</dt>
                      <dd className="text-zinc-200">
                        {formatNaira(selected.currentRental.rentAmount)} /{" "}
                        {selected.currentRental.rentPeriod.toLowerCase()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-zinc-500">Status</dt>
                      <dd>
                        <StatusPill
                          status={selected.currentRental.derivedStatus}
                        />
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="rounded-xl border border-white/[0.07] bg-black/40 px-4 py-3 text-sm text-zinc-500">
                  No active or upcoming tenancy for this unit.
                </p>
              )}

              {selected.rentals.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Tenancy history
                  </h3>
                  <div className="mt-2 space-y-2">
                    {selected.rentals.map((rental) => (
                      <div
                        key={rental.id}
                        className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/30 px-3 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-zinc-200">
                            {rental.tenant?.fullName ?? "Tenant"}
                          </p>
                          <p className="text-zinc-500">
                            {formatDate(rental.startDate)} →{" "}
                            {formatDate(rental.endDate)} ·{" "}
                            {rental.agreementReference}
                          </p>
                        </div>
                        <StatusPill status={rental.derivedStatus} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              <Link
                href="/dashboard/landlord/availability"
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 transition hover:text-white"
              >
                Manage availability
              </Link>
              {selected.property.slug && (
                <Link
                  href={`/properties/${selected.property.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                >
                  <ExternalLink size={14} />
                  View public listing
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
