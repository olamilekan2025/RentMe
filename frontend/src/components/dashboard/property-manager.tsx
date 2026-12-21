"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Plus } from "lucide-react";

import {
  createProperty,
  listMyProperties,
  type MyProperty,
} from "@/lib/properties";
import { ApiError } from "@/lib/api";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const labelClass = "mb-1.5 block text-xs font-medium text-[#E4E4E7]";

const propertyTypes = [
  "Self Contain",
  "Mini Flat",
  "Flat",
  "Duplex",
  "Detached House",
] as const;

const verificationColors: Record<string, string> = {
  VERIFIED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  PENDING: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  UNDER_REVIEW: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  REJECTED: "text-red-300 border-red-500/30 bg-red-500/10",
  SUSPENDED: "text-red-300 border-red-500/30 bg-red-500/10",
  NOT_SUBMITTED: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
};

export default function PropertyManager() {
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      setProperties(await listMyProperties());
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load your listings."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setFieldErrors({});
    setNotice("");

    const formData = new FormData(event.currentTarget);
    const value = (key: string) => String(formData.get(key) || "").trim();

    const input = {
      title: value("title"),
      description: value("description"),
      town: value("town"),
      address: value("address"),
      type: value("type") as (typeof propertyTypes)[number],
      bedrooms: Number(value("bedrooms")),
      bathrooms: Number(value("bathrooms")),
      price: Number(value("price")),
      features: value("features")
        .split(",")
        .map((feature) => feature.trim())
        .filter(Boolean),
    };

    const errors: Record<string, string> = {};

    if (input.title.length < 5) errors.title = "Enter a property title.";
    if (input.description.length < 20)
      errors.description = "Description must be at least 20 characters.";
    if (!input.town) errors.town = "Enter the town.";
    if (input.address.length < 5) errors.address = "Enter the address.";
    if (!input.type) errors.type = "Select a property type.";
    if (!Number.isInteger(input.bedrooms) || input.bedrooms < 0)
      errors.bedrooms = "Enter bedrooms.";
    if (!Number.isInteger(input.bathrooms) || input.bathrooms < 0)
      errors.bathrooms = "Enter bathrooms.";
    if (!Number.isInteger(input.price) || input.price < 1)
      errors.price = "Enter a valid yearly rent.";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);

    try {
      await createProperty(input);
      setNotice("Listing created. Submit it for verification from the Verification page.");
      setShowForm(false);
      event.currentTarget.reset();
      await load();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to create the listing."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {errorMessage}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Your listings</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Listings appear publicly but only show a verified badge after
            approval.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((value) => !value)}
          className="flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
        >
          <Plus size={16} />
          New listing
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-white/10 bg-[#0A0A0A] p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="title" className={labelClass}>
                Property title
              </label>
              <input id="title" name="title" className={inputClass} required />
              {fieldErrors.title && (
                <p className="mt-1 text-xs text-red-400">{fieldErrors.title}</p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="description" className={labelClass}>
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                required
                className={`${inputClass} h-auto py-3 leading-6`}
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs text-red-400">
                  {fieldErrors.description}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="town" className={labelClass}>
                Town
              </label>
              <input id="town" name="town" className={inputClass} required />
              {fieldErrors.town && (
                <p className="mt-1 text-xs text-red-400">{fieldErrors.town}</p>
              )}
            </div>
            <div>
              <label htmlFor="address" className={labelClass}>
                Address
              </label>
              <input
                id="address"
                name="address"
                className={inputClass}
                required
              />
              {fieldErrors.address && (
                <p className="mt-1 text-xs text-red-400">
                  {fieldErrors.address}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="type" className={labelClass}>
                Property type
              </label>
              <select id="type" name="type" className={inputClass} required>
                <option value="">Select type</option>
                {propertyTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              {fieldErrors.type && (
                <p className="mt-1 text-xs text-red-400">{fieldErrors.type}</p>
              )}
            </div>
            <div>
              <label htmlFor="price" className={labelClass}>
                Yearly rent (₦)
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="1"
                className={inputClass}
                required
              />
              {fieldErrors.price && (
                <p className="mt-1 text-xs text-red-400">{fieldErrors.price}</p>
              )}
            </div>
            <div>
              <label htmlFor="bedrooms" className={labelClass}>
                Bedrooms
              </label>
              <input
                id="bedrooms"
                name="bedrooms"
                type="number"
                min="0"
                className={inputClass}
                required
              />
              {fieldErrors.bedrooms && (
                <p className="mt-1 text-xs text-red-400">
                  {fieldErrors.bedrooms}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="bathrooms" className={labelClass}>
                Bathrooms
              </label>
              <input
                id="bathrooms"
                name="bathrooms"
                type="number"
                min="0"
                className={inputClass}
                required
              />
              {fieldErrors.bathrooms && (
                <p className="mt-1 text-xs text-red-400">
                  {fieldErrors.bathrooms}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="features" className={labelClass}>
                Features (comma separated)
              </label>
              <input
                id="features"
                name="features"
                placeholder="e.g. Water supply, Security, Parking"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 items-center justify-center rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {isSubmitting ? "Creating..." : "Create listing"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-11 rounded-xl border border-[#262626] px-6 text-sm font-medium text-zinc-300 transition hover:border-white/20"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
        </div>
      ) : properties.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
          <p className="text-sm text-zinc-500">
            No listings yet. Create your first property listing to get
            verified.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {properties.map((property) => (
            <li
              key={property.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0A0A0A] px-5 py-4"
            >
              <div>
                <p className="text-sm font-semibold text-white">
                  {property.title}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {property.town} · ₦{property.price.toLocaleString()}/yr ·{" "}
                  {property.status}
                </p>
              </div>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${verificationColors[property.verificationStatus] ?? verificationColors.NOT_SUBMITTED}`}
              >
                {property.verificationStatus.replace(/_/g, " ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
