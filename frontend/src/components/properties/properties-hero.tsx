"use client";

import { useState } from "react";
import { Search } from "lucide-react";

interface PropertiesHeroProps {
  search: string;
  onSearchChange: (value: string) => void;
  resultCount?: number;
}

export default function PropertiesHero({ search, onSearchChange, resultCount }: PropertiesHeroProps) {
  return (
    <section className="relative border-b border-zinc-900/50 bg-[#050505]/80 backdrop-blur-xl">
      <div className="mx-auto max-w-[1440px] px-8 py-16 text-center lg:py-20">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
          Find your next home
        </p>

        <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
          Explore rental properties in Osun State.
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-zinc-400">
          Browse houses and apartments across Osun State — every listing comes
          directly from our landlord and agent network.
          {resultCount !== undefined && (
            <span className="mt-1 block text-sm text-zinc-500">
              {resultCount} {resultCount === 1 ? "property" : "properties"}{" "}
              available right now
            </span>
          )}
        </p>

        <div className="mx-auto mt-9 flex max-w-3xl items-center gap-3 rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl">
          <Search className="ml-3 shrink-0 text-blue-400" size={20} />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by property, town or property type..."
            className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-white outline-none placeholder:text-zinc-600"
          />
          <button
            onClick={() => onSearchChange(search.trim())}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40"
          >
            Search
          </button>
        </div>
      </div>
    </section>
  );
}
