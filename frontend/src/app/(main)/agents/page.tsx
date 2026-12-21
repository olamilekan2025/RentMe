"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Users } from "lucide-react";

import AgentsHero from "@/components/agents/agents-hero";
import AgentStatistics from "@/components/agents/agent-statistics";
import AgentCard from "@/components/agents/agent-card";
import {
  listPublicAgents,
  type PublicAgent,
  type AgentPagination,
} from "@/lib/api/agents";
import {
  getPublicOverview,
  type PublicOverview,
} from "@/lib/api/public";

const PAGE_SIZE = 12;

export default function AgentsPage() {
  const [agents, setAgents] = useState<PublicAgent[]>([]);
  const [pagination, setPagination] = useState<AgentPagination | null>(null);
  const [overview, setOverview] = useState<PublicOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("all");
  const [verification, setVerification] = useState("all");
  const [page, setPage] = useState(1);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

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

  const loadAgents = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const result = await listPublicAgents({
        search: debouncedSearch || undefined,
        location: location === "all" ? undefined : location,
        verified:
          verification === "verified"
            ? "true"
            : verification === "unverified"
              ? "false"
              : undefined,
        page,
        limit: PAGE_SIZE,
      });

      setAgents(result.agents);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load agents. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, location, verification, page]);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  useEffect(() => {
    getPublicOverview()
      .then(setOverview)
      .catch(() => setOverview(null));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, location, verification]);

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setLocation("all");
    setVerification("all");
    setPage(1);
  }

  const total = pagination?.total ?? 0;
  const totalPages = pagination?.totalPages ?? 0;

  return (
    <main className="min-h-screen bg-black text-white">
      <AgentsHero
        search={search}
        onSearchChange={setSearch}
        resultCount={isLoading ? undefined : total}
      />

      <AgentStatistics overview={overview?.stats ?? null} />

      <section className="mx-auto max-w-[1440px] px-6 py-20 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
              Find Your Professional
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Explore Real Estate Agents
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-zinc-400">
              Discover experienced property professionals across
              Osun State and connect with the right agent for your needs.
            </p>
          </div>

          <p className="text-sm text-zinc-400">
            Showing{" "}
            <span className="font-semibold text-white">
              {agents.length}
            </span>{" "}
            of {total} agents
          </p>
        </div>

        <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-5 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="agent-location"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Filter by location
            </label>

            <select
              id="agent-location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-black px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
            >
              <option value="all">All locations</option>
              {(overview?.towns ?? []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label
              htmlFor="agent-verification"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Verification status
            </label>

            <select
              id="agent-verification"
              value={verification}
              onChange={(event) =>
                setVerification(event.target.value)
              }
              className="w-full rounded-xl border border-zinc-800 bg-black px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
            >
              <option value="all">All agents</option>
              <option value="verified">Verified agents</option>
              <option value="unverified">Not yet verified</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-300 transition hover:border-blue-500 hover:bg-blue-500/10 hover:text-white sm:self-end"
          >
            <RotateCcw size={16} />
            Reset filters
          </button>
        </div>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-zinc-800/50 bg-zinc-900/50"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-16 text-center">
            <p className="text-sm text-red-400">{error}</p>
            <button
              type="button"
              onClick={() => void loadAgents()}
              className="mt-5 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Try again
            </button>
          </div>
        ) : agents.length > 0 ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {agents.map((agent) => (
                <AgentCard key={agent.id} agent={agent} />
              ))}
            </div>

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
          <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] px-6 py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10">
              <Users size={28} className="text-blue-400" />
            </div>

            <h3 className="mt-6 text-xl font-semibold text-white">
              No agents found
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">
              We couldn't find agents matching your search.
              Try another name, location or verification filter.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
