import { Suspense } from "react";

import Hero from "@/components/landing/hero";
import ProductPreview from "@/components/landing/product-preview";
import Features from "@/components/landing/features";
import HowItWorks from "@/components/landing/how-it-works";
import WhoItsFor from "@/components/landing/who-its-for";
import PricingPreview from "@/components/landing/pricing-preview";
import FinalCTA from "@/components/landing/final-cta";

import { getPublicOverview } from "@/lib/api/public";
import { getPropertiesFromApi } from "@/lib/api/properties";

async function MarketplaceData() {
  const [overview, featured] = await Promise.all([
    getPublicOverview().catch(() => null),
    getPropertiesFromApi({ featured: "true", limit: "4" }).catch(() => ({
      properties: [],
      pagination: { total: 0, page: 1, limit: 4, totalPages: 0 },
    })),
  ]);

  return (
    <>
      <Hero
        towns={overview?.towns ?? []}
        types={overview?.types ?? []}
        stats={overview?.stats ?? null}
      />
      <ProductPreview
        properties={featured.properties.slice(0, 2)}
        overview={overview}
      />
    </>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#000000]">
      <Suspense
        fallback={
          <div className="min-h-[80vh] animate-pulse bg-[#050505]" />
        }
      >
        <MarketplaceData />
      </Suspense>
      <Features />
      <HowItWorks />
      <WhoItsFor />
      <PricingPreview />
      <FinalCTA />
    </main>
  );
}
