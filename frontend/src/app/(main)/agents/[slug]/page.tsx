"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  Globe,
  Home,
  MapPin,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import {
  getPublicAgent,
  type PublicAgent,
} from "@/lib/api/agents";
import { ApiError } from "@/lib/api";
import SafetyNotice from "@/components/safety/safety-notice";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function AgentProfileContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [agent, setAgent] = useState<PublicAgent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      setError("");
      setNotFound(false);

      try {
        const result = await getPublicAgent(slug);
        if (active) setAgent(result);
      } catch (err) {
        if (active) {
          if (err instanceof ApiError && err.status === 404) {
            setNotFound(true);
          } else {
            setError(
              err instanceof Error
                ? err.message
                : "Unable to load this agent profile."
            );
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (isLoading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-black text-white">
        <p className="animate-pulse text-sm text-zinc-400">
          Loading agent profile...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-black px-5 text-white">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold">Unable to load profile</h1>
          <p className="mt-3 text-sm text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (notFound || !agent) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-black px-5 text-white">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 ring-1 ring-blue-500/20">
            <UserRound className="text-blue-400" size={30} />
          </div>
          <h1 className="mt-6 text-3xl font-bold">Agent not found</h1>
          <p className="mt-3 text-zinc-400">
            This agent may no longer be listed on the platform.
          </p>
          <Link
            href="/agents"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            <ArrowLeft size={17} />
            Browse agents
          </Link>
        </div>
      </main>
    );
  }

  const joinedDate = new Date(agent.memberSince).toLocaleDateString(
    "en-NG",
    { month: "long", year: "numeric" }
  );

  const specializations = agent.specialization
    ? agent.specialization
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <main className="min-h-screen bg-black pb-20 text-white">
      <div className="mx-auto max-w-[1200px] px-6 pt-10 sm:px-8">
        <Link
          href="/agents"
          className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-blue-400"
        >
          <ArrowLeft size={17} />
          Back to agents
        </Link>
      </div>

      <section className="mx-auto mt-8 max-w-[1200px] px-6 sm:px-8">
        <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-[#0A0A0A]">
          <div className="h-2 bg-gradient-to-r from-blue-700 via-blue-500 to-blue-400" />

          <div className="flex flex-col gap-8 p-6 sm:p-10 md:flex-row md:items-center">
            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-zinc-700 bg-gradient-to-br from-blue-600/30 to-blue-900/40 text-4xl font-bold text-blue-200">
              {initials(agent.fullName)}
              {agent.isVerified && (
                <span className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 ring-4 ring-[#0A0A0A]">
                  <BadgeCheck size={18} className="text-white" />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {agent.fullName}
                </h1>

                {agent.isVerified && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400">
                    <BadgeCheck size={15} />
                    Verified Agent
                  </span>
                )}
              </div>

              <p className="mt-3 text-lg text-zinc-300">
                {agent.specialization || "Real Estate Agent"}
              </p>

              {agent.agencyName && (
                <p className="mt-1 text-sm text-zinc-500">
                  {agent.agencyName}
                </p>
              )}
              {agent.professionalAssociation && (
                <p className="mt-1 text-sm text-zinc-500">
                  {agent.professionalAssociation}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm text-zinc-400">
                <span className="flex items-center gap-2">
                  <MapPin size={16} className="text-blue-400" />
                  {agent.operatingLocation ??
                    agent.locationsServed[0] ??
                    "Osun State"}
                </span>

                {agent.yearsOfExperience !== undefined && (
                  <span className="flex items-center gap-2">
                    <BriefcaseBusiness
                      size={16}
                      className="text-blue-400"
                    />
                    {agent.yearsOfExperience} years of experience
                  </span>
                )}

                <span className="flex items-center gap-2">
                  <CalendarDays size={16} className="text-blue-400" />
                  Member since {joinedDate}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 grid max-w-[1200px] gap-8 px-6 lg:grid-cols-[1fr_350px] sm:px-8">
        <div className="space-y-8">
          {agent.biography && (
            <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-6 sm:p-8">
              <h2 className="text-xl font-bold">
                About {agent.fullName.split(" ")[0]}
              </h2>
              <p className="mt-5 text-sm leading-8 text-zinc-400">
                {agent.biography}
              </p>
            </div>
          )}

          {specializations.length > 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-6 sm:p-8">
              <h2 className="text-xl font-bold">
                Areas of Specialization
              </h2>
              <div className="mt-5 flex flex-wrap gap-3">
                {specializations.map((specialization) => (
                  <span
                    key={specialization}
                    className="rounded-xl border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm text-blue-300"
                  >
                    {specialization}
                  </span>
                ))}
              </div>
            </div>
          )}

          {agent.locationsServed.length > 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-6 sm:p-8">
              <h2 className="text-xl font-bold">Locations Served</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {agent.locationsServed.map((location) => (
                  <div
                    key={location}
                    className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-black p-4"
                  >
                    <MapPin size={18} className="text-blue-400" />
                    <span className="text-sm text-zinc-300">
                      {location}
                      {!location.toLowerCase().includes("osun") &&
                        ", Osun State"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {agent.languages && agent.languages.length > 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-6 sm:p-8">
              <h2 className="text-xl font-bold">Languages</h2>
              <div className="mt-5 flex flex-wrap gap-3">
                {agent.languages.map((language) => (
                  <span
                    key={language}
                    className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-black px-4 py-3 text-sm text-zinc-300"
                  >
                    <Globe size={16} className="text-blue-400" />
                    {language}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-6">
            <h2 className="text-xl font-bold">Work With This Agent</h2>

            <p className="mt-2 text-sm leading-6 text-zinc-400">
              To enquire about a property managed by this agent, browse their
              available listings and send an enquiry directly from the
              property page.
            </p>

            <Link
              href="/properties"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              <Home size={18} />
              View Available Listings
            </Link>

            <p className="mt-4 text-center text-xs text-zinc-600">
              Direct contact details are shared privately after an enquiry is
              accepted.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-6">
            <h2 className="text-lg font-bold">Agent Overview</h2>

            <div className="mt-5 space-y-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-zinc-400">
                  <Home size={17} className="text-blue-400" />
                  Active Listings
                </span>
                <span className="font-bold text-white">
                  {agent.activeListings}
                </span>
              </div>

              {agent.yearsOfExperience !== undefined && (
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-zinc-400">
                    <BriefcaseBusiness
                      size={17}
                      className="text-blue-400"
                    />
                    Experience
                  </span>
                  <span className="font-bold text-white">
                    {agent.yearsOfExperience} years
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-zinc-400">
                  <ShieldCheck size={17} className="text-blue-400" />
                  Verification
                </span>
                <span
                  className={
                    agent.isVerified
                      ? "text-sm font-semibold text-blue-400"
                      : "text-sm font-semibold text-zinc-500"
                  }
                >
                  {agent.isVerified ? "Verified" : "Not yet verified"}
                </span>
              </div>
            </div>
          </div>

          <SafetyNotice />
        </aside>
      </section>
    </main>
  );
}

export default function AgentProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-black text-white">
          <p className="animate-pulse text-sm text-zinc-400">
            Loading agent profile...
          </p>
        </main>
      }
    >
      <AgentProfileContent />
    </Suspense>
  );
}
