
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  ChevronDown,
  Home,
  MapPin,
  Search,
  ShieldCheck,
  Wallet,
  Zap,
} from "lucide-react";

import type { PublicOverview } from "@/lib/api/public";

interface HeroProps {
  towns?: string[];
  types?: string[];
  stats?: PublicOverview["stats"] | null;
}

const HERO_IMAGE = "/image/rentme-osun.jpg";

const budgets = [
  { label: "Any Budget", value: "" },
  { label: "Under ₦200,000", value: "200000" },
  { label: "Under ₦500,000", value: "500000" },
  { label: "Under ₦1,000,000", value: "1000000" },
  { label: "Under ₦2,000,000", value: "2000000" },
  { label: "Under ₦5,000,000", value: "5000000" },
];

const bedroomOptions = [
  { label: "Any", value: "" },
  { label: "1+ Bedroom", value: "1" },
  { label: "2+ Bedrooms", value: "2" },
  { label: "3+ Bedrooms", value: "3" },
  { label: "4+ Bedrooms", value: "4" },
  { label: "5+ Bedrooms", value: "5" },
];

const features = [
  {
    icon: ShieldCheck,
    title: "Trusted providers",
    description: "Verification-focused platform",
  },
  {
    icon: Zap,
    title: "Easy discovery",
    description: "Find homes faster",
  },
  {
    icon: Wallet,
    title: "Clear pricing",
    description: "Know what to expect",
  },
];

const fieldLabel = "block text-xs text-[#6B7280]";

const fieldSelect =
  "w-full cursor-pointer appearance-none bg-transparent pr-5 text-[15px] font-semibold text-[#0B1220] outline-none";

const fieldWrap =
  "relative flex min-w-0 cursor-pointer items-center gap-3 rounded-xl px-4 py-3 transition hover:bg-[#F3F6FC] lg:rounded-none";

