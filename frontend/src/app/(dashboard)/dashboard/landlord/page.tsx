
"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardList,
  MessageSquare,
  Plus,
  Sparkles,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useAuth } from "@/context/auth-context";

export default function LandlordDashboardPage() {
  const { user } = useAuth();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "there";

  return (
    <DashboardShell
      title="Landlord Overview"
      description="Manage your rental properties and tenant enquiries."
      role="LANDLORD"
    >
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#10234A] via-[#0B1428] to-[#080808] p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-600/15 blur-3xl" />

          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-xs font-medium text-blue-300">
              <Sparkles size={14} />
              Landlord workspace
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Welcome back, {firstName}!
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-zinc-300 sm:text-base">
              Manage your properties, respond to tenant enquiries, and keep
              your rental business organized in one place.
            </p>

            <Link
              href="/dashboard/landlord/properties"
              className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus size={17} />
              Add a property
            </Link>
          </div>

          <Building2
            size={150}
            strokeWidth={0.7}
            className="pointer-events-none absolute -bottom-8 -right-5 hidden text-white/[0.04] sm:block"
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Active Properties",
              value: "0",
              icon: Building2,
            },
            {
              label: "Pending Enquiries",
              value: "0",
              icon: MessageSquare,
            },
            {
              label: "Applications",
              value: "Approved",
              icon: ClipboardList,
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
                Property management is coming soon
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-7 text-zinc-500">
                You can now access your landlord dashboard. Listing creation,
                tenant management, and analytics tools will be added in the
                next development phase.
              </p>

              <Link
                href="/properties"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
              >
                Browse marketplace
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
