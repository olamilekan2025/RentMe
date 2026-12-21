"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Save,
  ShieldCheck,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import { listDeals } from "@/lib/deals";
import { listReceivedEnquiries } from "@/lib/enquiries";
import { listMyProperties } from "@/lib/properties";
import {
  getVerificationStatus,
  updateVerificationProfile,
  type VerificationStatus,
} from "@/lib/verification";
import { useAuth } from "@/context/auth-context";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";
const labelClass = "mb-2 block text-sm text-zinc-300";
const errorClass = "mt-1.5 text-xs text-red-400";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AgencyFormState {
  agencyName: string;
  businessEmail: string;
  businessPhone: string;
  businessAddress: string;
  operatingLocation: string;
  agencyRegistration: string;
  professionalAssociation: string;
  specialization: string;
  yearsOfExperience: string;
  languages: string;
  biography: string;
}

const emptyForm: AgencyFormState = {
  agencyName: "",
  businessEmail: "",
  businessPhone: "",
  businessAddress: "",
  operatingLocation: "",
  agencyRegistration: "",
  professionalAssociation: "",
  specialization: "",
  yearsOfExperience: "",
  languages: "",
  biography: "",
};

function statusFromApplication(app?: VerificationStatus["application"]) {
  return {
    agencyName: app?.agencyName ?? "",
    businessEmail: app?.businessEmail ?? "",
    businessPhone: app?.businessPhone ?? "",
    businessAddress: app?.businessAddress ?? "",
    operatingLocation: app?.operatingLocation ?? "",
    agencyRegistration: app?.agencyRegistration ?? "",
    professionalAssociation: app?.professionalAssociation ?? "",
    specialization: app?.specialization ?? "",
    yearsOfExperience:
      app?.yearsOfExperience !== undefined
        ? String(app.yearsOfExperience)
        : "",
    languages: (app?.languages ?? []).join(", "),
    biography: app?.biography ?? "",
  };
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

export default function AgentAgencyPage() {
  const { user } = useAuth();

  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [form, setForm] = useState<AgencyFormState>(emptyForm);
  const [savedForm, setSavedForm] = useState<AgencyFormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof AgencyFormState, string>>>(
    {}
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [loadError, setLoadError] = useState("");

  const [listingCount, setListingCount] = useState<number | null>(null);
  const [availableCount, setAvailableCount] = useState<number | null>(null);
  const [enquiryCount, setEnquiryCount] = useState<number | null>(null);
  const [completedDeals, setCompletedDeals] = useState<number | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedForm),
    [form, savedForm]
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [statusData, properties, enquiries, deals] =
        await Promise.allSettled([
          getVerificationStatus(),
          listMyProperties(),
          listReceivedEnquiries(),
          listDeals(),
        ]);

      if (statusData.status === "fulfilled") {
        setStatus(statusData.value);
        const next = statusFromApplication(statusData.value.application);
        setForm(next);
        setSavedForm(next);
      } else {
        throw statusData.reason;
      }

      if (properties.status === "fulfilled") {
        setListingCount(properties.value.length);
        setAvailableCount(
          properties.value.filter((p) => p.status === "AVAILABLE").length
        );
      }
      if (enquiries.status === "fulfilled") {
        setEnquiryCount(enquiries.value.length);
      }
      if (deals.status === "fulfilled") {
        setCompletedDeals(
          deals.value.filter((d) => d.status === "COMPLETED").length
        );
      }
    } catch (error) {
      setLoadError(
        error instanceof ApiError
          ? error.message
          : "Unable to load your agency information. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function update(field: keyof AgencyFormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setNotice(null);
  }

  function validate(): boolean {
    const next: Partial<Record<keyof AgencyFormState, string>> = {};

    if (form.agencyName.trim().length > 150)
      next.agencyName = "Agency name must be under 150 characters.";

    if (form.businessEmail.trim() && !EMAIL_REGEX.test(form.businessEmail.trim()))
      next.businessEmail = "Enter a valid business email address.";
    else if (form.businessEmail.trim().length > 254)
      next.businessEmail = "Email must be under 254 characters.";

    if (form.businessPhone.trim().length > 20)
      next.businessPhone = "Phone must be under 20 characters.";

    if (form.businessAddress.trim().length > 300)
      next.businessAddress = "Address must be under 300 characters.";

    if (form.operatingLocation.trim().length > 150)
      next.operatingLocation = "Location must be under 150 characters.";

    if (form.agencyRegistration.trim().length > 150)
      next.agencyRegistration = "Registration number must be under 150 characters.";

    if (form.professionalAssociation.trim().length > 150)
      next.professionalAssociation =
        "Association name must be under 150 characters.";

    if (form.specialization.trim().length > 100)
      next.specialization = "Specialization must be under 100 characters.";

    if (form.yearsOfExperience.trim()) {
      const years = Number(form.yearsOfExperience);
      if (!Number.isInteger(years) || years < 0 || years > 80)
        next.yearsOfExperience = "Enter a whole number between 0 and 80.";
    }

    const languages = form.languages
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean);
    if (languages.length > 10 || languages.some((l) => l.length > 60))
      next.languages = "Up to 10 languages, 60 characters each.";

    if (form.biography.trim().length > 3000)
      next.biography = "Biography must be under 3,000 characters.";

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSave() {
    if (isSaving || !isDirty) return;
    if (!validate()) return;

    setIsSaving(true);
    setNotice(null);

    try {
      const languages = form.languages
        .split(",")
        .map((l) => l.trim())
        .filter(Boolean);

      const application = await updateVerificationProfile({
        agencyName: form.agencyName.trim() || undefined,
        businessEmail: form.businessEmail.trim() || undefined,
        businessPhone: form.businessPhone.trim() || undefined,
        businessAddress: form.businessAddress.trim() || undefined,
        operatingLocation: form.operatingLocation.trim() || undefined,
        agencyRegistration: form.agencyRegistration.trim() || undefined,
        professionalAssociation:
          form.professionalAssociation.trim() || undefined,
        specialization: form.specialization.trim() || undefined,
        yearsOfExperience: form.yearsOfExperience.trim()
          ? Number(form.yearsOfExperience)
          : undefined,
        languages: languages.length ? languages : undefined,
        biography: form.biography.trim() || undefined,
      });

      const next = statusFromApplication(application);
      setForm(next);
      setSavedForm(next);
      setNotice({
        type: "success",
        text: "Agency information saved successfully.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof ApiError
            ? error.message
            : "Unable to save your agency information. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell
        title="Agency Information"
        description="Manage your agency profile and the business information prospective clients see."
        role="AGENT"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
            />
          ))}
        </div>
        <div className="mt-6 h-96 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]" />
      </DashboardShell>
    );
  }

  if (loadError) {
    return (
      <DashboardShell
        title="Agency Information"
        description="Manage your agency profile and the business information prospective clients see."
        role="AGENT"
      >
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300">
          {loadError}{" "}
          <button
            onClick={() => {
              setIsLoading(true);
              void load();
            }}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      </DashboardShell>
    );
  }

  const app = status?.application;
  const displayName = form.agencyName.trim() || user?.fullName || "Your Agency";

  const summaryItems = [
    {
      icon: Building2,
      label: "Total Listings",
      value: listingCount,
    },
    {
      icon: BadgeCheck,
      label: "Available",
      value: availableCount,
    },
    {
      icon: MessageSquare,
      label: "Enquiries",
      value: enquiryCount,
    },
    {
      icon: CircleDollarSign,
      label: "Completed Deals",
      value: completedDeals,
    },
  ];

  return (
    <DashboardShell
      title="Agency Information"
      description="Manage your agency profile and the business information prospective clients see."
      role="AGENT"
    >
      <div className="space-y-6">
        {/* B. Agency Overview */}
        <section className={`${cardClass} p-6`}>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-xl font-extrabold text-white shadow-lg shadow-blue-600/25">
              {initialsOf(displayName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-bold text-white">{displayName}</h2>
                {status?.identity.status === "VERIFIED" && (
                  <StatusPill status="VERIFIED" />
                )}
                {status && status.identity.status !== "VERIFIED" && (
                  <StatusPill status={status.identity.status} />
                )}
              </div>
              <div className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                {form.businessEmail.trim() && (
                  <p className="flex items-center gap-2 text-zinc-400">
                    <Mail className="h-4 w-4 text-blue-400" />
                    {form.businessEmail.trim()}
                  </p>
                )}
                {form.businessPhone.trim() && (
                  <p className="flex items-center gap-2 text-zinc-400">
                    <Phone className="h-4 w-4 text-blue-400" />
                    {form.businessPhone.trim()}
                  </p>
                )}
                {(form.operatingLocation.trim() ||
                  form.businessAddress.trim()) && (
                  <p className="flex items-start gap-2 text-zinc-400 sm:col-span-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                    {[form.operatingLocation.trim(), form.businessAddress.trim()]
                      .filter(Boolean)
                      .join(" — ")}
                  </p>
                )}
                {form.agencyRegistration.trim() && (
                  <p className="flex items-center gap-2 text-zinc-400 sm:col-span-2">
                    <ClipboardList className="h-4 w-4 text-blue-400" />
                    Reg. {form.agencyRegistration.trim()}
                  </p>
                )}
              </div>
              {!form.agencyName.trim() && (
                <p className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3 text-sm text-amber-200/90">
                  No agency profile details yet — fill in the form below to
                  build your public agency presence.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* C. Agency Profile Form */}
        <section className={`${cardClass} p-6 sm:p-8`}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Agency Profile</h2>
              <p className="mt-1 text-sm text-zinc-500">
                These details appear on your public agent profile.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {isDirty && (
                <span className="text-xs font-medium text-amber-300">
                  Unsaved changes
                </span>
              )}
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={isSaving || !isDirty}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>

          {notice && (
            <p
              role="status"
              className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
                notice.type === "error"
                  ? "border-red-500/30 bg-red-500/10 text-red-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              }`}
            >
              {notice.text}
            </p>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="agency-name" className={labelClass}>
                Agency name
              </label>
              <input
                id="agency-name"
                type="text"
                maxLength={150}
                value={form.agencyName}
                onChange={(e) => update("agencyName", e.target.value)}
                placeholder="e.g. Osun Homes Realty"
                className={inputClass}
              />
              {errors.agencyName && <p className={errorClass}>{errors.agencyName}</p>}
            </div>

            <div>
              <label htmlFor="agency-location" className={labelClass}>
                Town / City &amp; State
              </label>
              <input
                id="agency-location"
                type="text"
                maxLength={150}
                value={form.operatingLocation}
                onChange={(e) => update("operatingLocation", e.target.value)}
                placeholder="e.g. Osogbo, Osun State"
                className={inputClass}
              />
              {errors.operatingLocation && (
                <p className={errorClass}>{errors.operatingLocation}</p>
              )}
            </div>

            <div>
              <label htmlFor="agency-email" className={labelClass}>
                Business email
              </label>
              <input
                id="agency-email"
                type="email"
                maxLength={254}
                value={form.businessEmail}
                onChange={(e) => update("businessEmail", e.target.value)}
                placeholder="office@agency.com"
                className={inputClass}
              />
              {errors.businessEmail && (
                <p className={errorClass}>{errors.businessEmail}</p>
              )}
            </div>

            <div>
              <label htmlFor="agency-phone" className={labelClass}>
                Business phone
              </label>
              <input
                id="agency-phone"
                type="tel"
                maxLength={20}
                value={form.businessPhone}
                onChange={(e) => update("businessPhone", e.target.value)}
                placeholder="+234 ..."
                className={inputClass}
              />
              {errors.businessPhone && (
                <p className={errorClass}>{errors.businessPhone}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="agency-address" className={labelClass}>
                Office address
              </label>
              <input
                id="agency-address"
                type="text"
                maxLength={300}
                value={form.businessAddress}
                onChange={(e) => update("businessAddress", e.target.value)}
                placeholder="Street, area, landmark"
                className={inputClass}
              />
              {errors.businessAddress && (
                <p className={errorClass}>{errors.businessAddress}</p>
              )}
            </div>

            <div>
              <label htmlFor="agency-registration" className={labelClass}>
                Registration / licence number
              </label>
              <input
                id="agency-registration"
                type="text"
                maxLength={150}
                value={form.agencyRegistration}
                onChange={(e) => update("agencyRegistration", e.target.value)}
                placeholder="Optional"
                className={inputClass}
              />
              {errors.agencyRegistration && (
                <p className={errorClass}>{errors.agencyRegistration}</p>
              )}
            </div>

            <div>
              <label htmlFor="agency-association" className={labelClass}>
                Professional association
              </label>
              <input
                id="agency-association"
                type="text"
                maxLength={150}
                value={form.professionalAssociation}
                onChange={(e) =>
                  update("professionalAssociation", e.target.value)
                }
                placeholder="Optional"
                className={inputClass}
              />
              {errors.professionalAssociation && (
                <p className={errorClass}>{errors.professionalAssociation}</p>
              )}
            </div>

            <div>
              <label htmlFor="agency-specialization" className={labelClass}>
                Specialization
              </label>
              <input
                id="agency-specialization"
                type="text"
                maxLength={100}
                value={form.specialization}
                onChange={(e) => update("specialization", e.target.value)}
                placeholder="e.g. Residential rentals"
                className={inputClass}
              />
              {errors.specialization && (
                <p className={errorClass}>{errors.specialization}</p>
              )}
            </div>

            <div>
              <label htmlFor="agency-years" className={labelClass}>
                Years of experience
              </label>
              <input
                id="agency-years"
                type="number"
                min={0}
                max={80}
                value={form.yearsOfExperience}
                onChange={(e) => update("yearsOfExperience", e.target.value)}
                placeholder="e.g. 5"
                className={inputClass}
              />
              {errors.yearsOfExperience && (
                <p className={errorClass}>{errors.yearsOfExperience}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="agency-languages" className={labelClass}>
                Languages{" "}
                <span className="text-xs text-zinc-500">
                  (comma-separated, up to 10)
                </span>
              </label>
              <input
                id="agency-languages"
                type="text"
                value={form.languages}
                onChange={(e) => update("languages", e.target.value)}
                placeholder="e.g. English, Yoruba"
                className={inputClass}
              />
              {errors.languages && <p className={errorClass}>{errors.languages}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="agency-bio" className={labelClass}>
                Agency description
              </label>
              <textarea
                id="agency-bio"
                rows={5}
                maxLength={3000}
                value={form.biography}
                onChange={(e) => update("biography", e.target.value)}
                placeholder="Tell prospective clients about your agency, the areas you cover and what makes you different..."
                className={`${inputClass} resize-none`}
              />
              <div className="mt-1.5 flex justify-between text-xs text-zinc-600">
                {errors.biography ? (
                  <p className={errorClass}>{errors.biography}</p>
                ) : (
                  <span />
                )}
                <span>{form.biography.length}/3000</span>
              </div>
            </div>
          </div>

          <p className="mt-6 rounded-xl border border-zinc-800 bg-black/40 px-4 py-3 text-xs leading-6 text-zinc-500">
            Verification status and review decisions are managed by the
            RentMe Osun team and can&apos;t be changed here. Profile changes
            may be reviewed as part of your verification.
          </p>
        </section>

        {/* D. Branding note + E. Verification status */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className={`${cardClass} p-6`}>
            <h2 className="text-lg font-bold text-white">Agency Branding</h2>
            <div className="mt-5 flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 text-sm font-extrabold text-white">
                {initialsOf(displayName)}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {displayName}
                </p>
                <p className="text-xs text-zinc-500">Logo preview</p>
              </div>
            </div>
            <p className="mt-4 rounded-xl border border-zinc-800 bg-black/40 px-4 py-3 text-xs leading-6 text-zinc-500">
              Logo upload isn&apos;t available yet — the backend doesn&apos;t
              support agency logo storage. Your initials are shown as a
              placeholder until that capability is added.
            </p>
          </section>

          <section className={`${cardClass} p-6`}>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-white">
                Verification Status
              </h2>
              <Link
                href="/dashboard/agent/verification"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 transition hover:text-blue-300"
              >
                Manage verification
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3">
                <span className="text-sm text-zinc-400">Account</span>
                {status && <StatusPill status={status.account.status} />}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3">
                <span className="text-sm text-zinc-400">Identity</span>
                {status && <StatusPill status={status.identity.status} />}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3">
                <span className="text-sm text-zinc-400">Professional</span>
                {status && <StatusPill status={status.professional.status} />}
              </div>
            </div>
            {(app?.informationRequested || app?.rejectionReason) && (
              <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3 text-xs leading-6 text-amber-200/90">
                {app.informationRequested && (
                  <p>
                    <span className="font-semibold">Information requested: </span>
                    {app.informationRequested}
                  </p>
                )}
                {app.rejectionReason && (
                  <p className="mt-1">
                    <span className="font-semibold">Review feedback: </span>
                    {app.rejectionReason}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>

        {/* F. Business Summary */}
        <section className={`${cardClass} p-6`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
              <ShieldCheck className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Business Summary
              </h2>
              <p className="text-xs text-zinc-500">
                Live figures from your account activity.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summaryItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-4 rounded-xl border border-zinc-800/60 bg-black/40 px-5 py-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10">
                    <Icon className="h-4 w-4 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-white">
                      {item.value ?? "—"}
                    </p>
                    <p className="text-xs text-zinc-500">{item.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-zinc-600">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            Counts reflect your listings, received enquiries and completed
            deals.
          </p>
        </section>
      </div>
    </DashboardShell>
  );
}
