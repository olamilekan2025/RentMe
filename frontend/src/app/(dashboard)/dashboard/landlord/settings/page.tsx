"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Monitor,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  changeMyPassword,
  getNotificationPreferences,
  listMySessions,
  revokeMySession,
  revokeOtherSessions,
  updateNotificationPreferences,
  type NotificationPreferences,
  type UserSession,
} from "@/lib/api/account";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 pr-11 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";
const labelClass = "mb-2 block text-sm text-zinc-300";
const errorClass = "mt-1.5 text-xs text-red-400";

const NOTIFICATION_ITEMS: Array<{
  key: keyof NotificationPreferences;
  title: string;
  description: string;
}> = [
  {
    key: "emailEnabled",
    title: "Email notifications",
    description:
      "Master switch for all account emails. Transactional emails like password resets are always sent.",
  },
  {
    key: "accountUpdates",
    title: "Account & application updates",
    description:
      "Emails about your landlord or agent application status and account changes.",
  },
  {
    key: "verificationUpdates",
    title: "Verification updates",
    description:
      "Emails when your identity or professional verification is reviewed.",
  },
  {
    key: "securityAlerts",
    title: "Security alerts",
    description:
      "Important security notices about your account and sessions.",
  },
];

function formatDateTime(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function sessionDevice(userAgent?: string) {
  if (!userAgent) return "Unknown device";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(userAgent)
    ? "Windows"
    : /Mac OS/.test(userAgent)
      ? "macOS"
      : /Android/.test(userAgent)
        ? "Android"
        : /iPhone|iPad/.test(userAgent)
          ? "iOS"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "Unknown OS";
  return `${browser} · ${os}`;
}

export default function LandlordSettingsPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [activeSection, setActiveSection] = useState("security");

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Notification preferences
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [isPrefsLoading, setIsPrefsLoading] = useState(true);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [prefsNotice, setPrefsNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [prefsDirty, setPrefsDirty] = useState(false);

  // Sessions
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [isSessionsLoading, setIsSessionsLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingOthers, setIsRevokingOthers] = useState(false);

  const loadPrefs = useCallback(async () => {
    setIsPrefsLoading(true);
    try {
      setPrefs(await getNotificationPreferences());
    } catch {
      setPrefsNotice({
        type: "error",
        text: "Unable to load notification preferences.",
      });
    } finally {
      setIsPrefsLoading(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setIsSessionsLoading(true);
    setSessionError("");
    try {
      setSessions(await listMySessions());
    } catch (error) {
      setSessionError(
        error instanceof ApiError
          ? error.message
          : "Unable to load your sessions."
      );
    } finally {
      setIsSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPrefs();
    void loadSessions();
  }, [loadPrefs, loadSessions]);

  async function handleChangePassword() {
    if (isChangingPassword) return;

    const next: typeof passwordErrors = {};
    if (!currentPassword) next.currentPassword = "Enter your current password.";
    if (newPassword.length < 8)
      next.newPassword = "Password must be at least 8 characters.";
    else if (!/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword))
      next.newPassword = "Include lowercase, uppercase and a number.";
    if (newPassword !== confirmPassword)
      next.confirmPassword = "Passwords do not match.";

    setPasswordErrors(next);
    if (Object.keys(next).length > 0) return;

    setIsChangingPassword(true);
    setPasswordNotice(null);
    try {
      await changeMyPassword({ currentPassword, newPassword });
      setPasswordNotice({
        type: "success",
        text: "Password changed — please sign in again.",
      });
      // All sessions were revoked server-side; clear local auth and redirect.
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        void logout().finally(() => router.push("/login"));
      }, 1200);
    } catch (error) {
      setPasswordNotice({
        type: "error",
        text:
          error instanceof ApiError
            ? error.message
            : "Unable to change your password. Please try again.",
      });
    } finally {
      setIsChangingPassword(false);
    }
  }

  function togglePref(key: keyof NotificationPreferences) {
    if (!prefs) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setPrefsDirty(true);
    setPrefsNotice(null);
  }

  async function savePrefs() {
    if (!prefs || isSavingPrefs) return;
    setIsSavingPrefs(true);
    setPrefsNotice(null);
    try {
      const saved = await updateNotificationPreferences(prefs);
      setPrefs(saved);
      setPrefsDirty(false);
      setPrefsNotice({
        type: "success",
        text: "Notification preferences saved.",
      });
    } catch (error) {
      setPrefsNotice({
        type: "error",
        text:
          error instanceof ApiError
            ? error.message
            : "Unable to save preferences. Please try again.",
      });
      await loadPrefs();
    } finally {
      setIsSavingPrefs(false);
    }
  }

  async function handleRevokeSession(id: string) {
    if (revokingId) return;
    setRevokingId(id);
    try {
      await revokeMySession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch (error) {
      setSessionError(
        error instanceof ApiError ? error.message : "Unable to revoke session."
      );
    } finally {
      setRevokingId(null);
    }
  }

  async function handleRevokeOthers() {
    if (isRevokingOthers) return;
    setIsRevokingOthers(true);
    try {
      await revokeOtherSessions();
      await loadSessions();
    } catch (error) {
      setSessionError(
        error instanceof ApiError
          ? error.message
          : "Unable to revoke other sessions."
      );
    } finally {
      setIsRevokingOthers(false);
    }
  }

  const sections = [
    { id: "security", label: "Security", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "sessions", label: "Active Sessions", icon: Monitor },
    { id: "account", label: "Account", icon: ShieldCheck },
  ];

  const otherSessions = sessions.filter((s) => !s.isCurrent);

  return (
    <DashboardShell
      title="Account Settings"
      description="Manage your account preferences, security and notification settings."
      role="LANDLORD"
    >
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        {/* Section nav */}
        <nav className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          {sections.map((section) => {
            const Icon = section.icon;
            const active = activeSection === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveSection(section.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? "border-blue-500/50 bg-blue-500/10 text-white"
                    : "border-zinc-800 bg-[#0A0A0A] text-zinc-400 hover:border-zinc-700 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {section.label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-6">
          {/* Security */}
          {activeSection === "security" && (
            <section className={`${cardClass} p-6 sm:p-8`}>
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                  <KeyRound className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Change Password
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Use at least 8 characters with uppercase, lowercase and a
                    number.
                  </p>
                </div>
              </div>

              {passwordNotice && (
                <p
                  role="status"
                  className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
                    passwordNotice.type === "error"
                      ? "border-red-500/30 bg-red-500/10 text-red-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  }`}
                >
                  {passwordNotice.text}
                </p>
              )}

              <div className="max-w-md space-y-4">
                <div>
                  <label htmlFor="current-password" className={labelClass}>
                    Current password
                  </label>
                  <div className="relative">
                    <input
                      id="current-password"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        setPasswordNotice(null);
                      }}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords((v) => !v)}
                      aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                    >
                      {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {passwordErrors.currentPassword && (
                    <p className={errorClass}>{passwordErrors.currentPassword}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="new-password" className={labelClass}>
                    New password
                  </label>
                  <input
                    id="new-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPasswordNotice(null);
                    }}
                    className={inputClass}
                  />
                  {passwordErrors.newPassword && (
                    <p className={errorClass}>{passwordErrors.newPassword}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirm-password" className={labelClass}>
                    Confirm new password
                  </label>
                  <input
                    id="confirm-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setPasswordNotice(null);
                    }}
                    className={inputClass}
                  />
                  {passwordErrors.confirmPassword && (
                    <p className={errorClass}>{passwordErrors.confirmPassword}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => void handleChangePassword()}
                    disabled={isChangingPassword}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isChangingPassword ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <KeyRound className="h-4 w-4" />
                    )}
                    {isChangingPassword ? "Updating..." : "Update Password"}
                  </button>
                  <Link
                    href="/forgot-password"
                    className="text-sm font-semibold text-blue-400 transition hover:text-blue-300"
                  >
                    Forgot your password?
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Notifications */}
          {activeSection === "notifications" && (
            <section className={`${cardClass} p-6 sm:p-8`}>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                    <Bell className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      Notification Preferences
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Choose which account emails you receive.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void savePrefs()}
                  disabled={isSavingPrefs || !prefsDirty || isPrefsLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSavingPrefs ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  {isSavingPrefs ? "Saving..." : "Save Preferences"}
                </button>
              </div>

              {prefsNotice && (
                <p
                  role="status"
                  className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
                    prefsNotice.type === "error"
                      ? "border-red-500/30 bg-red-500/10 text-red-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  }`}
                >
                  {prefsNotice.text}
                </p>
              )}

              {isPrefsLoading ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-16 animate-pulse rounded-xl bg-[#0F0F10]"
                    />
                  ))}
                </div>
              ) : prefs ? (
                <div className="space-y-3">
                  {NOTIFICATION_ITEMS.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800/60 bg-black/40 px-5 py-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-zinc-500">
                          {item.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={prefs[item.key]}
                        onClick={() => togglePref(item.key)}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                          prefs[item.key] ? "bg-blue-600" : "bg-zinc-700"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                            prefs[item.key] ? "translate-x-[22px]" : "translate-x-0.5"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                  <p className="pt-2 text-xs leading-6 text-zinc-600">
                    In-app notifications and additional categories (enquiries,
                    listings, deals, commissions) aren&apos;t implemented yet —
                    only the email preferences above are active.
                  </p>
                </div>
              ) : null}
            </section>
          )}

          {/* Sessions */}
          {activeSection === "sessions" && (
            <section className={`${cardClass} p-6 sm:p-8`}>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                    <Monitor className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      Active Sessions
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Devices currently signed in to your account.
                    </p>
                  </div>
                </div>
                {otherSessions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleRevokeOthers()}
                    disabled={isRevokingOthers}
                    className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-60"
                  >
                    {isRevokingOthers ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="h-4 w-4" />
                    )}
                    Sign out other devices
                  </button>
                )}
              </div>

              {sessionError && (
                <p className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {sessionError}
                </p>
              )}

              {isSessionsLoading ? (
                <div className="space-y-3">
                  {[0, 1].map((i) => (
                    <div
                      key={i}
                      className="h-20 animate-pulse rounded-xl bg-[#0F0F10]"
                    />
                  ))}
                </div>
              ) : sessions.length === 0 ? (
                <p className="rounded-xl border border-zinc-800 bg-black/40 px-5 py-8 text-center text-sm text-zinc-500">
                  No active sessions found.
                </p>
              ) : (
                <div className="space-y-3">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800/60 bg-black/40 px-5 py-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10">
                          {session.userAgent &&
                          /Mobile|Android|iPhone/i.test(session.userAgent) ? (
                            <Smartphone className="h-4 w-4 text-blue-400" />
                          ) : (
                            <Monitor className="h-4 w-4 text-blue-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {sessionDevice(session.userAgent)}
                            {session.isCurrent && (
                              <span className="ml-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                This device
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500">
                            {session.ipAddress ?? "Unknown IP"} · Signed in{" "}
                            {formatDateTime(session.createdAt)}
                          </p>
                        </div>
                      </div>
                      {!session.isCurrent && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeSession(session.id)}
                          disabled={revokingId === session.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-red-500/50 hover:text-red-300 disabled:opacity-60"
                        >
                          {revokingId === session.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Account */}
          {activeSection === "account" && (
            <section className={`${cardClass} p-6 sm:p-8`}>
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                  <ShieldCheck className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Account Status</h2>
                  <p className="text-xs text-zinc-500">
                    Account restrictions are managed by the RentMe Osun team.
                  </p>
                </div>
              </div>

              <div className="max-w-md space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-zinc-800/60 bg-black/40 px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-white">Status</p>
                    <p className="text-xs text-zinc-500">
                      {user?.email}
                    </p>
                  </div>
                  <StatusPill status={user?.status ?? "ACTIVE"} />
                </div>
                <p className="rounded-xl border border-zinc-800 bg-black/40 px-5 py-4 text-sm leading-7 text-zinc-400">
                  Your account status is controlled by the platform
                  administrators. If your account is pending review,
                  suspended, or rejected, contact support through the{" "}
                  <Link href="/contact" className="font-semibold text-blue-400 hover:text-blue-300">
                    Contact page
                  </Link>{" "}
                  for assistance.
                </p>
                <div className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-black/40 px-5 py-4">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" />
                  <p className="text-xs leading-6 text-zinc-500">
                    Account deactivation and deletion aren&apos;t available
                    self-service yet. To request account closure, contact the
                    RentMe Osun team via the Contact page.
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
