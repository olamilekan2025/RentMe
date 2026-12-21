
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkX,
  BedDouble,
  Bath,
  MapPin,
  RefreshCw,
  Search,
  Trash2,
  Home,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useAuth } from "@/context/auth-context";
import { useSavedProperties } from "@/context/saved-properties-context";
import { apiRequest } from "@/lib/api";
import { formatRent, type Property } from "@/lib/data/properties";

interface BackendSavedProperty
  extends Omit<Property, "id" | "status" | "isSample"> {
  _id: string;
  status: "AVAILABLE" | "RENTED";
  isSample?: boolean;
}

interface SavedPropertyRecord {
  _id: string;
  property: BackendSavedProperty | null;
  createdAt: string;
}

interface SavedPropertiesResponse {
  success: boolean;
  message: string;
  data: {
    savedProperties: SavedPropertyRecord[];
  };
}

type SavedItem = Property & { savedAt: string };

function normalizeProperty(
  property: BackendSavedProperty,
  savedAt: string
): SavedItem {
  return {
    ...property,
    id: property._id,
    isSample: Boolean(property.isSample),
    status: property.status.toLowerCase() as Property["status"],
    savedAt,
  };
}

function formatSavedDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function SavedPropertiesPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth();
  const { removeSavedProperty: removeSavedPropertyGlobal } =
    useSavedProperties();

  const [properties, setProperties] = useState<SavedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadSavedProperties = useCallback(async () => {
    if (authLoading) return;

    if (!user || user.role !== "USER" || !accessToken) {
      setProperties([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response =
        await apiRequest<SavedPropertiesResponse>(
          "/saved-properties"
        );

      const savedProperties = response.data.savedProperties
        .filter(
          (
            record
          ): record is SavedPropertyRecord & {
            property: BackendSavedProperty;
          } => Boolean(record.property)
        )
        .map((record) => normalizeProperty(record.property, record.createdAt));

      setProperties(savedProperties);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your saved properties."
      );
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, user, accessToken]);

  useEffect(() => {
    void loadSavedProperties();
  }, [loadSavedProperties]);

  async function handleRemove(propertyId: string) {
    if (!accessToken) {
      setError("Please log in again to manage your saved properties.");
      return;
    }

    setRemovingId(propertyId);
    setError("");

    try {
      // Removing through the shared context keeps saved-property state in
      // sync across the app (bookmark icons, counts, this list).
      await removeSavedPropertyGlobal(propertyId);

      setProperties((current) =>
        current.filter((property) => property.id !== propertyId)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove this property. Please try again."
      );
    } finally {
      setRemovingId(null);
    }
  }

  if (authLoading) {
    return (
      <DashboardShell
        title="Saved Properties"
        description="Keep track of the properties you love and revisit them whenever you're ready."
        role="USER"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-24 rounded-2xl bg-zinc-900" />
          <div className="h-72 rounded-2xl bg-zinc-900" />
        </div>
      </DashboardShell>
    );
  }

  if (!user || user.role !== "USER") {
    return (
      <DashboardShell
        title="Saved Properties"
        description="Keep track of the properties you love and revisit them whenever you're ready."
        role="USER"
      >
        <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
          <BookmarkX className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            House seeker account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Please sign in with a house seeker account to view saved properties.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Sign in
            <ArrowRight size={16} />
          </Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Saved Properties"
      description="Keep track of the properties you love and revisit them whenever you're ready."
      role="USER"
    >
      <div className="space-y-7">
        {/* Page heading */}
        <section className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#10234A] via-[#0B1428] to-[#080808] p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-blue-600/15 blur-3xl" />

          <div className="relative z-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <Bookmark size={23} />
            </div>

            <h2 className="mt-5 text-2xl font-bold text-white">
              Your shortlisted homes
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-7 text-zinc-300">
              Keep track of properties you are interested in and
              return to them whenever you are ready.
            </p>
          </div>
        </section>

        {/* Properties heading */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">
                Saved listings
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                {isLoading
                  ? "Loading your saved properties..."
                  : `${properties.length} ${
                      properties.length === 1
                        ? "property"
                        : "properties"
                    } saved`}
              </p>
            </div>

            <Link
              href="/properties"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-blue-500/40 hover:text-blue-400"
            >
              <Search size={16} />
              Find properties
            </Link>
          </div>
        </section>

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5"
          >
            <p className="text-sm text-red-400">{error}</p>

            <button
              type="button"
              onClick={() => void loadSavedProperties()}
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        )}

        {/* Loading state */}
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-[390px] animate-pulse rounded-2xl border border-white/10 bg-[#0A0A0A]"
              />
            ))}
          </div>
        ) : properties.length > 0 ? (
          /* Saved property cards */
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {properties.map((property) => {
              const isRented = property.status === "rented";

              return (
              <article
                key={property.id}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0A] transition hover:border-blue-500/40"
              >
                {(() => {
                  const imageBlock = (
                    <div className="relative h-52 overflow-hidden bg-zinc-900">
                      {property.images[0] ? (
                        <img
                          src={property.images[0]}
                          alt={property.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Home className="h-10 w-10 text-zinc-700" />
                        </div>
                      )}

                      {property.isSample && (
                        <span className="absolute left-3 top-3 rounded-full border border-amber-500/30 bg-black/80 px-3 py-1.5 text-xs font-medium text-amber-300">
                          Sample listing
                        </span>
                      )}
                    </div>
                  );

                  return isRented ? (
                    imageBlock
                  ) : (
                    <Link href={`/properties/${property.slug}`} className="block">
                      {imageBlock}
                    </Link>
                  );
                })()}

                <div className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                      {property.type}
                    </span>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        isRented
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      }`}
                    >
                      {isRented ? "No longer available" : "Available"}
                    </span>
                  </div>

                  {isRented ? (
                    <h3 className="mt-2 text-lg font-bold text-white">
                      {property.title}
                    </h3>
                  ) : (
                    <Link
                      href={`/properties/${property.slug}`}
                      className="mt-2 block"
                    >
                      <h3 className="text-lg font-bold text-white transition hover:text-blue-400">
                        {property.title}
                      </h3>
                    </Link>
                  )}

                  <p className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
                    <MapPin size={15} className="text-blue-400" />
                    {property.town}, Osun State
                  </p>
                  {property.address && (
                    <p className="mt-1 truncate text-xs text-zinc-500">
                      {property.address}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-zinc-600">
                    Saved {formatSavedDate(property.savedAt)}
                  </p>

                  <div className="mt-4 flex items-center gap-5 border-t border-white/10 pt-4 text-sm text-zinc-400">
                    <span className="flex items-center gap-2">
                      <BedDouble size={16} className="text-blue-400" />
                      {property.bedrooms} beds
                    </span>

                    <span className="flex items-center gap-2">
                      <Bath size={16} className="text-blue-400" />
                      {property.bathrooms} baths
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <p className="font-bold text-white">
                      {formatRent(property.price)}
                    </p>

                    <button
                      type="button"
                      onClick={() => void handleRemove(property.id)}
                      disabled={removingId === property.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs font-semibold text-red-400 transition hover:border-red-500/40 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {removingId === property.id ? (
                        <RefreshCw
                          size={14}
                          className="animate-spin"
                        />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      Remove
                    </button>
                  </div>

                  {isRented ? (
                    <span className="mt-4 flex cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm font-semibold text-zinc-500">
                      No longer available
                    </span>
                  ) : (
                    <Link
                      href={`/properties/${property.slug}`}
                      className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-blue-600/10 px-4 py-3 text-sm font-semibold text-blue-400 transition hover:bg-blue-600 hover:text-white"
                    >
                      View property details
                      <ArrowRight size={16} />
                    </Link>
                  )}
                </div>
              </article>
              );
            })}
          </div>
        ) : !error ? (
          /* Empty state */
          <section className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
              <BookmarkX size={30} />
            </div>

            <h2 className="mt-6 text-xl font-bold text-white">
              No saved properties yet
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-zinc-500">
              When you find a property you like, click its bookmark
              icon to save it here. You can return to your shortlist
              whenever you want.
            </p>

            <Link
              href="/properties"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Browse Properties
              <ArrowRight size={17} />
            </Link>
          </section>
        ) : null}

        {/* Footer note */}
        {!isLoading && properties.length > 0 && (
          <p className="text-center text-xs leading-6 text-zinc-600">
            Remember to verify property ownership, condition, rent
            and availability before making any payment.
          </p>
        )}

        <Link
          href="/dashboard/user"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 transition hover:text-blue-400"
        >
          <ArrowLeft size={16} />
          Back to overview
        </Link>
      </div>
    </DashboardShell>
  );
}
