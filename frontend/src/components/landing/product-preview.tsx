import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Bath,
  Home,
  MapPin,
  MoveUpRight,
  Users,
} from "lucide-react";

import type { Property } from "@/lib/data/properties";
import { formatRent } from "@/lib/data/properties";
import type { PublicOverview } from "@/lib/api/public";

interface ProductPreviewProps {
  properties: Property[];
  overview: PublicOverview | null;
}

export default function ProductPreview({
  properties,
  overview,
}: ProductPreviewProps) {
  const stats = overview?.stats;

  return (
    <section className="border-y border-zinc-900 bg-[#050505] py-24">
      <div className="mx-auto max-w-[1440px] px-8">
        <div className="mb-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
              Explore available homes
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Find a home that fits your needs.
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-zinc-400">
              Browse different property types and discover rental
              opportunities across Osun State.
            </p>
          </div>

          <Link
            href="/properties"
            className="inline-flex items-center gap-2 font-semibold text-blue-400 transition hover:text-blue-300"
          >
            View all properties
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {stats && (
          <div className="mb-10 grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-4 rounded-2xl border border-zinc-800/60 bg-[#0A0A0A] px-5 py-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                <Home size={18} className="text-blue-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">
                  {stats.totalProperties}
                </p>
                <p className="text-xs text-zinc-500">
                  Available properties
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-2xl border border-zinc-800/60 bg-[#0A0A0A] px-5 py-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                <Users size={18} className="text-blue-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">
                  {stats.totalAgents}
                </p>
                <p className="text-xs text-zinc-500">
                  Registered agents
                  {stats.verifiedAgents > 0 &&
                    ` · ${stats.verifiedAgents} verified`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-2xl border border-zinc-800/60 bg-[#0A0A0A] px-5 py-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                <MapPin size={18} className="text-blue-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">
                  {stats.townsCovered}
                </p>
                <p className="text-xs text-zinc-500">Towns covered</p>
              </div>
            </div>
          </div>
        )}

        {properties.length > 0 ? (
          <div className="grid gap-7 md:grid-cols-2">
            {properties.map((property) => (
              <article
                key={property.id}
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#0A0A0A]"
              >
                <Link href={`/properties/${property.slug}`} className="block">
                  <div className="relative h-64 overflow-hidden bg-zinc-900">
                    {property.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={property.images[0]}
                        alt={property.title}
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Home size={44} className="text-zinc-700" />
                      </div>
                    )}
                    {property.isFeatured && (
                      <span className="absolute left-4 top-4 rounded-full border border-white/10 bg-black/75 px-3 py-1.5 text-xs font-medium text-blue-300 backdrop-blur">
                        Featured listing
                      </span>
                    )}
                  </div>
                </Link>

                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-blue-400">
                        {property.type}
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-white">
                        {property.title}
                      </h3>
                      <p className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
                        <MapPin className="h-4 w-4 text-blue-400" />
                        {property.town}, Osun State
                      </p>
                    </div>
                    <MoveUpRight className="h-5 w-5 shrink-0 text-zinc-500" />
                  </div>

                  <div className="mt-6 flex items-center gap-5 border-y border-zinc-800 py-4 text-sm text-zinc-400">
                    <span className="flex items-center gap-2">
                      <BedDouble className="h-4 w-4 text-blue-400" />
                      {property.bedrooms} bed
                    </span>
                    <span className="flex items-center gap-2">
                      <Bath className="h-4 w-4 text-blue-400" />
                      {property.bathrooms} bath
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-2xl font-bold text-white">
                        {formatRent(property.price)}
                      </p>
                    </div>
                    <Link
                      href={`/properties/${property.slug}`}
                      className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-blue-500 hover:bg-blue-500/10"
                    >
                      View listing
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10">
              <Home size={26} className="text-blue-400" />
            </div>
            <h3 className="mt-5 text-lg font-semibold text-white">
              No featured listings yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">
              New properties will appear here as landlords and agents list
              them on the platform.
            </p>
            <Link
              href="/properties"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Browse all properties
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
