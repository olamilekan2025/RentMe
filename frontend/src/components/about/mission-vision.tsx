import { BadgeCheck, MapPin } from "lucide-react";

export default function MissionVision() {
  return (
    <section className="border-b border-zinc-900 px-8 py-24">
      <div className="mx-auto grid max-w-[1440px] gap-6 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-[#0A0A0A] p-8 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-600/15 blur-3xl" />
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
              <BadgeCheck className="h-6 w-6 text-blue-400" />
            </div>
            <h2 className="mt-6 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Our Mission
            </h2>
            <p className="mt-4 leading-8 text-zinc-400">
              To make property discovery and rental experiences easier, more
              accessible and more organised throughout Osun State — so that
              finding a home, or renting one out, doesn&apos;t have to be
              stressful or scattered.
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-[#0A0A0A] p-8 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
              <MapPin className="h-6 w-6 text-blue-400" />
            </div>
            <h2 className="mt-6 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Our Vision
            </h2>
            <p className="mt-4 leading-8 text-zinc-400">
              To become the trusted digital destination for rental property
              discovery and management in Osun State — where every search,
              listing and enquiry happens in one reliable, transparent place.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
