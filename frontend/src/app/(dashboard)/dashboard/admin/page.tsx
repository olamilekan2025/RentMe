
"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardList,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useAuth } from "@/context/auth-context";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "Admin";

  return (
    <DashboardShell
      title="Admin Overview"
      description="Platform administration and application management."
      role="SUPER_ADMIN"
    >
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#10234A] via-[#0B1428] to-[#080808] p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-600/15 blur-3xl" />

          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-xs font-medium text-blue-300">
              <ShieldCheck size={14} />
              Super Admin workspace
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Welcome back, {firstName}!
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-zinc-300 sm:text-base">
              Review landlord and agent applications, manage users, and
              oversee platform operations from one secure dashboard.
            </p>

            <Link
              href="/dashboard/admin/applications"
              className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <ClipboardList size={17} />
              Review applications
            </Link>
          </div>

          <ShieldCheck
            size={150}
            strokeWidth={0.7}
            className="pointer-events-none absolute -bottom-8 -right-5 hidden text-white/[0.04] sm:block"
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Pending Applications",
              value: "0",
              icon: ClipboardList,
            },
            {
              label: "Total Users",
              value: "0",
              icon: Users,
            },
            {
              label: "Active Properties",
              value: "0",
              icon: Building2,
            },
            {
              label: "Account Status",
              value: user?.status || "ACTIVE",
              icon: Sparkles,
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-5"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <Icon size={21} />
                </div>

                <p className="mt-5 text-sm text-zinc-500">{stat.label}</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <ClipboardList size={21} />
            </div>

            <div>
              <h2 className="font-bold text-white">
                Application review tools are coming soon
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-7 text-zinc-500">
                Your admin dashboard is ready. Application approval,
                user management, and platform analytics will be added in
                the next development phase.
              </p>

              <Link
                href="/dashboard"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
              >
                Return to dashboard
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
