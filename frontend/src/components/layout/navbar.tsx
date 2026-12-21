
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  House,
  Home,
  LayoutGrid,
  MapPin,
  Info,
  Phone,
  Search,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  CircleHelp,
  LogIn,
  MoreHorizontal,
  UserPlus,
  X,
  LogOut,
  Loader2,
  LayoutDashboard,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";

const desktopLinks = [
  { label: "Home", href: "/" },
  { label: "Properties", href: "/properties" },
  { label: "Locations", href: "/locations" },
  { label: "Agents", href: "/agents" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "FAQ", href: "/faq" },
];

const mobileLinks = [
  { label: "Home", href: "/", icon: Home },
  { label: "Properties", href: "/properties", icon: LayoutGrid },
  { label: "Locations", href: "/locations", icon: MapPin },
  { label: "Agents", href: "/agents", icon: House },
];

const moreLinks = [
  {
    label: "About",
    href: "/about",
    icon: Info,
    description: "Learn about RentMe Osun",
  },
  {
    label: "Contact",
    href: "/contact",
    icon: Phone,
    description: "Talk to our team",
  },
  {
    label: "FAQ",
    href: "/faq",
    icon: CircleHelp,
    description: "Answers to common questions",
  },
];

const EASE = "ease-[cubic-bezier(0.32,0.72,0,1)]";

function Logo({
  size = "md",
  onClick,
}: {
  size?: "sm" | "md";
  onClick?: () => void;
}) {
  const box = size === "md" ? "h-11 w-11" : "h-10 w-10";
  const icon = size === "md" ? 25 : 22;
  const text = size === "md" ? "text-xl" : "text-lg";

  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="RentMe Osun home"
      className="group flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/30"
    >
      <span
        className={`flex ${box} items-center justify-center rounded-xl bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white shadow-lg shadow-[#2563EB]/30 ring-1 ring-inset ring-white/25 transition-transform duration-300 group-hover:scale-105`}
      >
        <House size={icon} strokeWidth={2.2} />
      </span>

      <span
        className={`${text} whitespace-nowrap font-extrabold tracking-tight text-white`}
      >
        RentMe <span className="text-[#3B82F6]">Osun</span>
      </span>
    </Link>
  );
}

function getInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function Navbar({
  unreadCount = 0,
}: {
  unreadCount?: number;
}) {
  void unreadCount;

  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const accountMenuRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const [indicator, setIndicator] = useState({
    left: 0,
    width: 0,
    show: false,
  });

  const isActive = useCallback(
    (href: string) =>
      href === "/"
        ? pathname === "/"
        : pathname === href || pathname.startsWith(`${href}/`),
    [pathname]
  );

  // Dashboard destination.
  // Update this later if your dashboard routes use role-specific paths.
  const dashboardHref = "/dashboard";

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();
      setAccountMenuOpen(false);
      setMoreOpen(false);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Close account dropdown when clicking outside.
  useEffect(() => {
    if (!accountMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [accountMenuOpen]);

  // Scroll state.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);

    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Desktop sliding navigation indicator.
  const activeHref =
    desktopLinks.find((link) => isActive(link.href))?.href ?? null;

  const targetHref = hovered ?? activeHref;

  const measure = useCallback(() => {
    const el = targetHref ? linkRefs.current[targetHref] : null;

    if (!el) {
      setIndicator((prev) => ({ ...prev, show: false }));
      return;
    }

    setIndicator({
      left: el.offsetLeft,
      width: el.offsetWidth,
      show: true,
    });
  }, [targetHref]);

  useEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const onResize = () => measure();

    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(measure);

    const animationFrame = requestAnimationFrame(() => {
      setReady(true);
    });

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(animationFrame);
    };
  }, [measure]);

  // Mobile navigation.
  const moreActive = moreLinks.some((link) => isActive(link.href));

  const mainIndex = mobileLinks.findIndex((link) => isActive(link.href));

  const mobileIndex =
    mainIndex >= 0
      ? mainIndex
      : moreActive || moreOpen
        ? mobileLinks.length
        : -1;

  // Close mobile menu after navigation.
  useEffect(() => {
    setMoreOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  // Close More menu with Escape.
  useEffect(() => {
    if (!moreOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  // Prevent background scrolling while More menu is open.
  useEffect(() => {
    if (!moreOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [moreOpen]);

  return (
    <>
      {/* MOBILE TOP BAR */}

      <header
        className={`fixed inset-x-0 top-0 z-50 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl transition-colors duration-300 lg:hidden ${
          scrolled
            ? "border-white/10 bg-black/90"
            : "border-transparent bg-black/60"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo size="sm" onClick={() => setMoreOpen(false)} />

          <Link
            href="/properties"
            onClick={() => setMoreOpen(false)}
            aria-label="Search properties"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white transition hover:border-[#3B82F6]/40 hover:bg-[#2563EB]/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/30"
          >
            <Search size={19} />
          </Link>
        </div>
      </header>

      {/* DESKTOP NAVBAR */}

      <header
        className={`sticky top-0 z-50 hidden border-b backdrop-blur-xl transition-all duration-300 lg:block ${
          scrolled
            ? "border-white/10 bg-black/90 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)]"
            : "border-transparent bg-black/60"
        }`}
      >
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#3B82F6]/50 to-transparent transition-opacity duration-300 ${
            scrolled ? "opacity-100" : "opacity-0"
          }`}
        />

        <div
          className={`mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-8 transition-[height] duration-300 ${
            scrolled ? "h-[72px]" : "h-20"
          }`}
        >
          <div className="justify-self-start">
            <Logo />
          </div>

          {/* CENTER NAVIGATION */}

          <nav
            aria-label="Primary navigation"
            onMouseLeave={() => setHovered(null)}
            className="relative flex items-center rounded-full border border-white/10 bg-white/[0.03] p-1 shadow-inner shadow-black/40"
          >
            <span
              aria-hidden
              style={{
                transform: `translateX(${indicator.left}px)`,
                width: indicator.width,
              }}
              className={`absolute bottom-1 left-0 top-1 rounded-full bg-[#2563EB]/20 ring-1 ring-inset ring-[#3B82F6]/30 ${
                ready
                  ? `transition-[transform,width,opacity] duration-300 ${EASE}`
                  : ""
              } ${indicator.show ? "opacity-100" : "opacity-0"}`}
            />

            {desktopLinks.map((link) => {
              const active = isActive(link.href);
              const lit = targetHref === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  ref={(el) => {
                    linkRefs.current[link.href] = el;
                  }}
                  aria-current={active ? "page" : undefined}
                  onMouseEnter={() => setHovered(link.href)}
                  onFocus={() => setHovered(link.href)}
                  onBlur={() => setHovered(null)}
                  className={`relative z-10 whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 xl:px-3.5 xl:text-sm ${
                    lit
                      ? active && !hovered
                        ? "text-[#93C5FD]"
                        : "text-white"
                      : "text-[#A1A1AA] hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* DESKTOP ACCOUNT ACTIONS */}

          <div className="flex items-center justify-self-end">
            {isLoading ? (
              <span className="flex items-center gap-2 px-4 py-2.5 text-sm text-[#71717A]">
                <Loader2 size={15} className="animate-spin" />
                Loading...
              </span>
            ) : user ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() =>
                    setAccountMenuOpen((open) => !open)
                  }
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-2 pr-3 transition hover:border-[#3B82F6]/50 hover:bg-white/[0.07] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-sm font-bold text-white ring-2 ring-[#3B82F6]/20">
                    {getInitials(user.fullName)}
                  </span>

                  <span className="max-w-[115px] truncate text-sm font-medium text-white">
                    {user.fullName.split(" ")[0]}
                  </span>

                  <ChevronDown
                    size={15}
                    className={`text-[#A1A1AA] transition-transform ${
                      accountMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+12px)] z-[60] w-64 overflow-hidden rounded-2xl border border-white/10 bg-[#0D0D0F] p-2 shadow-2xl shadow-black/60"
                  >
                    <div className="border-b border-white/10 px-3 py-3">
                      <p className="truncate text-sm font-semibold text-white">
                        {user.fullName}
                      </p>
                      <p className="mt-1 truncate text-xs text-[#A1A1AA]">
                        {user.email}
                      </p>
                    </div>

                    <Link
                      href={dashboardHref}
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#E4E4E7] transition hover:bg-[#2563EB]/15 hover:text-[#93C5FD]"
                    >
                      <LayoutDashboard size={18} />
                      Back to Dashboard
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      disabled={isLoggingOut}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isLoggingOut ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <LogOut size={18} />
                      )}
                      {isLoggingOut ? "Logging out..." : "Log out"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2.5 text-sm font-medium text-[#E4E4E7] transition hover:bg-white/5 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60"
                >
                  Log in
                </Link>

                <Link
                  href="/register"
                  className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#2563EB]/30 ring-1 ring-inset ring-white/20 transition-all duration-300 hover:-translate-y-0.5 hover:from-[#60A5FA] hover:to-[#3B82F6] hover:shadow-xl hover:shadow-[#2563EB]/40 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#3B82F6]/40 active:translate-y-0 active:scale-[0.98]"
                >
                  Get Started
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-300 group-hover:translate-x-0.5"
                  />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE TOP BAR SPACER */}

      <div className="h-[calc(4rem+env(safe-area-inset-top))] lg:hidden" />

      {/* MOBILE FLOATING DOCK */}

      <nav
        aria-label="Mobile primary navigation"
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 lg:hidden"
      >
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0A]/95 shadow-2xl shadow-black/70 backdrop-blur-xl">
          <div className="relative grid grid-cols-5">
            <span
              aria-hidden
              style={{
                transform: `translateX(${Math.max(mobileIndex, 0) * 100}%)`,
              }}
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/5 transition-[transform,opacity] duration-300 ${EASE} ${
                mobileIndex < 0 ? "opacity-0" : "opacity-100"
              }`}
            >
              <span className="absolute left-1/2 top-0 h-[3px] w-9 -translate-x-1/2 rounded-b-full bg-[#3B82F6] shadow-[0_0_14px_2px_rgba(59,130,246,0.7)]" />
              <span className="absolute inset-0 bg-gradient-to-b from-[#2563EB]/20 to-transparent" />
            </span>

            {mobileLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className="relative z-10 flex h-[68px] flex-col items-center justify-center gap-1 transition-transform active:scale-95 focus:outline-none focus-visible:bg-white/5"
                >
                  <Icon
                    size={21}
                    strokeWidth={active ? 2.4 : 1.9}
                    className={`transition-colors duration-200 ${
                      active ? "text-[#60A5FA]" : "text-[#71717A]"
                    }`}
                  />

                  <span
                    className={`text-[10px] font-semibold tracking-wide transition-colors duration-200 ${
                      active ? "text-[#93C5FD]" : "text-[#71717A]"
                    }`}
                  >
                    {link.label}
                  </span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => setMoreOpen((open) => !open)}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              aria-controls="mobile-more-menu"
              className="relative z-10 flex h-[68px] flex-col items-center justify-center gap-1 transition-transform active:scale-95 focus:outline-none focus-visible:bg-white/5"
            >
              {moreOpen ? (
                <X size={21} strokeWidth={2.4} className="text-[#60A5FA]" />
              ) : (
                <MoreHorizontal
                  size={21}
                  strokeWidth={moreActive ? 2.4 : 1.9}
                  className={`transition-colors duration-200 ${
                    moreActive ? "text-[#60A5FA]" : "text-[#71717A]"
                  }`}
                />
              )}

              <span
                className={`text-[10px] font-semibold tracking-wide transition-colors duration-200 ${
                  moreActive || moreOpen
                    ? "text-[#93C5FD]"
                    : "text-[#71717A]"
                }`}
              >
                More
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* MOBILE MORE MENU */}

      <div
        id="mobile-more-menu"
        role="dialog"
        aria-label="More navigation options"
        aria-modal="true"
        aria-hidden={!moreOpen}
        className={`fixed inset-x-0 top-[calc(4rem+env(safe-area-inset-top))] bottom-[calc(6rem+env(safe-area-inset-bottom))] z-40 overflow-y-auto overscroll-contain bg-black/95 backdrop-blur-2xl transition-[opacity,transform,visibility] duration-300 lg:hidden ${EASE} ${
          moreOpen
            ? "visible translate-y-0 opacity-100"
            : "invisible translate-y-3 opacity-0"
        }`}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute left-1/2 top-[-120px] h-[320px] w-[420px] -translate-x-1/2 rounded-full bg-[#2563EB]/20 blur-[100px]" />
          <div className="absolute -right-20 bottom-0 h-[260px] w-[260px] rounded-full bg-[#1D4ED8]/15 blur-[100px]" />
        </div>

        <div className="relative mx-auto flex min-h-full w-full max-w-md flex-col px-5 pb-6 pt-7">
          {/* EXPLORE LINKS */}

          <p
            style={{ transitionDelay: moreOpen ? "40ms" : "0ms" }}
            className={`mb-3 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#71717A] transition-all duration-500 ${EASE} ${
              moreOpen ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            Explore
          </p>

          <div className="space-y-2.5">
            {moreLinks.map((link, index) => {
              const Icon = link.icon;
              const active = isActive(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  style={{
                    transitionDelay: moreOpen
                      ? `${80 + index * 60}ms`
                      : "0ms",
                  }}
                  className={`group flex items-center gap-4 rounded-2xl border p-4 transition-all duration-500 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 ${EASE} ${
                    active
                      ? "border-[#3B82F6]/40 bg-[#2563EB]/10"
                      : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]"
                  } ${
                    moreOpen
                      ? "translate-y-0 opacity-100"
                      : "translate-y-4 opacity-0"
                  }`}
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
                      active
                        ? "bg-gradient-to-b from-[#3B82F6] to-[#2563EB] text-white ring-white/20"
                        : "bg-white/[0.05] text-[#93C5FD] ring-white/10"
                    }`}
                  >
                    <Icon size={22} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold text-white">
                      {link.label}
                    </span>

                    <span className="mt-0.5 block truncate text-sm text-[#A1A1AA]">
                      {link.description}
                    </span>
                  </span>

                  <ChevronRight
                    size={18}
                    className="shrink-0 text-[#52525B] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-[#93C5FD]"
                  />
                </Link>
              );
            })}
          </div>

          {/* ACCOUNT SECTION */}

          <p
            style={{ transitionDelay: moreOpen ? "300ms" : "0ms" }}
            className={`mb-3 mt-8 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#71717A] transition-all duration-500 ${EASE} ${
              moreOpen ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            Account
          </p>

          <div className="space-y-3">
            {isLoading ? (
              <p className="flex items-center justify-center gap-2 py-4 text-sm text-[#71717A]">
                <Loader2 size={15} className="animate-spin" />
                Loading account...
              </p>
            ) : user ? (
              <>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-sm font-bold text-white ring-2 ring-[#3B82F6]/20">
                    {getInitials(user.fullName)}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {user.fullName}
                    </span>
                    <span className="mt-1 block truncate text-xs text-[#A1A1AA]">
                      {user.email}
                    </span>
                  </span>
                </div>

                <Link
                  href={dashboardHref}
                  onClick={() => setMoreOpen(false)}
                  className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl border border-[#3B82F6]/30 bg-[#2563EB]/10 text-[15px] font-semibold text-[#93C5FD] transition hover:border-[#3B82F6]/60 hover:bg-[#2563EB]/20"
                >
                  <LayoutDashboard size={19} />
                  Back to Dashboard
                  <ArrowRight size={16} />
                </Link>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={isLoggingOut}
                  className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 text-[15px] font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoggingOut ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <LogOut size={18} />
                  )}
                  {isLoggingOut ? "Logging out..." : "Log out"}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  style={{ transitionDelay: moreOpen ? "340ms" : "0ms" }}
                  className={`group flex h-14 items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.04] text-[15px] font-semibold text-white transition-all duration-500 active:scale-[0.98] hover:border-[#3B82F6]/50 hover:bg-[#2563EB]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 ${EASE} ${
                    moreOpen
                      ? "translate-y-0 opacity-100"
                      : "translate-y-4 opacity-0"
                  }`}
                >
                  <LogIn size={19} className="text-[#93C5FD]" />
                  Log in
                </Link>

                <Link
                  href="/register"
                  style={{ transitionDelay: moreOpen ? "400ms" : "0ms" }}
                  className={`group flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-[#3B82F6] to-[#2563EB] text-[15px] font-semibold text-white shadow-lg shadow-[#2563EB]/30 ring-1 ring-inset ring-white/20 transition-all duration-500 active:scale-[0.98] hover:from-[#60A5FA] hover:to-[#3B82F6] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#3B82F6]/40 ${EASE} ${
                    moreOpen
                      ? "translate-y-0 opacity-100"
                      : "translate-y-4 opacity-0"
                  }`}
                >
                  <UserPlus size={19} />
                  Sign up
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-300 group-hover:translate-x-0.5"
                  />
                </Link>
              </>
            )}
          </div>

          {/* COPYRIGHT */}

          <p
            style={{ transitionDelay: moreOpen ? "460ms" : "0ms" }}
            className={`mt-auto pt-8 text-center text-xs text-[#52525B] transition-all duration-500 ${EASE} ${
              moreOpen ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            © 2026 RentMe Osun. All rights reserved.
          </p>
        </div>
      </div>

      {/* MOBILE BOTTOM SPACING */}

      <div className="h-[calc(5.75rem+env(safe-area-inset-bottom))] lg:hidden" />
    </>
  );
}