function Swoosh({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 14"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M2 10 C 50 2, 130 2, 218 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Hero({
  towns = [],
  types = [],
  stats = null,
}: HeroProps) {
  const statItems = stats
    ? [
        { value: stats.totalProperties, label: "Properties" },
        { value: stats.totalAgents, label: "Agents" },
        { value: stats.townsCovered, label: "Towns" },
      ]
    : [];

  return (
    <section className="relative isolate overflow-hidden bg-black text-white">

      {/* Property image with natural blending and soft shadow */}
      <div className="absolute right-0 top-0 -z-20 h-[260px] w-full overflow-hidden shadow-[0_20px_80px_rgba(0,0,0,0.9)] sm:h-[320px] lg:h-[420px] lg:w-[40%]">
        <Image
          src={HERO_IMAGE}
          alt="A beautiful home in Osun State"
          fill
          priority
          sizes="(max-width: 1024px) 50vw, 40vw"
          className="object-cover object-center"
        />

        {/* Blend image into black background */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent"
          aria-hidden="true"
        />

        <div
          className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent"
          aria-hidden="true"
        />

        <div
          className="absolute inset-0 bg-black/10"
          aria-hidden="true"
        />
      </div>

      {/* Black overlays for readability */}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/90 to-black/60 lg:via-black/70 lg:to-transparent"
        aria-hidden="true"
      />

      <div
        className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-black/80 to-transparent"
        aria-hidden="true"
      />

      <div
        className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-black via-black/85 to-transparent"
        aria-hidden="true"
      />

      {/* Soft blue glows */}
      <div className="pointer-events-none absolute -left-40 top-10 -z-10 h-[420px] w-[420px] rounded-full bg-blue-600/15 blur-[140px]" />

      <div className="pointer-events-none absolute bottom-0 left-1/3 -z-10 h-[300px] w-[500px] rounded-full bg-blue-600/10 blur-[140px]" />

      {/* Blue wave line */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-16 -z-10 hidden h-24 w-full text-[#2563EB] sm:block"
        aria-hidden="true"
      >
        <path
          d="M0 90 C 240 40, 480 40, 720 80 S 1200 120, 1440 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          opacity="0.7"
        />
      </svg>

      <div className="mx-auto max-w-[1440px] px-5 pb-8 pt-12 sm:px-8 lg:px-12 lg:pt-16">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-black/80 px-4 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur">
          <BadgeCheck className="h-4 w-4 shrink-0 text-blue-400" />

          <span className="text-xs font-semibold tracking-wide text-blue-200 sm:text-sm">
            Discover homes across Osun State
          </span>
        </div>

        {/* Headline */}
        <h1 className="mt-5 max-w-[720px] text-[2.5rem] font-extrabold leading-[1.04] tracking-tight sm:text-6xl lg:text-[4.5rem]">
          Find a place you&apos;ll love to call{" "}
          <span className="relative inline-block text-[#1F6BFF]">
            home.
            <Swoosh className="absolute -bottom-2.5 left-0 h-3 w-full text-[#1F6BFF]" />
          </span>
        </h1>

        {/* Description */}
        <p className="mt-7 max-w-[580px] text-base leading-8 text-white/80 sm:text-lg">
          Discover quality rental properties, connect with trusted property
          providers, and find your next home anywhere across Osun State.
        </p>

        {/* Search bar */}
        <form
          action="/properties"
          method="GET"
          className="relative z-10 mt-9 w-full max-w-[960px] rounded-2xl bg-white p-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.55)] ring-1 ring-white/20"
        >
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:gap-0">

            {/* Location */}
            <label
              htmlFor="location"
              className={`${fieldWrap} lg:border-r lg:border-[#E5E7EB]`}
            >
              <MapPin className="h-5 w-5 shrink-0 text-[#0B1220]" />

              <span className="min-w-0 flex-1">
                <span className={fieldLabel}>Location</span>

                <select
                  id="location"
                  name="location"
                  defaultValue=""
                  className={fieldSelect}
                >
                  <option value="">All of Osun</option>

                  {towns.map((town) => (
                    <option key={town} value={town}>
                      {town}
                    </option>
                  ))}
                </select>
              </span>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            </label>

            {/* Property type */}
            <label
              htmlFor="propertyType"
              className={`${fieldWrap} lg:border-r lg:border-[#E5E7EB]`}
            >
              <Home className="h-5 w-5 shrink-0 text-[#0B1220]" />

              <span className="min-w-0 flex-1">
                <span className={fieldLabel}>Property type</span>

                <select
                  id="propertyType"
                  name="type"
                  defaultValue=""
                  className={fieldSelect}
                >
                  <option value="">Any type</option>

                  {types.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </span>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            </label>

            {/* Budget */}
            <label
              htmlFor="budget"
              className={`${fieldWrap} lg:border-r lg:border-[#E5E7EB]`}
            >
              <Wallet className="h-5 w-5 shrink-0 text-[#0B1220]" />

              <span className="min-w-0 flex-1">
                <span className={fieldLabel}>Maximum budget</span>

                <select
                  id="budget"
                  name="maxPrice"
                  defaultValue=""
                  className={fieldSelect}
                >
                  {budgets.map((option) => (
                    <option key={option.label} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </span>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            </label>

            {/* Bedrooms */}
            <label
              htmlFor="bedrooms"
              className={fieldWrap}
            >
              <BedDouble className="h-5 w-5 shrink-0 text-[#0B1220]" />

              <span className="min-w-0 flex-1">
                <span className={fieldLabel}>Bedrooms</span>

                <select
                  id="bedrooms"
                  name="minBedrooms"
                  defaultValue=""
                  className={fieldSelect}
                >
                  {bedroomOptions.map((option) => (
                    <option key={option.label} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </span>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            </label>

            {/* Submit */}
            <button
              type="submit"
              className="mt-1 flex h-14 items-center justify-center gap-2.5 rounded-xl bg-[#0F62FE] px-8 text-[15px] font-semibold text-white shadow-lg shadow-[#0F62FE]/30 transition hover:bg-[#2F7BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 sm:col-span-2 lg:col-span-1 lg:ml-2 lg:mt-0 lg:h-auto lg:self-stretch"
            >
              <Search className="h-[18px] w-[18px]" />
              Search Properties
            </button>
          </div>
        </form>

        {/* Features + live statistics */}
        <div className="relative z-10 mt-9 flex flex-wrap items-center gap-y-6">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="flex items-center gap-4 pr-8 sm:border-r sm:border-white/15 sm:pr-10 sm:[&:not(:first-child)]:pl-8"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F62FE] shadow-lg shadow-[#0F62FE]/30">
                  <Icon className="h-5 w-5 text-white" />
                </span>

                <div>
                  <p className="text-[15px] font-semibold leading-5 text-white">
                    {feature.title}
                  </p>

                  <p className="mt-0.5 text-xs text-white/60">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}

          {statItems.length > 0 && (
            <div className="flex items-center divide-x divide-white/15 sm:pl-8">
              {statItems.map((item) => (
                <div
                  key={item.label}
                  className="px-5 first:pl-0 last:pr-0"
                >
                  <p className="text-xl font-extrabold leading-6 text-white">
                    {item.value}
                  </p>

                  <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-white/60">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom bar */}
        <div className="relative z-10 mt-12 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <span className="flex items-center gap-3 text-sm font-semibold">
              <MapPin className="h-5 w-5 fill-[#0F62FE] text-[#0F62FE]" />
              Osun State, Nigeria
            </span>

            <span className="hidden h-8 w-px bg-white/15 sm:block" />

            <span className="relative inline-block text-sm italic text-white/90">
              Your Dream Home is Just a Search Away!

              <Swoosh className="absolute -bottom-2 left-1/4 h-2 w-1/2 text-[#1F6BFF]" />
            </span>
          </div>

          <Link
            href="/properties"
            className="group inline-flex w-fit items-center gap-4 rounded-full border border-white/25 bg-black/60 py-2 pl-6 pr-2 text-sm font-semibold backdrop-blur transition hover:border-[#2563EB] hover:bg-[#2563EB]/10"
          >
            Browse all properties

            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
