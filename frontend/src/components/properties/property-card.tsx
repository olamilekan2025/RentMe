
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  BedDouble,
  Bath,
  Bookmark,
  BookmarkCheck,
  Home,
  LoaderCircle,
} from "lucide-react";

import { Property, formatRent } from "@/lib/data/properties";
import VerificationBadge from "@/components/ui/verification-badge";
import { useAuth } from "@/context/auth-context";
import { useSavedProperties } from "@/context/saved-properties-context";

interface PropertyCardProps {
  property: Property;
}

export default function PropertyCard({ property }: PropertyCardProps) {
  const router = useRouter();

  const { user } = useAuth();

  const {
    isSaved,
    saveProperty,
    removeSavedProperty,
    isLoading: savedPropertiesLoading,
  } = useSavedProperties();

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  const saved = isSaved(property.id);

  async function handleSaveProperty() {
    setFeedback("");

    // Require login before saving.
    if (!user) {
      router.push(
        `/login?redirect=${encodeURIComponent(`/properties/${property.slug}`)}`
      );
      return;
    }

    // Only house seekers can save properties.
    if (user.role !== "USER") {
      setFeedback("Only house seeker accounts can save properties.");
      return;
    }

    setIsSaving(true);

    try {
      if (saved) {
        await removeSavedProperty(property.id);
      } else {
        await saveProperty(property.id);
      }
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Unable to update saved properties. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <article className="group overflow-hidden rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 shadow-lg shadow-black/30 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10">
      <div className="relative">
        <Link href={`/properties/${property.slug}`} className="block">
          <div className="relative h-60 w-full overflow-hidden bg-zinc-900">
            {property.images[0] ? (
              <img
                src={property.images[0]}
                alt={property.title}
                className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Home size={40} className="text-zinc-700" />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            {property.isSample && (
              <span className="absolute left-4 top-4 rounded-full border border-amber-500/30 bg-black/80 px-3 py-1.5 text-xs font-medium text-amber-300 shadow-lg backdrop-blur-sm">
                Sample listing
              </span>
            )}

            {property.isFeatured && (
              <span className="absolute right-4 top-4 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-blue-500/30">
                Featured
              </span>
            )}

            <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/95 px-5 py-2.5 text-sm font-semibold text-black shadow-lg backdrop-blur-sm">
                View details
              </span>
            </div>
          </div>
        </Link>

        {/* Save property button */}
        <button
          type="button"
          onClick={handleSaveProperty}
          disabled={isSaving || savedPropertiesLoading}
          aria-label={saved ? "Remove saved property" : "Save property"}
          title={saved ? "Remove from saved properties" : "Save property"}
          className={`absolute bottom-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
            saved
              ? "border-blue-500/50 bg-blue-600 text-white"
              : "border-white/20 bg-black/75 text-white hover:border-blue-500/50 hover:bg-blue-600"
          }`}
        >
          {isSaving ? (
            <LoaderCircle size={19} className="animate-spin" />
          ) : saved ? (
            <BookmarkCheck size={19} />
          ) : (
            <Bookmark size={19} />
          )}
        </button>
      </div>

      <Link href={`/properties/${property.slug}`} className="block">
        <div className="p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              {property.type}
            </p>

            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              Available
            </div>
          </div>

          <h3 className="mt-2 text-lg font-bold transition-colors group-hover:text-blue-400">
            {property.title}
          </h3>

          {property.verificationStatus === "VERIFIED" && (
            <div className="mt-2">
              <VerificationBadge type="property" verified />
            </div>
          )}

          <p className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
            <MapPin size={15} className="text-blue-400" />
            {property.town}, Osun State
          </p>

          <div className="mt-5 flex items-center gap-5 border-t border-zinc-800/50 pt-4 text-sm text-zinc-400">
            <span className="flex items-center gap-2">
              <BedDouble size={17} className="text-blue-400" />
              {property.bedrooms} beds
            </span>

            <span className="flex items-center gap-2">
              <Bath size={17} className="text-blue-400" />
              {property.bathrooms} baths
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="font-bold text-white">
              {formatRent(property.price)}
            </p>

            <div className="rounded-full border border-zinc-700/50 bg-white/[0.02] p-2 transition group-hover:border-blue-500/50 group-hover:bg-blue-500/10">
              <span className="text-sm font-semibold text-blue-400">
                →
              </span>
            </div>
          </div>
        </div>
      </Link>

      {feedback && (
        <p className="border-t border-red-500/20 bg-red-500/5 px-5 py-3 text-xs leading-5 text-red-400">
          {feedback}
        </p>
      )}
    </article>
  );
}
