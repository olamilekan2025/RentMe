"use client";

import { SlidersHorizontal } from "lucide-react";

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured first" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
] as const;

export const BEDROOM_OPTIONS = [
  { value: "", label: "Any bedrooms" },
  { value: "0", label: "Studio / 0 bed" },
  { value: "1", label: "1+ bedrooms" },
  { value: "2", label: "2+ bedrooms" },
  { value: "3", label: "3+ bedrooms" },
  { value: "4", label: "4+ bedrooms" },
];

const MAX_PRICE_OPTIONS = [
  { value: "", label: "Any price" },
  { value: "400000", label: "₦400,000" },
  { value: "600000", label: "₦600,000" },
  { value: "800000", label: "₦800,000" },
  { value: "1000000", label: "₦1,000,000" },
  { value: "1500000", label: "₦1,500,000" },
  { value: "2500000", label: "₦2,500,000" },
];

interface PropertyFiltersProps {
  towns: string[];
  types: string[];
  search: string;
  onSearchChange: (value: string) => void;
  town: string;
  onTownChange: (value: string) => void;
  type: string;
  onTypeChange: (value: string) => void;
  bedrooms: string;
  onBedroomsChange: (value: string) => void;
  maxPrice: string;
  onMaxPriceChange: (value: string) => void;
  sort: string;
  onSortChange: (value: string) => void;
  onReset: () => void;
  propertyCount: number;
  totalCount: number;
}

const selectClass =
  "w-full rounded-xl border border-zinc-700/50 bg-black/50 px-3 py-3 text-sm text-white outline-none transition focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

export default function PropertyFilters({
  towns,
  types,
  search,
  onSearchChange,
  town,
  onTownChange,
  type,
  onTypeChange,
  bedrooms,
  onBedroomsChange,
  maxPrice,
  onMaxPriceChange,
  sort,
  onSortChange,
  onReset,
  propertyCount,
  totalCount,
}: PropertyFiltersProps) {
  return (
    <section className="relative mx-auto max-w-[1440px] px-8 pt-12">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Available properties</h2>
          <p className="mt-2 text-sm text-zinc-400">
            {totalCount} {totalCount === 1 ? "property" : "properties"} available
            {propertyCount !== totalCount &&
              ` · showing ${propertyCount} on this page`}
          </p>
        </div>

        <button
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-full border border-zinc-700/50 bg-white/[0.02] px-4 py-2 text-sm font-medium text-blue-400 transition hover:border-blue-500/50 hover:bg-blue-500/10"
        >
          <SlidersHorizontal size={16} />
          Reset filters
        </button>
      </div>

      <div className="mb-9 grid gap-4 rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-5 shadow-xl shadow-black/20 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="sm:col-span-2 lg:col-span-2 xl:col-span-2">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Search
          </label>
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Title, town, address or type..."
            className={selectClass}
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Location
          </label>
          <select
            value={town}
            onChange={(event) => onTownChange(event.target.value)}
            className={selectClass}
          >
            <option value="">All towns</option>
            {towns.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Property type
          </label>
          <select
            value={type}
            onChange={(event) => onTypeChange(event.target.value)}
            className={selectClass}
          >
            <option value="">All types</option>
            {types.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Bedrooms
          </label>
          <select
            value={bedrooms}
            onChange={(event) => onBedroomsChange(event.target.value)}
            className={selectClass}
          >
            {BEDROOM_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Max yearly rent
          </label>
          <select
            value={maxPrice}
            onChange={(event) => onMaxPriceChange(event.target.value)}
            className={selectClass}
          >
            {MAX_PRICE_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Sort by
          </label>
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
            className={selectClass}
          >
            {SORT_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
