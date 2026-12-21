import Link from "next/link";
import { Home, ArrowRight } from "lucide-react";

export default function LocationsCTA() {
  return (
    <section className="relative mx-auto max-w-[1440px] px-8 pt-16">
      <div className="relative overflow-hidden rounded-3xl border border-blue-500/30 bg-[#0A0A0A]/80 px-8 py-16 text-center lg:px-12 backdrop-blur-xl">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-600/15 via-transparent to-transparent" />

        <div className="relative mx-auto max-w-3xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10">
            <Home className="text-blue-400" size={28} />
          </div>

          <h2 className="mt-7 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Your Next Home Could Be in Osun.
          </h2>

          <p className="mt-5 leading-8 text-zinc-400">
            Explore available rental properties and find a location that suits
            your lifestyle and budget.
          </p>

          <Link
            href="/properties"
            className="mt-9 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40"
          >
            Explore Properties
            <ArrowRight size={20} />
          </Link>
        </div>
      </div>
    </section>
  );
}
