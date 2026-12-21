"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { apiRequest, ApiError } from "@/lib/api";
import {
  updateMyProfile,
  type AccountUser,
} from "@/lib/api/account";
import {
  getVerificationStatus,
  type VerificationStatus,
} from "@/lib/verification";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";
const labelClass = "mb-2 block text-sm text-zinc-300";
const errorClass = "mt-1.5 text-xs text-red-400";
const PHONE_REGEX = /^[+()\-.\s\d]{7,20}$/;

function initialsOf(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "A"
  );
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function LandlordProfilePage() {
  const { user } = useAuth();

  const [account, setAccount] = useState<AccountUser | null>(null);
  const [verification, setVerification] = useState<VerificationStatus | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [savedName, setSavedName] = useState("");
  const [savedPhone, setSavedPhone] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ fullName?: string; phone?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [meResponse, statusData] = await Promise.allSettled([
        apiRequest<{ success: boolean; data: { user: AccountUser } }>("/auth/me"),
        getVerificationStatus(),
      ]);

      if (meResponse.status === "fulfilled") {
        const me = meResponse.value.data.user;
        setAccount(me);
        setFullName(me.fullName ?? "");
        setPhone(me.phone ?? "");
        setSavedName(me.fullName ?? "");
        setSavedPhone(me.phone ?? "");
      } else {
        throw meResponse.reason;
      }

      if (statusData.status === "fulfilled") {
        setVerification(statusData.value);
      }
    } catch (error) {
      setLoadError(
        error instanceof ApiError
          ? error.message
          : "Unable to load your profile. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const isDirty =
    fullName.trim() !== savedName.trim() || phone.trim() !== savedPhone.trim();

  function validate(): boolean {
    const next: { fullName?: string; phone?: string } = {};
    if (!fullName.trim()) next.fullName = "Full name is required.";
    else if (fullName.trim().length < 2 || fullName.trim().length > 100)
      next.fullName = "Name must be between 2 and 100 characters.";
    if (phone.trim() && !PHONE_REGEX.test(phone.trim()))
      next.phone = "Enter a valid phone number.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSave() {
    if (isSaving || !isDirty) return;
    if (!validate()) return;

    setIsSaving(true);
    setNotice(null);
    try {
      const updated = await updateMyProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || "",
      });
      setAccount(updated);
      setSavedName(updated.fullName ?? "");
      setSavedPhone(updated.phone ?? "");
      setFullName(updated.fullName ?? "");
      setPhone(updated.phone ?? "");
      setNotice({ type: "success", text: "Profile updated successfully." });
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof ApiError
            ? error.message
            : "Unable to save your profile. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  const app = verification?.application;
  const displayName = account?.fullName ?? user?.fullName ?? "Agent";
  const professionalItems = [
    { label: "Specialization", value: app?.specialization },
    { label: "Years of experience", value: app?.yearsOfExperience },
    { label: "Operating location", value: app?.operatingLocation },
    { label: "Languages", value: app?.languages?.join(", ") },
  ].filter((item) => item.value !== undefined && item.value !== "");

  return (
    <DashboardShell
      title="My Profile"
      description="Manage your personal information and professional details on RentMe Osun."
      role="LANDLORD"
    >
      {isLoading ? (
        <div className="space-y-6">
          <div className="h-44 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]" />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-80 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]" />
            <div className="h-80 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]" />
          </div>
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300">
          {loadError}{" "}
          <button onClick={() => void load()} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Profile overview */}
          <section className={`${cardClass} p-6 sm:p-8`}>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-2xl font-extrabold text-white shadow-lg shadow-blue-600/25">
                {initialsOf(displayName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-bold text-white">{displayName}</h2>
                  <StatusPill status={account?.status ?? user?.status ?? "ACTIVE"} />
                  {verification?.identity.status === "VERIFIED" ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <BadgeCheck className="h-3 w-3" /> Verified landlord
                    </span>
                  ) : verification ? (
                    <StatusPill status={verification.identity.status} />
                  ) : null}
                </div>
                <div className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                  <p className="flex items-center gap-2 text-zinc-400">
                    <Mail className="h-4 w-4 text-blue-400" />
                    {account?.email ?? user?.email}
                  </p>
                  {(account?.phone ?? user?.phone) && (
                    <p className="flex items-center gap-2 text-zinc-400">
                      <Phone className="h-4 w-4 text-blue-400" />
                      {account?.phone ?? user?.phone}
                    </p>
                  )}
                  <p className="flex items-center gap-2 text-zinc-400">
                    <Briefcase className="h-4 w-4 text-blue-400" />
                    {account?.role ?? user?.role}
                  </p>
                  <p className="flex items-center gap-2 text-zinc-400">
                    <CalendarDays className="h-4 w-4 text-blue-400" />
                    Member since {formatDate(account?.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Personal information */}
            <section className={`${cardClass} p-6`}>
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Personal Information
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    Your name and contact number.
                  </p>
                </div>
                {isDirty && (
                  <span className="text-xs font-medium text-amber-300">
                    Unsaved changes
                  </span>
                )}
              </div>

              {notice && (
                <p
                  role="status"
                  className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
                    notice.type === "error"
                      ? "border-red-500/30 bg-red-500/10 text-red-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  }`}
                >
                  {notice.text}
                </p>
              )}

              <div className="space-y-4">
                <div>
                  <label htmlFor="profile-name" className={labelClass}>
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setNotice(null);
                    }}
                    className={inputClass}
                  />
                  {fieldErrors.fullName && (
                    <p className={errorClass}>{fieldErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="profile-phone" className={labelClass}>
                    Phone number{" "}
                    <span className="text-xs text-zinc-500">(optional)</span>
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setNotice(null);
                    }}
                    placeholder="+234 ..."
                    className={inputClass}
                  />
                  {fieldErrors.phone && (
                    <p className={errorClass}>{fieldErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Email address</label>
                  <div className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-black/40 px-4 py-3 text-sm text-zinc-400">
                    <Mail className="h-4 w-4 text-zinc-600" />
                    {account?.email ?? user?.email}
                    <span className="ml-auto text-xs text-zinc-600">
                      Contact support to change
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={isSaving || !isDirty}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </section>

            {/* Professional information (read-only — edited via Agency/Verification) */}
            <section className={`${cardClass} p-6`}>
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Professional Details
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    From your landlord verification profile.
                  </p>
                </div>
                <Link
                  href="/dashboard/verification"
                  className="text-xs font-semibold text-blue-400 transition hover:text-blue-300"
                >
                  Edit in Verification →
                </Link>
              </div>

              {professionalItems.length > 0 ? (
                <dl className="space-y-3">
                  {professionalItems.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-start justify-between gap-4 rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3"
                    >
                      <dt className="text-sm text-zinc-500">{item.label}</dt>
                      <dd className="text-right text-sm font-medium text-white">
                        {String(item.value)}
                      </dd>
                    </div>
                  ))}
                  {app?.biography && (
                    <div className="rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3">
                      <dt className="text-sm text-zinc-500">Biography</dt>
                      <dd className="mt-1 text-sm leading-6 text-zinc-300">
                        {app.biography}
                      </dd>
                    </div>
                  )}
                </dl>
              ) : (
                <div className="rounded-xl border border-zinc-800 bg-black/40 px-5 py-8 text-center">
                  <Briefcase className="mx-auto h-8 w-8 text-zinc-600" />
                  <p className="mt-3 text-sm text-zinc-400">
                    No professional details yet.
                  </p>
                  <Link
                    href="/dashboard/verification"
                    className="mt-3 inline-block text-sm font-semibold text-blue-400 hover:text-blue-300"
                  >
                    Complete verification →
                  </Link>
                </div>
              )}
            </section>
          </div>

          {/* Verification summary */}
          <section className={`${cardClass} p-6`}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                  <ShieldCheck className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Verification Status
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Managed by the RentMe Osun review team.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {verification ? (
                  <StatusPill status={verification.identity.status} />
                ) : (
                  <StatusPill status="NOT_SUBMITTED" />
                )}
                <Link
                  href="/dashboard/verification"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-white transition hover:border-blue-500 hover:bg-blue-500/10"
                >
                  Manage verification
                </Link>
              </div>
            </div>
            {verification?.identity.verifiedAt && (
              <p className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Verified on {formatDate(verification.identity.verifiedAt)}
              </p>
            )}
            {verification?.application?.informationRequested && (
              <p className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3 text-xs leading-6 text-amber-200/90">
                <span className="font-semibold">Action needed: </span>
                {verification.application.informationRequested}
              </p>
            )}
          </section>

          {/* Quick links */}
          <section className="grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: Globe,
                title: "Public profile",
                desc: "See how your profile appears to house seekers.",
                href: "/agents",
              },
              {
                icon: Clock,
                title: "Last sign-in",
                desc: formatDate(account?.lastLoginAt),
                href: null,
              },
              {
                icon: User,
                title: "Account security",
                desc: "Password and sessions in Settings.",
                href: "/dashboard/landlord/settings",
              },
            ].map((item) => {
              const Icon = item.icon;
              const inner = (
                <>
                  <Icon className="h-5 w-5 text-blue-400" />
                  <p className="mt-3 text-sm font-bold text-white">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    {item.desc}
                  </p>
                </>
              );
              const cls = `${cardClass} block p-5 transition hover:border-blue-500/40`;
              return item.href ? (
                <Link key={item.title} href={item.href} className={cls}>
                  {inner}
                </Link>
              ) : (
                <div key={item.title} className={cls}>
                  {inner}
                </div>
              );
            })}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
