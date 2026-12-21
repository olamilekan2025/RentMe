"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import PropertiesHero from "@/components/properties/properties-hero";
import PropertyFilters from "@/components/properties/property-filters";
import PropertiesGrid from "@/components/properties/properties-grid";
import PropertiesEmptyState from "@/components/properties/properties-empty-state";

import {
  getPropertiesFromApi,
  type PropertyPagination,
} from "@/lib/api/properties";
import { getPublicOverview } from "@/lib/api/public";
import type { Property } from "@/lib/data/properties";

const PAGE_SIZE = 12;

function PropertiesBrowser() {
  const searchParams = useSearchParams();

  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] = useState<PropertyPagination | null>(
    null
  );
  const [towns, setTowns] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [town, setTown] = useState("");
  const [type, setType] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Seed filters from the URL once (hero search links land here).
  useEffect(() => {
    const location = searchParams.get("location") ?? "";
    const typeParam = searchParams.get("type") ?? "";
    const q = searchParams.get("q") ?? searchParams.get("search") ?? "";
    const priceParam = searchParams.get("maxPrice") ?? "";
    const bedsParam =
      searchParams.get("minBedrooms") ?? searchParams.get("bedrooms") ?? "";

    if (location) setTown(location);
    if (typeParam) setType(typeParam);
    if (q) {
      setSearch(q);
      setDebouncedSearch(q);
    }
    if (priceParam) setMaxPrice(priceParam);
    if (bedsParam) setBedrooms(bedsParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(
      () => setDebouncedSearch(search.trim()),
      350
    );
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  const loadProperties = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: String(PAGE_SIZE),
        sort,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (town) params.town = town;
      if (type) params.type = type;
      if (bedrooms) params.minBedrooms = bedrooms;
      if (maxPrice) params.maxPrice = maxPrice;

      const result = await getPropertiesFromApi(params);
      setProperties(result.properties);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load properties. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, sort, debouncedSearch, town, type, bedrooms, maxPrice]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  useEffect(() => {
    getPublicOverview()
      .then((overview) => {
        setTowns(overview.towns);
        setTypes(overview.types);
      })
      .catch(() => {
        // Filter options fall back to empty lists; search still works.
      });
  }, []);

  // Any filter change returns to page 1.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, town, type, bedrooms, maxPrice, sort]);

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setTown("");
    setType("");
    setBedrooms("");
    setMaxPrice("");
    setSort("featured");
    setPage(1);
  }

  const total = pagination?.total ?? 0;
  const totalPages = pagination?.totalPages ?? 0;

  return (
    <main className="min-h-screen bg-gradient-to-b from-black via-[#0A0A0A] to-black pb-24 text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-blue-600/5 blur-[150px]" />
        <div className="absolute right-0 top-40 h-[500px] w-[500px] rounded-full bg-purple-600/5 blur-[120px]" />
      </div>

      <PropertiesHero
        search={search}
        onSearchChange={setSearch}
        resultCount={isLoading ? undefined : total}
      />

      <PropertyFilters
        towns={towns}
        types={types}
        search={search}
        onSearchChange={setSearch}
        town={town}
        onTownChange={setTown}
        type={type}
        onTypeChange={setType}
        bedrooms={bedrooms}
        onBedroomsChange={setBedrooms}
        maxPrice={maxPrice}
        onMaxPriceChange={setMaxPrice}
        sort={sort}
        onSortChange={setSort}
        onReset={resetFilters}
        propertyCount={properties.length}
        totalCount={total}
      />

      <section className="relative mx-auto max-w-[1440px] px-8">
        {isLoading ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="h-[420px] animate-pulse rounded-2xl border border-zinc-800/50 bg-zinc-900/50"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-12 text-center">
            <p className="text-sm text-red-400">{error}</p>

            <button
              type="button"
              onClick={() => void loadProperties()}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Try again
            </button>
          </div>
        ) : properties.length > 0 ? (
          <>
            <PropertiesGrid properties={properties} />

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="flex items-center gap-1.5 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-blue-500/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <span className="text-sm text-zinc-400">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={page >= totalPages}
                  className="flex items-center gap-1.5 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-blue-500/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        ) : (
          <PropertiesEmptyState onReset={resetFilters} />
        )}

        {!isLoading && !error && total > 0 && (
          <p className="mt-10 text-center text-xs leading-6 text-zinc-600">
            Listings are provided by verified landlords and agents. Always
            inspect a property and verify ownership, condition, rent and
            availability before making any payment.
          </p>
        )}
      </section>
    </main>
  );
}

export default function PropertiesPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-black text-white">
          <p className="animate-pulse text-sm text-zinc-400">
            Loading properties...
          </p>
        </main>
      }
    >
      <PropertiesBrowser />
    </Suspense>
  );
}
