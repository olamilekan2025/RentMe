
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, Clock3, Home } from "lucide-react";
import { useAuth, type UserRole } from "@/context/auth-context";
import ApplicantVerificationPanel from "@/components/dashboard/applicant-verification";

const dashboardRoutes: Record<UserRole, string> = {
  USER: "/dashboard/user",
  LANDLORD: "/dashboard/landlord",
  AGENT: "/dashboard/agent",
  SUPER_ADMIN: "/dashboard/admin",
};

export default function DashboardEntryPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.status === "ACTIVE") {
      router.replace(dashboardRoutes[user.role]);
    }
  }, [user, isLoading, router]);

  if (isLoading || (user && user.status === "ACTIVE")) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black px-5">
        <div className="text-center">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#3B82F6]" />
          <p className="mt-4 text-sm text-zinc-400">
            Preparing your dashboard...
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
      </main>
    );
  }

  const isPending = user.status === "PENDING";
  const isRejected = user.status === "REJECTED";
  const isSuspended = user.status === "SUSPENDED";

  const title = isPending
    ? "Application Under Review"
    : isRejected
      ? "Application Not Approved"
      : "Account Temporarily Restricted";

  const description = isPending
    ? "Your account application is being reviewed by our team. You will be able to access your dashboard once your account has been approved."
    : isRejected
      ? "Your account application was not approved. Please contact our support team if you need further clarification."
      : "Access to your account has been temporarily restricted. Please contact our support team for assistance.";

  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-5 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#0A0A0A] p-8 text-center shadow-2xl shadow-black/50 sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#3B82F6]/20 bg-[#2563EB]/10">
          {isPending ? (
            <Clock3 className="h-8 w-8 text-[#60A5FA]" />
          ) : (
            <ShieldAlert className="h-8 w-8 text-[#60A5FA]" />
          )}
        </div>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#60A5FA]">
          RentMe Osun
        </p>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>

        <p className="mt-4 text-sm leading-7 text-zinc-400">
          {description}
        </p>

        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Account details
          </p>

          <p className="mt-2 text-sm font-semibold text-white">
            {user.fullName}
          </p>

          <p className="mt-1 text-sm text-zinc-400">
            {user.email}
          </p>

          <p className="mt-3 text-xs text-zinc-500">
            Account status:{" "}
            <span className="font-semibold text-[#93C5FD]">
              {user.status}
            </span>
          </p>
        </div>

        {isPending &&
          (user.role === "LANDLORD" || user.role === "AGENT") && (
            <div className="mt-8 w-full rounded-2xl border border-white/10 bg-[#0F0F10] p-6 text-left">
              <h2 className="text-base font-semibold text-white">
                Complete your verification
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Upload any remaining documents and track your verification
                status while your application is reviewed.
              </p>
              <div className="mt-5">
                <ApplicantVerificationPanel compact />
              </div>
            </div>
          )}

        <div className="mt-7 flex flex-col gap-3">
          <Link
            href="/"
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <Home size={17} />
            Return to Homepage
          </Link>

          <a
            href="mailto:support@rentmeosun.com"
            className="flex h-12 items-center justify-center rounded-xl border border-white/10 px-5 text-sm font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.04] hover:text-white"
          >
            Contact Support
          </a>
        </div>
      </div>
    </main>
  );
}
