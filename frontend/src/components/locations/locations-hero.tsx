"use client";

import { useState } from "react";
import { Search } from "lucide-react";

export default function LocationsHero() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <section className="relative border-b border-zinc-900/50 bg-[#050505]/80 backdrop-blur-xl">
      <div className="mx-auto max-w-[1440px] px-8 py-20 text-center lg:py-24">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
          Location Discovery
        </p>

        <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
          Find Your Perfect Home in Osun State
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-400">
          Explore rental properties across Osun State. Discover neighbourhoods,
          compare locations and find a place that feels like home.
        </p>

        <div className="mx-auto mt-9 flex max-w-2xl items-center gap-3 rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl">
          <Search className="ml-3 shrink-0 text-blue-400" size={20} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by city or neighbourhood..."
            className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-white outline-none placeholder:text-zinc-600"
          />
          <button className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40">
            Search
          </button>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <span className="text-sm text-zinc-500">Popular:</span>
          {["Osogbo", "Ile-Ife", "Ilesa", "Ede"].map((location) => (
            <button
              key={location}
              onClick={() => setSearchQuery(location)}
              className="rounded-full border border-zinc-800/50 bg-white/[0.02] px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-blue-500/50 hover:bg-blue-500/10 hover:text-blue-400"
            >
              {location}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
