import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function AboutHero() {
  return (
    <section className="relative isolate overflow-hidden border-b border-zinc-900">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-blue-500/[0.06] blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-8 py-24 text-center lg:py-32">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
          About RentMe Osun
        </p>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          Rental property discovery,{" "}
          <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            built for Osun State.
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-zinc-400 sm:text-lg">
          RentMe Osun is a digital marketplace connecting house seekers
          with landlords, agents and property managers across Osun State —
          making it easier to find, list and manage rental homes.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/properties"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition-all duration-300 hover:bg-blue-500"
          >
            Explore Properties
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] px-7 py-4 text-sm font-semibold text-white backdrop-blur transition-all duration-300 hover:border-blue-500/40 hover:bg-blue-500/10"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  );
}
