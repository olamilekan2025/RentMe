"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function SafetyNotice() {
  return (
    <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
      <div className="flex items-start gap-3">
        <ShieldAlert
          size={18}
          className="mt-0.5 shrink-0 text-amber-400"
        />
        <div>
          <p className="text-sm font-semibold text-amber-200">
            Rent with caution
          </p>
          <p className="mt-1 text-xs leading-5 text-zinc-400">
            Never pay an agent or landlord simply because they have a RentMe
            Osun account or verification badge. Verify the property, confirm
            the person's authority, inspect the property where possible, and
            obtain proper documentation before making payment.{" "}
            <Link
              href="/report"
              className="font-medium text-[#60A5FA] transition hover:text-white"
            >
              Report a concern
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
