"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  LineChart,
  MapPin,
  MessageSquare,
  Plus,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import {
  listReceivedEnquiries,
  type EnquiryStatus,
  type ReceivedEnquiry,
} from "@/lib/enquiries";
import { listMyProperties, type MyProperty } from "@/lib/properties";
import {
  getVerificationStatus,
  type VerificationStatus,
} from "@/lib/verification";
import { ApiError } from "@/lib/api";

const cardClass =
  "rounded-2xl border border-white/10 bg-[#0A0A0A]";

function formatPrice(price: number) {
  return `₦${price.toLocaleString()}`;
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

function initialsOf(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "A"
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-white/[0.04] ${className}`}
    />
  );
}

function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel = "View all",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-base font-bold text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-400 transition hover:text-blue-300"
        >
          {linkLabel}
          <ArrowRight size={13} />
        </Link>
      )}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  actionHref,
  actionLabel,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04]">
        <Icon size={22} className="text-zinc-600" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">
        {description}
      </p>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ElementType;
  accent: string;
}

function StatCard({ label, value, icon: Icon, accent }: StatCardProps) {
  return (
    <div className={`${cardClass} p-4`}>
      <div className="flex items-center justify-between gap-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}>
          <Icon size={17} />
        </div>
      </div>
      <p className="mt-3 text-xl font-bold text-white">{value}</p>
      <p className="mt-0.5 text-[11px] font-medium text-zinc-500">{label}</p>
    </div>
  );
}

const quickActions = [
  { label: "Add New Property", href: "/dashboard/agent/properties/new", icon: FilePlus2 },
  { label: "Manage My Listings", href: "/dashboard/agent/listings", icon: Building2 },
  { label: "View Enquiries", href: "/dashboard/agent/enquiries", icon: MessageSquare },
  { label: "Manage Clients", href: "/dashboard/agent/clients", icon: Users },
  { label: "Schedule Inspections", href: "/dashboard/agent/inspections", icon: CalendarDays },
  { label: "View Deals", href: "/dashboard/agent/deals", icon: BriefcaseBusiness },
  { label: "View Commissions", href: "/dashboard/agent/commissions", icon: Wallet },
  { label: "Update Verification", href: "/dashboard/agent/verification", icon: ShieldCheck },
];

export default function AgentDashboardPage() {
  const { user } = useAuth();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "there";

  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [enquiries, setEnquiries] = useState<ReceivedEnquiry[]>([]);
  const [verification, setVerification] = useState<VerificationStatus | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const [propertyList, enquiryList] = await Promise.all([
        listMyProperties(),
        listReceivedEnquiries(),
      ]);

      setProperties(propertyList);
      setEnquiries(enquiryList);

      // Verification status is supplementary — don't fail the whole page.
      try {
        setVerification(await getVerificationStatus());
      } catch {
        setVerification(null);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load your dashboard data."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const activeListings = properties.filter(
      (property) => property.status === "AVAILABLE"
    ).length;
    const pendingListings = properties.filter((property) =>
      ["NOT_SUBMITTED", "PENDING", "UNDER_REVIEW"].includes(
        property.verificationStatus
      )
    ).length;
    const newEnquiries = enquiries.filter(
      (enquiry) => enquiry.status === "NEW"
    ).length;

    return {
      totalListings: properties.length,
      activeListings,
      pendingListings,
      totalEnquiries: enquiries.length,
      newEnquiries,
      // No inspections/deals/commission records exist in the backend yet.
      upcomingInspections: 0,
      completedDeals: 0,
      commissionEarned: 0,
    };
  }, [properties, enquiries]);

  const recentListings = useMemo(() => properties.slice(0, 6), [properties]);
  const recentEnquiries = useMemo(() => enquiries.slice(0, 5), [enquiries]);

  const pipeline = useMemo(() => {
    const verified = properties.filter(
      (property) => property.verificationStatus === "VERIFIED"
    ).length;
    const pending = properties.filter((property) =>
      ["PENDING", "UNDER_REVIEW"].includes(property.verificationStatus)
    ).length;
    const notSubmitted = properties.filter(
      (property) => property.verificationStatus === "NOT_SUBMITTED"
    ).length;
    const rejected = properties.filter((property) =>
      ["REJECTED", "SUSPENDED"].includes(property.verificationStatus)
    ).length;
    const rented = properties.filter(
      (property) => property.status === "RENTED"
    ).length;

    return { verified, pending, notSubmitted, rejected, rented };
  }, [properties]);

  const activity = useMemo(() => {
    const events: Array<{ id: string; label: string; at: string }> = [];

    for (const property of properties) {
      events.push({
        id: `listing-${property.id}`,
        label: `Listing published — ${property.title}`,
        at: property.createdAt,
      });
      if (property.verifiedAt) {
        events.push({
          id: `verified-${property.id}`,
          label: `Listing verified — ${property.title}`,
          at: property.verifiedAt,
        });
      }
    }

    for (const enquiry of enquiries) {
      const client = enquiry.houseSeeker?.fullName ?? enquiry.fullName;
      const propertyTitle = enquiry.property?.title ?? "a property";
      events.push({
        id: `enquiry-${enquiry.id}`,
        label: `New enquiry from ${client} about ${propertyTitle}`,
        at: enquiry.createdAt,
      });
    }

    return events
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 8);
  }, [properties, enquiries]);

  const verificationRows = verification
    ? [
        {
          label: "Identity verification",
          status: verification.identity.status,
        },
        {
          label: "Professional verification",
          status: verification.professional.status,
        },
        { label: "Account status", status: verification.account.status },
      ]
    : [];

  const verificationComplete =
    verification?.identity.status === "VERIFIED" &&
    verification?.professional.status === "VERIFIED";

  return (
    <DashboardShell
      title="Agent Overview"
      description="Here's an overview of your property business and activities."
      role="AGENT"
    >
      <div className="space-y-6">
        {/* Welcome bar */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Welcome back, {firstName}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500">
              <CalendarDays size={14} className="text-zinc-600" />
              {today || " "}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/agent/listings"
              className="flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-zinc-300 transition hover:border-white/20 hover:text-white"
            >
              <Bell size={15} />
              <span className="hidden sm:inline">Notifications</span>
            </Link>
            <Link
              href="/dashboard/agent/properties/new"
              className="flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              <Plus size={16} />
              Add New Property
            </Link>
          </div>
        </section>

        {errorMessage && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => void load()}
              className="shrink-0 text-xs font-semibold text-red-200 underline underline-offset-2 transition hover:text-white"
            >
              Retry
            </button>
          </div>
        )}

        {/* Performance cards */}
        {isLoading ? (
          <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 7 }).map((_, index) => (
              <Skeleton key={index} className="h-[104px]" />
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            <StatCard
              label="Total Listings"
              value={String(stats.totalListings)}
              icon={Building2}
              accent="bg-blue-500/10 text-blue-400"
            />
            <StatCard
              label="Active Listings"
              value={String(stats.activeListings)}
              icon={CheckCircle2}
              accent="bg-emerald-500/10 text-emerald-400"
            />
            <StatCard
              label="Pending Listings"
              value={String(stats.pendingListings)}
              icon={ClipboardList}
              accent="bg-amber-500/10 text-amber-400"
            />
            <StatCard
              label="Total Enquiries"
              value={String(stats.totalEnquiries)}
              icon={MessageSquare}
              accent="bg-violet-500/10 text-violet-400"
            />
            <StatCard
              label="New Enquiries"
              value={String(stats.newEnquiries)}
              icon={BadgeCheck}
              accent="bg-sky-500/10 text-sky-400"
            />
            <StatCard
              label="Upcoming Inspections"
              value={String(stats.upcomingInspections)}
              icon={CalendarDays}
              accent="bg-cyan-500/10 text-cyan-400"
            />
            <StatCard
              label="Completed Deals"
              value={String(stats.completedDeals)}
              icon={BriefcaseBusiness}
              accent="bg-indigo-500/10 text-indigo-400"
            />
            <StatCard
              label="Commission Earned"
              value={formatPrice(stats.commissionEarned)}
              icon={Banknote}
              accent="bg-emerald-500/10 text-emerald-400"
            />
          </section>
        )}

        {/* Recent listings */}
        <section className={cardClass}>
          <div className="border-b border-white/5 px-5 py-4 sm:px-6">
            <SectionHeader
              title="My Recent Listings"
              subtitle="Your latest property listings on RentMe Osun."
              href="/dashboard/agent/listings"
              linkLabel="View all listings"
            />
          </div>

          {isLoading ? (
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-52" />
              ))}
            </div>
          ) : recentListings.length === 0 ? (
            <div className="p-5 sm:p-6">
              <EmptyState
                icon={Building2}
                title="No listings yet"
                description="Create your first property listing to start receiving enquiries from house seekers."
                actionHref="/dashboard/agent/properties/new"
                actionLabel="Add New Property"
              />
            </div>
          ) : (
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
              {recentListings.map((property) => (
                <Link
                  key={property.id}
                  href={`/properties/${property.slug}`}
                  className="group overflow-hidden rounded-xl border border-white/5 bg-black/40 transition hover:border-[#3B82F6]/40"
                >
                  <div className="relative h-36 w-full overflow-hidden bg-[#0F0F10]">
                    {property.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={property.images[0]}
                        alt={property.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Building2 size={30} className="text-zinc-700" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      <StatusPill status={property.status} />
                      <StatusPill status={property.verificationStatus} />
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="truncate text-sm font-semibold text-white transition group-hover:text-blue-300">
                      {property.title}
                    </h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                      <MapPin size={11} />
                      {property.town}
                      {property.type ? ` · ${property.type}` : ""}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-sm font-bold text-white">
                        {formatPrice(property.price)}
                        <span className="text-[11px] font-medium text-zinc-500">
                          /yr
                        </span>
                      </p>
                      <p className="text-[11px] text-zinc-600">
                        {formatDate(property.createdAt)}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
                      <p className="text-[11px] text-zinc-500">
                        {property.bedrooms ?? "—"} bed ·{" "}
                        {property.bathrooms ?? "—"} bath
                      </p>
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-blue-400">
                        View details
                        <ArrowUpRight size={12} />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Enquiries + inspections + verification */}
        <div className="grid gap-6 lg:grid-cols-5">
          <section className={`${cardClass} lg:col-span-3`}>
            <div className="border-b border-white/5 px-5 py-4 sm:px-6">
              <SectionHeader
                title="Recent Enquiries"
                subtitle="Latest messages from interested house seekers."
                href="/dashboard/agent/enquiries"
                linkLabel="View all enquiries"
              />
            </div>

            {isLoading ? (
              <div className="space-y-3 p-5 sm:p-6">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-20" />
                ))}
              </div>
            ) : recentEnquiries.length === 0 ? (
              <div className="p-5 sm:p-6">
                <EmptyState
                  icon={MessageSquare}
                  title="No enquiries yet"
                  description="When house seekers contact you about your listings, their enquiries will appear here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-white/5">
                {recentEnquiries.map((enquiry) => (
                  <li
                    key={enquiry.id}
                    className="flex items-start justify-between gap-4 px-5 py-4 transition hover:bg-white/[0.02] sm:px-6"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-xs font-bold text-blue-400">
                        {initialsOf(
                          enquiry.houseSeeker?.fullName ?? enquiry.fullName
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {enquiry.houseSeeker?.fullName ?? enquiry.fullName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-zinc-500">
                          {enquiry.property?.title ?? "Property"} ·{" "}
                          {enquiry.houseSeeker?.email ?? enquiry.email}
                        </p>
                        <p className="mt-1 line-clamp-1 text-xs text-zinc-600">
                          {enquiry.message}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusPill status={enquiry.status as EnquiryStatus} />
                      <span className="text-[11px] text-zinc-600">
                        {formatDate(enquiry.createdAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="space-y-6 lg:col-span-2">
            {/* Verification status */}
            <section className={cardClass}>
              <div className="border-b border-white/5 px-5 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-white">
                    Verification status
                  </h2>
                  <ShieldCheck size={17} className="text-[#60A5FA]" />
                </div>
              </div>

              {isLoading ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-9" />
                  ))}
                </div>
              ) : verification ? (
                <div className="space-y-4 p-5">
                  {verificationRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="text-xs text-zinc-400">
                        {row.label}
                      </span>
                      <StatusPill status={row.status} />
                    </div>
                  ))}

                  {!verificationComplete && (
                    <Link
                      href="/dashboard/agent/verification"
                      className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                    >
                      <ShieldCheck size={15} />
                      Complete verification
                    </Link>
                  )}
                </div>
              ) : (
                <div className="p-5">
                  <p className="text-xs leading-5 text-zinc-500">
                    Verification status is temporarily unavailable. You can
                    still manage it from the verification page.
                  </p>
                  <Link
                    href="/dashboard/agent/verification"
                    className="mt-3 flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 text-xs font-semibold text-zinc-300 transition hover:border-white/20 hover:text-white"
                  >
                    <ShieldCheck size={15} />
                    Open verification
                  </Link>
                </div>
              )}
            </section>

            {/* Upcoming inspections */}
            <section className={cardClass}>
              <div className="border-b border-white/5 px-5 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-white">
                    Upcoming Inspections
                  </h2>
                  <CalendarDays size={17} className="text-[#60A5FA]" />
                </div>
              </div>
              <div className="p-5">
                <EmptyState
                  icon={CalendarDays}
                  title="No upcoming inspections"
                  description="Property inspections and viewings will appear here once inspection scheduling is enabled for your account."
                  actionHref="/dashboard/agent/inspections"
                  actionLabel="Manage inspections"
                />
              </div>
            </section>
          </div>
        </div>

        {/* Business performance */}
        <section className={cardClass}>
          <div className="border-b border-white/5 px-5 py-4 sm:px-6">
            <SectionHeader
              title="Business Performance"
              subtitle="Your listing pipeline and enquiry activity at a glance."
            />
          </div>

          {isLoading ? (
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
              <div className="rounded-xl border border-white/5 bg-black/30 p-4">
                <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  Properties listed
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {stats.totalListings}
                </p>
              </div>
              <div className="rounded-xl border border-white/5 bg-black/30 p-4">
                <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  Active listings
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {stats.activeListings}
                </p>
              </div>
              <div className="rounded-xl border border-white/5 bg-black/30 p-4">
                <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  Total enquiries
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {stats.totalEnquiries}
                </p>
              </div>
              <div className="rounded-xl border border-white/5 bg-black/30 p-4">
                <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  Commission earned
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {formatPrice(stats.commissionEarned)}
                </p>
                <p className="mt-1 text-[11px] text-zinc-600">
                  Deal tracking coming soon
                </p>
              </div>
            </div>
          )}

          {/* Listing verification pipeline */}
          {!isLoading && properties.length > 0 && (
            <div className="border-t border-white/5 px-5 py-5 sm:px-6">
              <div className="mb-3 flex items-center gap-2">
                <LineChart size={15} className="text-[#60A5FA]" />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  Listing verification pipeline
                </h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  { label: "Verified", value: pipeline.verified, color: "bg-emerald-500" },
                  { label: "Pending review", value: pipeline.pending, color: "bg-amber-500" },
                  { label: "Not submitted", value: pipeline.notSubmitted, color: "bg-zinc-600" },
                  { label: "Rejected / suspended", value: pipeline.rejected, color: "bg-red-500" },
                  { label: "Rented", value: pipeline.rented, color: "bg-blue-500" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/5 bg-black/30 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-zinc-500">
                        {item.label}
                      </span>
                      <span className={`h-2 w-2 rounded-full ${item.color}`} />
                    </div>
                    <p className="mt-1.5 text-lg font-bold text-white">
                      {item.value}
                    </p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/5">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{
                          width: `${
                            properties.length
                              ? Math.round(
                                  (item.value / properties.length) * 100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Activity + quick actions */}
        <div className="grid gap-6 lg:grid-cols-3">
          <section className={`${cardClass} lg:col-span-2`}>
            <div className="border-b border-white/5 px-5 py-4 sm:px-6">
              <SectionHeader
                title="Recent Activity"
                subtitle="Latest events across your listings and enquiries."
              />
            </div>

            {isLoading ? (
              <div className="space-y-4 p-5 sm:p-6">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-10" />
                ))}
              </div>
            ) : activity.length === 0 ? (
              <div className="p-5 sm:p-6">
                <EmptyState
                  icon={ClipboardList}
                  title="No activity yet"
                  description="Your listing and enquiry activity will show up here as it happens."
                />
              </div>
            ) : (
              <ol className="relative space-y-5 px-5 py-6 sm:px-6">
                {activity.map((event, index) => (
                  <li key={event.id} className="relative flex gap-4">
                    <div className="flex flex-col items-center">
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#080808] ${
                          index === 0 ? "bg-[#3B82F6]" : "bg-zinc-600"
                        }`}
                      />
                      {index < activity.length - 1 && (
                        <span className="mt-1 w-px flex-1 bg-white/10" />
                      )}
                    </div>
                    <div className="min-w-0 pb-1">
                      <p className="text-sm text-zinc-200">{event.label}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-600">
                        {formatDateTime(event.at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className={cardClass}>
            <div className="border-b border-white/5 px-5 py-4">
              <h2 className="text-base font-bold text-white">Quick Actions</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Jump to the tools you use most.
              </p>
            </div>
            <ul className="divide-y divide-white/5">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <li key={action.href}>
                    <Link
                      href={action.href}
                      className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-white/[0.02]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-zinc-400 transition group-hover:bg-[#2563EB]/15 group-hover:text-blue-400">
                        <Icon size={15} />
                      </span>
                      <span className="flex-1 text-sm font-medium text-zinc-300 transition group-hover:text-white">
                        {action.label}
                      </span>
                      <ArrowRight
                        size={14}
                        className="text-zinc-700 transition group-hover:text-blue-400"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
