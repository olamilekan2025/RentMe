"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Home, MapPin, ChevronRight, Search } from "lucide-react";
import type { PublicLocation } from "@/lib/api/public";

interface AllLocationsProps {
  locations: PublicLocation[];
}

function formatPrice(price: number) {
  return `₦${price.toLocaleString("en-NG")}`;
}

export default function AllLocations({ locations }: AllLocationsProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredLocations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return locations;

    return locations.filter((location) =>
      location.town.toLowerCase().includes(query)
    );
  }, [searchQuery, locations]);

  return (
    <section className="relative mx-auto max-w-[1440px] px-8 pt-16">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">All Locations</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Browse every town with available rental properties
          </p>
        </div>

        <div className="w-full max-w-sm">
          <div className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-[#0A0A0A] px-4 py-3">
            <Search size={16} className="shrink-0 text-blue-400" />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search towns..."
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-600"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {locations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800/50 bg-[#0A0A0A]/80 px-5 py-16 text-center backdrop-blur-sm">
          <MapPin className="mx-auto text-zinc-500" size={32} />
          <h3 className="mt-5 text-xl font-bold">No locations yet</h3>
          <p className="mt-2 text-sm text-zinc-400">
            Locations appear here once properties are listed on the platform.
          </p>
        </div>
      ) : filteredLocations.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLocations.map((location) => (
            <Link
              key={location.town}
              href={`/properties?location=${encodeURIComponent(location.town)}`}
              className="group flex items-center gap-4 rounded-xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-4 shadow-lg shadow-black/20 transition hover:border-blue-500/50 hover:bg-blue-500/5"
            >
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-900">
                {location.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={location.image}
                    alt={location.town}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                ) : (
                  <MapPin size={22} className="text-zinc-700" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-white transition group-hover:text-blue-400">
                  {location.town}
                </h3>
                <p className="mt-1 text-xs text-zinc-400">Osun State</p>

                <div className="mt-2 flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1.5 text-zinc-400">
                    <Home size={14} className="text-blue-400" />
                    {location.propertyCount}{" "}
                    {location.propertyCount === 1
                      ? "property"
                      : "properties"}
                  </span>
                  <span className="font-semibold text-white">
                    avg {formatPrice(location.averagePrice)}
                  </span>
                </div>
              </div>

              <ChevronRight
                size={20}
                className="shrink-0 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-blue-400"
              />
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-zinc-800/50 bg-[#0A0A0A]/80 px-5 py-16 text-center backdrop-blur-sm">
          <MapPin className="mx-auto text-zinc-500" size={32} />
          <h3 className="mt-5 text-xl font-bold">No locations found</h3>
          <p className="mt-2 text-sm text-zinc-400">
            Try adjusting your search query
          </p>
          <button
            onClick={() => setSearchQuery("")}
            className="mt-6 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40"
          >
            Clear search
          </button>
        </div>
      )}
    </section>
  );
}
