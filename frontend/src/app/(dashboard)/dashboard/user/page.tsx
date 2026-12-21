
"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Building2,
  Heart,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useAuth } from "@/context/auth-context";

const quickActions = [
  {
    title: "Find a Property",
    description: "Explore available rental properties across Osun State.",
    href: "/properties",
    icon: Search,
  },
  {
    title: "Saved Properties",
    description: "Return to the properties you have shortlisted.",
    href: "/dashboard/user/saved",
    icon: Heart,
  },
  {
    title: "My Enquiries",
    description: "Keep track of your property enquiries.",
    href: "/dashboard/user/enquiries",
    icon: MessageSquare,
  },
];

export default function UserDashboardPage() {
  const { user } = useAuth();

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "there";

  return (
    <DashboardShell
      title="Overview"
      description="Your personal property search workspace."
    >
      <div className="space-y-8">
        {/* Welcome section */}
        <section className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#10234A] via-[#0B1428] to-[#080808] p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-600/15 blur-3xl" />

          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-xs font-medium text-blue-300">
              <Sparkles size={14} />
              Your property journey starts here
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Welcome back, {firstName}!
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-zinc-300 sm:text-base">
              Find a place that feels like home. Explore rental properties,
              save your favourites, and connect with trusted property agents
              across Osun State.
            </p>

            <Link
              href="/properties"
              className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Explore Properties
              <ArrowRight size={17} />
            </Link>
          </div>

          <Building2
            size={150}
            strokeWidth={0.7}
            className="pointer-events-none absolute -bottom-8 -right-5 hidden text-white/[0.04] sm:block"
          />
        </section>

        {/* Account summary */}
        <section>
          <div className="mb-5">
            <h2 className="text-lg font-bold text-white">
              Your Account
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              A quick look at your account information.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-5">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <ShieldCheck size={21} />
                </div>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                  Active
                </span>
              </div>

              <p className="mt-5 text-sm text-zinc-500">
                Account Status
              </p>
              <p className="mt-1 text-xl font-bold text-white">
                Verified Access
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <Bookmark size={21} />
              </div>

              <p className="mt-5 text-sm text-zinc-500">
                Account Type
              </p>
              <p className="mt-1 text-xl font-bold text-white">
                House Seeker
              </p>
            </div>
          </div>
        </section>

        {/* Quick actions */}
        <section>
          <div className="mb-5">
            <h2 className="text-lg font-bold text-white">
              Quick Actions
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Everything you need to continue your property search.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  key={action.title}
                  href={action.href}
                  className="group rounded-2xl border border-white/10 bg-[#0A0A0A] p-5 transition hover:border-blue-500/40 hover:bg-[#0D0D0D]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 transition group-hover:bg-blue-500/20">
                    <Icon size={22} />
                  </div>

                  <h3 className="mt-5 font-semibold text-white">
                    {action.title}
                  </h3>

                  <p className="mt-2 min-h-12 text-sm leading-6 text-zinc-500">
                    {action.description}
                  </p>

                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400">
                    Open
                    <ArrowRight
                      size={15}
                      className="transition group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Getting started */}
        <section className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <MapPin size={21} />
            </div>

            <div>
              <h2 className="font-bold text-white">
                Start exploring Osun State
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-7 text-zinc-500">
                Browse houses and apartments, compare locations, and contact
                property agents to arrange viewings. Your next home could be
                just a few clicks away.
              </p>

              <Link
                href="/properties"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
              >
                Browse available properties
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
