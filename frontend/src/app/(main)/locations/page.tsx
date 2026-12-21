import { Suspense } from "react";

import LocationsHero from "@/components/locations/locations-hero";
import FeaturedLocations from "@/components/locations/featured-locations";
import AllLocations from "@/components/locations/all-locations";
import WhyChooseLocation from "@/components/locations/why-choose-location";
import LocationsCTA from "@/components/locations/locations-cta";

import { getPublicLocations } from "@/lib/api/public";

async function LocationsData() {
  const locations = await getPublicLocations().catch(() => []);

  return (
    <>
      <FeaturedLocations locations={locations} />
      <AllLocations locations={locations} />
    </>
  );
}

export default function LocationsPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-black via-[#0A0A0A] to-black pb-24 text-white">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-blue-600/5 blur-[150px]" />
        <div className="absolute right-0 top-40 h-[500px] w-[500px] rounded-full bg-purple-600/5 blur-[120px]" />
      </div>

      <LocationsHero />
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1440px] px-8 pt-16">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-56 animate-pulse rounded-2xl border border-zinc-800/50 bg-zinc-900/50"
                />
              ))}
            </div>
          </div>
        }
      >
        <LocationsData />
      </Suspense>
      <WhyChooseLocation />
      <LocationsCTA />
    </main>
  );
}
