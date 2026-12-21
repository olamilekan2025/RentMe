
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  Home,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { useAuth, type UserRole } from "@/context/auth-context";
import { getUnreadNotificationCount } from "@/lib/api/notifications";
import {
  dashboardNavigation,
  roleLabels,
} from "@/config/dashboard-navigation";

interface DashboardShellProps {
  children: ReactNode;
  title: string;
  description?: string;
  role?: UserRole;
}

export default function DashboardShell({
  children,
  title,
  description,
  role,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const avatarMenuRef = useRef<HTMLDivElement>(null);

  // Close avatar dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    if (!avatarMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        avatarMenuRef.current &&
        !avatarMenuRef.current.contains(event.target as Node)
      ) {
        setAvatarMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAvatarMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [avatarMenuOpen]);

  const activeRole = role || user?.role || "USER";
  const navigation = dashboardNavigation[activeRole];
  const roleLabel = roleLabels[activeRole];

  const homeHref = `/dashboard/${
    activeRole === "SUPER_ADMIN"
      ? "admin"
      : activeRole.toLowerCase()
  }`;

  const notificationsHref =
    navigation
      .flatMap((group) => group.items)
      .find((item) => item.label === "Notifications")?.href ??
    `${homeHref}/notifications`;

  // Poll the real unread count from the backend; refresh on navigation so
  // mark-read/delete actions on the notifications page update the badge.
  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;

    async function refreshCount() {
      try {
        const count = await getUnreadNotificationCount();
        if (!cancelled) setUnreadCount(count);
      } catch {
        // Badge is best-effort — never block the dashboard on this.
      }
    }

    void refreshCount();
    const interval = window.setInterval(refreshCount, 30_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [user, pathname]);

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U";

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();
      setAvatarMenuOpen(false);
      setLogoutModalOpen(false);
      router.replace("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  function renderNavigation() {
    return navigation.map((group) => (
      <div key={group.title} className="mb-7">
        <p className="mb-3 px-4 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-600">
          {group.title}
        </p>

        <div className="space-y-1">
          {group.items.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== homeHref &&
                pathname.startsWith(`${item.href}/`));

            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-[#2563EB]/15 text-blue-400"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Icon
                  size={18}
                  className={
                    isActive
                      ? "text-blue-400"
                      : "text-zinc-500 group-hover:text-white"
                  }
                />

                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    ));
  }

  function renderUserInfo() {
    return (
      <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/[0.04] p-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-sm font-bold text-blue-400">
          {initials}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {user?.fullName || "My Account"}
          </p>

          <p className="truncate text-xs text-zinc-500">
            {user?.email}
          </p>
        </div>
      </div>
    );
  }

  function renderLogoutButton() {
    return (
      <button
        type="button"
        onClick={() => setLogoutModalOpen(true)}
        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400"
      >
        <LogOut size={18} />

        {isLoggingOut ? "Logging out..." : "Log out"}
      </button>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">

      {/* =====================================
          DESKTOP SIDEBAR
      ====================================== */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/10 bg-[#080808] lg:flex">

        {/* Brand */}
        <Link
          href="/"
          className="flex h-20 shrink-0 items-center gap-3 border-b border-white/10 px-6"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]">
            <Building2 size={22} className="text-white" />
          </div>

          <div>
            <p className="text-base font-bold tracking-tight">
              RentMe <span className="text-blue-500">Osun</span>
            </p>

            <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              {roleLabel}
            </p>
          </div>
        </Link>

        {/* Grouped Navigation */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-7">
          {renderNavigation()}
        </div>

        {/* Account and Logout */}
        <div className="shrink-0 border-t border-white/10 p-4">
          {renderUserInfo()}
          {renderLogoutButton()}
        </div>
      </aside>

      {/* =====================================
          MOBILE NAVIGATION
      ====================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">

          {/* Overlay */}
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-black/80"
          />

          {/* Mobile Sidebar */}
          <aside className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col border-r border-white/10 bg-[#080808]">

            {/* Mobile Brand */}
            <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-5">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-bold"
              >
                RentMe <span className="text-blue-500">Osun</span>
              </Link>

              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={21} />
              </button>
            </div>

            {/* Mobile Navigation */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-7">
              {renderNavigation()}
            </div>

            {/* Mobile Account and Logout */}
            <div className="shrink-0 border-t border-white/10 p-4">
              {renderUserInfo()}
              {renderLogoutButton()}
            </div>
          </aside>
        </div>
      )}

      {/* =====================================
          MAIN CONTENT
      ====================================== */}
      <div className="min-h-screen lg:pl-64">

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-black/90 px-5 backdrop-blur-xl sm:px-8">

          <div className="flex items-center gap-3">

            {/* Mobile Menu Button */}
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-white/10 p-2 text-zinc-300 transition hover:bg-white/10 lg:hidden"
            >
              <Menu size={21} />
            </button>

            {/* Page Heading */}
            <div>
              <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                {title}
              </h1>

              {description && (
                <p className="hidden text-xs text-zinc-500 sm:block">
                  {description}
                </p>
              )}
            </div>
          </div>

          {/* Notification Bell + User Avatar */}
          <div className="flex items-center gap-2">
            <Link
              href={notificationsHref}
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
              }
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white ring-2 ring-black">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>

          <div ref={avatarMenuRef} className="relative">
            <button
              type="button"
              aria-label="Account menu"
              aria-expanded={avatarMenuOpen}
              onClick={() => setAvatarMenuOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-sm font-bold text-blue-400 transition hover:border-white/20 hover:bg-white/10"
            >
              {initials}
            </button>

            {avatarMenuOpen && (
              <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0A] p-1.5 shadow-2xl">
                <Link
                  href="/"
                  onClick={() => {
                    setAvatarMenuOpen(false);
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
                >
                  <Home size={17} className="text-zinc-500" />
                  Back to public page
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setAvatarMenuOpen(false);
                    setLogoutModalOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-red-500/10 hover:text-red-400"
                >
                  <LogOut size={17} className="text-zinc-500" />
                  Logout
                </button>
              </div>
            )}
          </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1600px] p-5 sm:p-8">
          {children}
        </main>
      </div>

      {/* =====================================
          LOGOUT CONFIRMATION MODAL
      ====================================== */}
      {logoutModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Log out confirmation"
        >
          <button
            type="button"
            aria-label="Close logout confirmation"
            onClick={() => !isLoggingOut && setLogoutModalOpen(false)}
            className="absolute inset-0"
          />

          <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
              <LogOut size={22} className="text-red-400" />
            </div>

            <h2 className="mt-4 text-lg font-bold text-white">
              Log out of your account?
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              You will need to sign in again to access your {roleLabel}{" "}
              dashboard.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                disabled={isLoggingOut}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut size={16} />
                {isLoggingOut ? "Logging out..." : "Log out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
