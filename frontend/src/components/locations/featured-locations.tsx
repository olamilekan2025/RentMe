import Link from "next/link";
import { Home, ChevronRight, MapPin } from "lucide-react";
import type { PublicLocation } from "@/lib/api/public";

interface FeaturedLocationsProps {
  locations: PublicLocation[];
}

function formatPrice(price: number) {
  return `₦${price.toLocaleString("en-NG")}`;
}

export default function FeaturedLocations({
  locations,
}: FeaturedLocationsProps) {
  const featured = locations.slice(0, 4);

  if (featured.length === 0) return null;

  return (
    <section className="relative mx-auto max-w-[1440px] px-8 pt-16">
      <div className="mb-8">
        <h2 className="text-2xl font-bold">Featured Locations</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Towns with the most available rental properties right now
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {featured.map((location) => (
          <Link
            key={location.town}
            href={`/properties?location=${encodeURIComponent(location.town)}`}
            className="group overflow-hidden rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 shadow-lg shadow-black/30 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10"
          >
            <div className="relative h-48 overflow-hidden bg-zinc-900">
              {location.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={location.image}
                  alt={location.town}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <MapPin size={36} className="text-zinc-700" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <h3 className="text-lg font-bold text-white">
                  {location.town}
                </h3>
                <p className="mt-1 text-xs text-zinc-300">Osun State</p>
              </div>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-zinc-400">
                  <Home size={16} className="text-blue-400" />
                  {location.propertyCount}{" "}
                  {location.propertyCount === 1
                    ? "property"
                    : "properties"}
                </span>
                <span className="font-semibold text-white">
                  avg {formatPrice(location.averagePrice)}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-blue-400">
                Explore Location
                <ChevronRight
                  size={16}
                  className="transition group-hover:translate-x-1"
                />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
