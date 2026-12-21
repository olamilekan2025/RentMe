import Link from "next/link";
import { ArrowRight, Home } from "lucide-react";

export default function AboutFinalCta() {
  return (
    <section className="px-8 py-24">
      <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-3xl border border-blue-500/30 bg-[#0A0A0A] px-7 py-16 text-center sm:px-12">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-600/15 via-transparent to-transparent" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[480px] -translate-x-1/2 rounded-full bg-blue-600/15 blur-[100px]" />

        <div className="relative mx-auto max-w-3xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10">
            <Home className="h-6 w-6 text-blue-400" />
          </div>

          <h2 className="mt-7 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Your Next Home Could Be Closer Than You Think.
          </h2>

          <p className="mt-5 leading-8 text-zinc-400">
            Explore available rental properties across Osun State, or join
            RentMe Osun as a landlord or agent and start connecting with
            people searching for their next home.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/properties"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white transition hover:bg-blue-700"
            >
              Explore Properties
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-700 px-6 py-3.5 font-semibold text-white transition hover:border-blue-500 hover:bg-blue-500/10"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
