
import Link from "next/link";
import { Building2 } from "lucide-react";
import type { ReactNode } from "react";
import CopyrightYear from "@/components/copyright-year";

export default function AuthShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#000000] px-4 py-12 text-white">

      {/* Subtle blue background decoration */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#2563EB]/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#1D4ED8]/10 blur-[120px]" />

      <div className="relative z-10 w-full max-w-[460px]">

        {/* Logo */}
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-2.5"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-lg shadow-[#2563EB]/20">
            <Building2 size={24} />
          </span>

          <span className="text-2xl font-extrabold tracking-tight text-white">
            Estate<span className="text-[#3B82F6]">Flow</span>
          </span>
        </Link>

        {/* Authentication card */}
        <div className="rounded-2xl border border-[#262626] bg-[#0A0A0A] p-6 shadow-2xl shadow-black/50 sm:p-9">
          {children}
        </div>

        {/* Copyright */}
        <p className="mt-7 text-center text-xs text-[#71717A]">
          © <CopyrightYear /> EstateFlow. All rights reserved.
        </p>

      </div>
    </main>
  );
}
