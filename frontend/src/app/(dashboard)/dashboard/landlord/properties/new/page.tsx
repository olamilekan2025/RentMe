"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  CheckCircle2,
  Eye,
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { ApiError } from "@/lib/api";
import {
  createProperty,
  uploadPropertyImage,
  type CreatePropertyPayload,
} from "@/lib/properties";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";
const labelClass = "mb-2 block text-sm text-zinc-300";
const errorClass = "mt-1.5 text-xs text-red-400";

const PROPERTY_TYPES = [
  "Self Contain",
  "Mini Flat",
  "Flat",
  "Duplex",
  "Detached House",
] as const;

const FEATURE_OPTIONS = [
  "Water Supply",
  "Electricity",
  "Security",
  "Parking",
  "Garden",
  "Balcony",
  "Furnished",
  "Prepaid Meter",
  "Borehole",
  "DSTV",
] as const;

const MAX_IMAGES = 20;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface UploadedImage {
  url: string;
  preview: string;
  name: string;
}

interface ImageUploadState {
  id: string;
  name: string;
  status: "uploading" | "done" | "error";
  error?: string;
}

function formatNaira(value: number) {
  return `₦${value.toLocaleString()}`;
}

export default function LandlordNewPropertyPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("");
  const [price, setPrice] = useState("");
  const [town, setTown] = useState("");
  const [address, setAddress] = useState("");
  const [bedrooms, setBedrooms] = useState("1");
  const [bathrooms, setBathrooms] = useState("1");
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [customFeature, setCustomFeature] = useState("");

  // Images
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [uploads, setUploads] = useState<ImageUploadState[]>([]);

  // UI state
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const isUploading = uploads.some((u) => u.status === "uploading");

  function toggleFeature(feature: string) {
    setSelectedFeatures((prev) =>
      prev.includes(feature)
        ? prev.filter((f) => f !== feature)
        : [...prev, feature]
    );
  }

  function addCustomFeature() {
    const value = customFeature.trim();
    if (!value || value.length > 100) return;
    if (!selectedFeatures.includes(value)) {
      setSelectedFeatures((prev) => [...prev, value]);
    }
    setCustomFeature("");
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const remaining = MAX_IMAGES - images.length - uploads.filter((u) => u.status !== "error").length;

    for (const file of files.slice(0, Math.max(0, remaining))) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setUploads((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            name: file.name,
            status: "error",
            error: "Only JPG, PNG or WEBP images are allowed.",
          },
        ]);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        setUploads((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            name: file.name,
            status: "error",
            error: "Image must be 5 MB or smaller.",
          },
        ]);
        continue;
      }

      const id = crypto.randomUUID();
      const preview = URL.createObjectURL(file);
      setUploads((prev) => [...prev, { id, name: file.name, status: "uploading" }]);

      try {
        const url = await uploadPropertyImage(file);
        setImages((prev) => [...prev, { url, preview, name: file.name }]);
        setUploads((prev) =>
          prev.map((u) => (u.id === id ? { ...u, status: "done" } : u))
        );
      } catch (error) {
        setUploads((prev) =>
          prev.map((u) =>
            u.id === id
              ? {
                  ...u,
                  status: "error",
                  error:
                    error instanceof ApiError
                      ? error.message
                      : "Upload failed. Please try again.",
                }
              : u
          )
        );
      } finally {
        URL.revokeObjectURL(preview);
      }
    }

    // Clear the input so the same file can be re-selected.
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function dismissUpload(id: string) {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};

    if (title.trim().length < 5)
      errors.title = "Title must be at least 5 characters.";
    else if (title.trim().length > 150)
      errors.title = "Title must be 150 characters or fewer.";

    if (description.trim().length < 20)
      errors.description = "Description must be at least 20 characters.";
    else if (description.trim().length > 5000)
      errors.description = "Description must be 5,000 characters or fewer.";

    if (!type) errors.type = "Select a property type.";

    const priceNum = Number(price);
    if (!price.trim() || !Number.isInteger(priceNum) || priceNum < 1)
      errors.price = "Enter a valid yearly rent amount.";

    if (town.trim().length < 2)
      errors.town = "Enter the town or city.";
    else if (town.trim().length > 100)
      errors.town = "Town must be 100 characters or fewer.";

    if (address.trim().length < 5)
      errors.address = "Enter the full property address.";
    else if (address.trim().length > 300)
      errors.address = "Address must be 300 characters or fewer.";

    const bedNum = Number(bedrooms);
    if (!Number.isInteger(bedNum) || bedNum < 0 || bedNum > 30)
      errors.bedrooms = "Bedrooms must be between 0 and 30.";

    const bathNum = Number(bathrooms);
    if (!Number.isInteger(bathNum) || bathNum < 0 || bathNum > 30)
      errors.bathrooms = "Bathrooms must be between 0 and 30.";

    if (images.length === 0)
      errors.images = "Add at least one property image.";

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit() {
    if (isSubmitting || isUploading) return;
    if (!validate()) return;

    setFormError("");
    setIsSubmitting(true);

    const input: CreatePropertyPayload = {
      title: title.trim(),
      description: description.trim(),
      town: town.trim(),
      address: address.trim(),
      type: type as CreatePropertyPayload["type"],
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      price: Number(price),
      images: images.map((img) => img.url),
      features: selectedFeatures.slice(0, 30),
    };

    try {
      await createProperty(input);
      router.push("/dashboard/landlord/properties");
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Unable to create the listing. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  const previewPrice = Number(price);
  const hasPreviewContent = title.trim().length > 0 || town.trim().length > 0;

  return (
    <DashboardShell
      title="Add New Property"
      description="Create a property listing and make it available to prospective tenants across Osun State."
      role="LANDLORD"
    >
      <div className="space-y-6">
        {/* Back link */}
        <Link
          href="/dashboard/landlord/properties"
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Listings
        </Link>

        {formError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {formError}
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          {/* Form */}
          <div className="space-y-6">
            {/* A. Basic information */}
            <section className={`${cardClass} p-6`}>
              <h2 className="text-lg font-bold text-white">
                Basic Information
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                The essentials house seekers see first.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="prop-title" className={labelClass}>
                    Property title
                  </label>
                  <input
                    id="prop-title"
                    type="text"
                    maxLength={150}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setFieldErrors((p) => ({ ...p, title: "" }));
                    }}
                    placeholder="e.g. Modern 2-bedroom flat in Osogbo"
                    className={inputClass}
                  />
                  {fieldErrors.title && (
                    <p className={errorClass}>{fieldErrors.title}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="prop-description" className={labelClass}>
                    Description
                  </label>
                  <textarea
                    id="prop-description"
                    rows={5}
                    maxLength={5000}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      setFieldErrors((p) => ({ ...p, description: "" }));
                    }}
                    placeholder="Describe the property — layout, condition, neighbourhood, what's included..."
                    className={`${inputClass} h-auto py-3 leading-6`}
                  />
                  <div className="mt-1 flex justify-between">
                    {fieldErrors.description ? (
                      <p className={errorClass}>{fieldErrors.description}</p>
                    ) : (
                      <span />
                    )}
                    <span className="text-xs text-zinc-600">
                      {description.length}/5000
                    </span>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prop-type" className={labelClass}>
                      Property type
                    </label>
                    <select
                      id="prop-type"
                      value={type}
                      onChange={(e) => {
                        setType(e.target.value);
                        setFieldErrors((p) => ({ ...p, type: "" }));
                      }}
                      className={inputClass}
                    >
                      <option value="">Select type</option>
                      {PROPERTY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.type && (
                      <p className={errorClass}>{fieldErrors.type}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="prop-price" className={labelClass}>
                      Yearly rent (₦)
                    </label>
                    <input
                      id="prop-price"
                      type="number"
                      min="1"
                      step="1"
                      value={price}
                      onChange={(e) => {
                        setPrice(e.target.value);
                        setFieldErrors((p) => ({ ...p, price: "" }));
                      }}
                      placeholder="e.g. 450000"
                      className={inputClass}
                    />
                    {fieldErrors.price ? (
                      <p className={errorClass}>{fieldErrors.price}</p>
                    ) : (
                      <p className="mt-1.5 text-xs text-zinc-600">
                        Billed per year
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* B. Location */}
            <section className={`${cardClass} p-6`}>
              <h2 className="text-lg font-bold text-white">Location</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Where the property is situated.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className={labelClass}>State</label>
                  <div className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-black/40 px-4 py-3 text-sm text-zinc-400">
                    <MapPin className="h-4 w-4 text-blue-400" />
                    Osun State
                    <span className="ml-auto text-xs text-zinc-600">
                      Platform coverage area
                    </span>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prop-town" className={labelClass}>
                      Town or city
                    </label>
                    <input
                      id="prop-town"
                      type="text"
                      maxLength={100}
                      value={town}
                      onChange={(e) => {
                        setTown(e.target.value);
                        setFieldErrors((p) => ({ ...p, town: "" }));
                      }}
                      placeholder="e.g. Osogbo, Ile-Ife, Ilesa"
                      className={inputClass}
                    />
                    {fieldErrors.town && (
                      <p className={errorClass}>{fieldErrors.town}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="prop-address" className={labelClass}>
                      Full address
                    </label>
                    <input
                      id="prop-address"
                      type="text"
                      maxLength={300}
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        setFieldErrors((p) => ({ ...p, address: "" }));
                      }}
                      placeholder="Street, area, landmark"
                      className={inputClass}
                    />
                    {fieldErrors.address && (
                      <p className={errorClass}>{fieldErrors.address}</p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* C. Features */}
            <section className={`${cardClass} p-6`}>
              <h2 className="text-lg font-bold text-white">
                Property Features
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Rooms and amenities included with the listing.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prop-bedrooms" className={labelClass}>
                    <span className="inline-flex items-center gap-1.5">
                      <BedDouble className="h-4 w-4 text-blue-400" />
                      Bedrooms
                    </span>
                  </label>
                  <input
                    id="prop-bedrooms"
                    type="number"
                    min="0"
                    max="30"
                    value={bedrooms}
                    onChange={(e) => {
                      setBedrooms(e.target.value);
                      setFieldErrors((p) => ({ ...p, bedrooms: "" }));
                    }}
                    className={inputClass}
                  />
                  {fieldErrors.bedrooms && (
                    <p className={errorClass}>{fieldErrors.bedrooms}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="prop-bathrooms" className={labelClass}>
                    <span className="inline-flex items-center gap-1.5">
                      <Bath className="h-4 w-4 text-blue-400" />
                      Bathrooms
                    </span>
                  </label>
                  <input
                    id="prop-bathrooms"
                    type="number"
                    min="0"
                    max="30"
                    value={bathrooms}
                    onChange={(e) => {
                      setBathrooms(e.target.value);
                      setFieldErrors((p) => ({ ...p, bathrooms: "" }));
                    }}
                    className={inputClass}
                  />
                  {fieldErrors.bathrooms && (
                    <p className={errorClass}>{fieldErrors.bathrooms}</p>
                  )}
                </div>
              </div>

              <div className="mt-5">
                <span className={labelClass}>Amenities</span>
                <div className="flex flex-wrap gap-2">
                  {FEATURE_OPTIONS.map((feature) => {
                    const active = selectedFeatures.includes(feature);
                    return (
                      <button
                        key={feature}
                        type="button"
                        onClick={() => toggleFeature(feature)}
                        aria-pressed={active}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "border-blue-500/60 bg-blue-500/15 text-blue-200"
                            : "border-zinc-700/60 bg-black/40 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                        }`}
                      >
                        {feature}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    maxLength={100}
                    value={customFeature}
                    onChange={(e) => setCustomFeature(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomFeature();
                      }
                    }}
                    placeholder="Add a custom feature..."
                    className={`${inputClass} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={addCustomFeature}
                    disabled={!customFeature.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:border-blue-500/50 hover:text-white disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </button>
                </div>
                {selectedFeatures.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedFeatures.map((feature) => (
                      <span
                        key={feature}
                        className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200"
                      >
                        {feature}
                        <button
                          type="button"
                          onClick={() => toggleFeature(feature)}
                          aria-label={`Remove ${feature}`}
                          className="text-blue-400/70 transition hover:text-blue-200"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* D. Images */}
            <section className={`${cardClass} p-6`}>
              <h2 className="text-lg font-bold text-white">
                Property Images
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                JPG, PNG or WEBP, up to 5 MB each · max {MAX_IMAGES} images.
                First image is the cover.
              </p>

              <div className="mt-5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleFiles(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={
                    images.length +
                      uploads.filter((u) => u.status !== "error").length >=
                    MAX_IMAGES
                  }
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700/60 bg-black/30 px-6 py-8 text-center transition hover:border-blue-500/50 hover:bg-blue-500/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ImagePlus className="h-8 w-8 text-blue-400" />
                  <span className="text-sm font-semibold text-white">
                    Click to upload photos
                  </span>
                  <span className="text-xs text-zinc-500">
                    or drag files here — uploaded to secure storage
                  </span>
                </button>

                {/* Upload progress/errors */}
                {uploads.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {uploads.map((upload) => (
                      <li
                        key={upload.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-black/40 px-4 py-2.5 text-sm"
                      >
                        <span className="min-w-0 truncate text-zinc-300">
                          {upload.name}
                        </span>
                        {upload.status === "uploading" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-blue-300">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Uploading...
                          </span>
                        ) : upload.status === "error" ? (
                          <span className="flex items-center gap-2">
                            <span className="text-xs text-red-400">
                              {upload.error}
                            </span>
                            <button
                              type="button"
                              onClick={() => dismissUpload(upload.id)}
                              aria-label="Dismiss"
                              className="text-zinc-500 hover:text-zinc-300"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {/* Uploaded previews */}
                {images.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {images.map((image, index) => (
                      <div
                        key={image.url}
                        className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-zinc-800 bg-black"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image.url}
                          alt={`Property photo ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {index === 0 && (
                          <span className="absolute left-2 top-2 rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          aria-label={`Remove image ${index + 1}`}
                          className="absolute right-2 top-2 rounded-lg bg-black/70 p-1.5 text-zinc-300 opacity-0 transition hover:bg-red-600 hover:text-white group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {fieldErrors.images && (
                  <p className={errorClass}>{fieldErrors.images}</p>
                )}
                {images.length > 0 && (
                  <p className="mt-2 text-xs text-zinc-500">
                    {images.length} of {MAX_IMAGES} images added
                  </p>
                )}
              </div>
            </section>

            {/* F. Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isSubmitting || isUploading}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {isSubmitting
                  ? "Creating..."
                  : isUploading
                    ? "Uploading images..."
                    : "Create Property"}
              </button>
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-6 py-3.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              >
                <Eye className="h-4 w-4" />
                {showPreview ? "Hide Preview" : "Preview Listing"}
              </button>
              <Link
                href="/dashboard/landlord/properties"
                className="rounded-xl border border-zinc-700 px-6 py-3.5 text-sm font-semibold text-zinc-400 transition hover:border-zinc-600 hover:text-white"
              >
                Cancel
              </Link>
            </div>
          </div>

          {/* E. Preview */}
          <aside className="xl:sticky xl:top-6 xl:self-start">
            {showPreview ? (
              <div className={`${cardClass} overflow-hidden`}>
                <div className="border-b border-white/10 px-5 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Local preview — not published yet
                  </p>
                </div>
                <div className="aspect-[16/10] bg-zinc-900">
                  {images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={images[0].url}
                      alt="Listing preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Building2 className="h-10 w-10 text-zinc-700" />
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <h3 className="text-base font-bold text-white">
                    {title.trim() || "Untitled property"}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-400">
                    <MapPin className="h-3.5 w-3.5" />
                    {town.trim() || "Town"}, Osun State
                  </p>
                  <div className="mt-3 flex items-center gap-4 text-xs text-zinc-500">
                    {type && <span>{type}</span>}
                    <span className="inline-flex items-center gap-1">
                      <BedDouble className="h-3.5 w-3.5" />
                      {bedrooms || 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Bath className="h-3.5 w-3.5" />
                      {bathrooms || 0}
                    </span>
                  </div>
                  <p className="mt-3 text-lg font-bold text-blue-400">
                    {Number.isInteger(previewPrice) && previewPrice > 0
                      ? `${formatNaira(previewPrice)}/year`
                      : "₦ — /year"}
                  </p>
                  {description.trim() && (
                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-zinc-400">
                      {description.trim()}
                    </p>
                  )}
                  {selectedFeatures.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {selectedFeatures.slice(0, 6).map((f) => (
                        <span
                          key={f}
                          className="rounded-full border border-zinc-800 px-2 py-0.5 text-[10px] text-zinc-500"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className={`${cardClass} flex w-full flex-col items-center justify-center gap-3 p-8 text-center transition hover:border-blue-500/40`}
              >
                <Eye className="h-8 w-8 text-zinc-600" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Preview your listing
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    See how it will appear to house seekers.
                  </p>
                </div>
                {hasPreviewContent && (
                  <span className="text-xs font-medium text-blue-400">
                    Form has content
                  </span>
                )}
              </button>
            )}
          </aside>
        </div>
      </div>
    </DashboardShell>
  );
}
