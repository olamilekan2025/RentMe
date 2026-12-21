
"use client";

import {
  Suspense,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Bath,
  MapPin,
  CheckCircle2,
  MessageCircle,
  Home,
  ShieldCheck,
  ClipboardList,
  X,
} from "lucide-react";

import { getPropertyFromApi } from "@/lib/api/properties";
import { ApiError } from "@/lib/api";
import { createEnquiry } from "@/lib/enquiries";
import { submitApplication } from "@/lib/applications";
import { useAuth } from "@/context/auth-context";
import {
  formatRent,
  type Property,
} from "@/lib/data/properties";
import VerificationBadge from "@/components/ui/verification-badge";
import SafetyNotice from "@/components/safety/safety-notice";
import ReportDialog from "@/components/safety/report-dialog";
import PropertyReviewsSection from "@/components/property/reviews-section";

function PropertyDetailsContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [property, setProperty] = useState<Property | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applyReference, setApplyReference] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProperty() {
      setIsLoading(true);
      setLoadError("");

      try {
        const result = await getPropertyFromApi(params.slug);

        if (active) {
          setProperty(result);
        }
      } catch (error) {
        if (active) {
          setProperty(null);

          if (error instanceof ApiError && error.status === 404) {
            setLoadError("not-found");
          } else {
            setLoadError(
              error instanceof Error
                ? error.message
                : "Unable to load this property. Please try again."
            );
          }
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadProperty();

    return () => {
      active = false;
    };
  }, [params.slug]);

  async function handleEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");

    if (!user) {
      router.push(
        `/login?redirect=${encodeURIComponent(`/properties/${params.slug}`)}`
      );
      return;
    }

    if (user.role !== "USER") {
      setSubmitError(
        "Only house seeker accounts can send property enquiries."
      );
      return;
    }

    if (!property) return;

    setIsSubmitting(true);

    try {
      await createEnquiry(property.id, {
        fullName,
        email,
        phone,
        message,
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : "Unable to send your enquiry. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function openApplyDialog() {
    setApplyError("");
    setApplyReference("");
    setApplyMessage("");

    if (!user) {
      router.push(
        `/login?redirect=${encodeURIComponent(`/properties/${params.slug}`)}`
      );
      return;
    }

    if (user.role !== "USER") {
      setApplyError(
        "Only house seeker accounts can submit rental applications."
      );
      return;
    }

    setApplyOpen(true);
  }

  async function handleApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApplyError("");

    if (!property) return;

    setApplySubmitting(true);

    try {
      const application = await submitApplication(property.id, {
        message: applyMessage.trim() || undefined,
      });
      setApplyReference(application.reference);
      setApplyOpen(false);
    } catch (err) {
      setApplyError(
        err instanceof ApiError
          ? err.message
          : "Unable to submit your application. Please try again."
      );
    } finally {
      setApplySubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-black px-5 text-white">
        <p className="animate-pulse text-sm text-zinc-400">
          Loading property details...
        </p>
      </main>
    );
  }

  if (loadError && loadError !== "not-found") {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-black px-5 text-white">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold">
            Unable to load property
          </h1>

          <p className="mt-3 text-sm text-zinc-400">
            {loadError}
          </p>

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

  if (!property) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-gradient-to-b from-black via-[#0A0A0A] to-black px-5 text-white">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 ring-1 ring-blue-500/20">
            <ShieldCheck className="text-blue-400" size={32} />
          </div>

          <h1 className="mt-6 text-3xl font-bold">
            Property not found
          </h1>

          <p className="mt-3 text-zinc-400">
            This property may have been removed or the link may be incorrect.
          </p>

          <Link
            href="/properties"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40"
          >
            <ArrowLeft size={17} />
            Browse properties
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-black via-[#0A0A0A] to-black pb-24 text-white">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-blue-600/5 blur-[150px]" />
        <div className="absolute right-0 top-40 h-[500px] w-[500px] rounded-full bg-purple-600/5 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-8 pt-8">
        <Link
          href="/properties"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-zinc-800/50 bg-white/[0.02] px-4 py-2 text-sm text-zinc-400 transition hover:border-blue-500/50 hover:bg-blue-500/10 hover:text-blue-400"
        >
          <ArrowLeft size={17} />
          Back to properties
        </Link>

        {/* Property heading */}
        <div className="mb-7">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400 ring-1 ring-blue-500/20">
              {property.type}
            </span>

            {property.isSample && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-300 shadow-lg shadow-amber-500/10">
                Sample listing — not verified
              </span>
            )}

            {property.verificationStatus === "VERIFIED" && (
              <VerificationBadge type="property" verified size="md" />
            )}
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {property.title}
          </h1>

          <p className="mt-3 flex items-center gap-2 text-sm text-zinc-400">
            <MapPin size={16} className="text-blue-400" />
            {property.address}
          </p>
        </div>

        {/* Property images */}
        <div className="grid gap-3 md:grid-cols-3">
          {property.images.map((image, index) => (
            <div
              key={`${image}-${index}`}
              className={`group relative overflow-hidden rounded-2xl border border-zinc-800/50 shadow-lg shadow-black/30 ${
                index === 0 ? "md:col-span-2" : ""
              }`}
            >
              <img
                src={image}
                alt={`${property.title} — photo ${index + 1}`}
                className={`w-full object-cover transition duration-700 group-hover:scale-105 ${
                  index === 0
                    ? "h-[280px] sm:h-[430px]"
                    : "h-[210px]"
                }`}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            </div>
          ))}
        </div>

        {/* Property content */}
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
          <div className="space-y-9">
            {/* Overview */}
            <section className="border-b border-zinc-800/50 pb-8">
              <h2 className="text-xl font-bold">
                Property overview
              </h2>

              <p className="mt-4 leading-8 text-zinc-400">
                {property.description}
              </p>

              <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="group rounded-xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-4 shadow-lg shadow-black/20 transition hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-500/10">
                  <BedDouble className="mb-3 text-blue-400" size={21} />
                  <p className="text-lg font-semibold">
                    {property.bedrooms}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Bedrooms
                  </p>
                </div>

                <div className="group rounded-xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-4 shadow-lg shadow-black/20 transition hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-500/10">
                  <Bath className="mb-3 text-blue-400" size={21} />
                  <p className="text-lg font-semibold">
                    {property.bathrooms}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Bathrooms
                  </p>
                </div>

                <div className="group rounded-xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-4 shadow-lg shadow-black/20 transition hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-500/10">
                  <Home className="mb-3 text-blue-400" size={21} />
                  <p className="text-lg font-semibold">
                    {property.type}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Property type
                  </p>
                </div>
              </div>
            </section>

            {/* Features */}
            <section className="border-b border-zinc-800/50 pb-8">
              <h2 className="text-xl font-bold">
                Property features
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {property.features.map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-3 rounded-lg border border-zinc-800/30 bg-white/[0.02] px-4 py-3 text-sm text-zinc-300 transition hover:border-blue-500/30 hover:bg-blue-500/5"
                  >
                    <CheckCircle2 size={17} className="text-blue-400" />
                    {feature}
                  </div>
                ))}
              </div>
            </section>

            {/* Location */}
            <section className="border-b border-zinc-800/50 pb-8">
              <h2 className="text-xl font-bold">
                Location
              </h2>

              <div className="mt-5 flex items-start gap-4 rounded-xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-5 shadow-lg shadow-black/20">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                  <MapPin className="text-blue-400" size={22} />
                </div>

                <div>
                  <p className="font-semibold">
                    {property.town}, Osun State
                  </p>

                  <p className="mt-1 text-sm text-zinc-500">
                    Confirm the exact address with the property representative.
                  </p>
                </div>
              </div>
            </section>

            {/* Important information */}
            <section>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                  <ShieldCheck className="text-blue-400" size={20} />
                </div>

                <h2 className="text-xl font-bold">
                  Important information
                </h2>
              </div>

              <p className="mt-4 text-sm leading-7 text-zinc-400">
                {property.isSample
                  ? "This is demonstration content, not a verified property advertisement. Ownership, condition, rent and availability have not been confirmed. Inspect the property and verify all details before making any payment."
                  : "Please verify the property's ownership, condition, rent and availability before making any payment."}
              </p>

              <div className="mt-5">
                <SafetyNotice />
              </div>

              <div className="mt-4 flex items-center gap-3">
                <ReportDialog
                  propertyId={property.id}
                  reportedLabel="property"
                />
                <span className="text-xs text-zinc-600">
                  Suspicious listing? Report it to our trust &amp; safety
                  team.
                </span>
              </div>
            </section>
          </div>

          {/* Enquiry and rent card */}
          <aside>
            <div className="sticky top-8 overflow-hidden rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 opacity-50" />

              <p className="text-sm text-zinc-400">
                Advertised annual rent
              </p>

              <h2 className="mt-2 text-3xl font-bold">
                {formatRent(property.price)}
              </h2>

              <p className="mt-2 text-xs text-zinc-500">
                Confirm additional fees and payment terms with the representative.
              </p>

              <div className="my-6 border-t border-zinc-800/50" />

              <h3 className="text-lg font-semibold">
                Interested in this property?
              </h3>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Send an enquiry to express your interest.
              </p>

              {submitted ? (
                <div className="mt-6 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 ring-1 ring-blue-500/20">
                  <CheckCircle2 className="mb-3 text-blue-400" size={24} />

                  <p className="font-semibold">
                    Enquiry form completed
                  </p>

                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    Your enquiry has been sent to the property
                    representative. They will contact you using the details
                    you provided.
                  </p>

                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-4 text-sm font-semibold text-blue-400 hover:text-blue-300"
                  >
                    Submit another enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEnquiry} className="mt-6 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm text-zinc-300">
                      Full name
                    </label>

                    <input
                      required
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      placeholder="Enter your full name"
                      className="w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-zinc-300">
                      Email address
                    </label>

                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-zinc-300">
                      Phone number
                    </label>

                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="Enter your phone number"
                      className="w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-zinc-300">
                      Your message
                    </label>

                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="I am interested in this property..."
                      className="w-full resize-none rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20"
                    />
                  </div>

                  {submitError && (
                    <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40 disabled:opacity-60"
                  >
                    <MessageCircle size={17} />
                    {isSubmitting ? "Sending..." : "Send enquiry"}
                  </button>

                  {!user && (
                    <p className="text-center text-xs text-zinc-500">
                      You will be asked to log in or create a house seeker
                      account to send an enquiry.
                    </p>
                  )}
                </form>
              )}
            </div>

            {/* Rental application */}
            <div className="mt-5 overflow-hidden rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 opacity-50" />

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                  <ClipboardList className="text-blue-400" size={20} />
                </div>
                <h3 className="text-lg font-semibold">
                  Ready to rent?
                </h3>
              </div>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Submit a rental application to formally express your
                interest. The property owner will review it and update
                its status.
              </p>

              {applyReference ? (
                <div className="mt-5 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 ring-1 ring-blue-500/20">
                  <CheckCircle2 className="mb-3 text-blue-400" size={24} />
                  <p className="font-semibold">
                    Application submitted
                  </p>
                  <p className="mt-1 font-mono text-xs text-blue-300">
                    {applyReference}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    Track its progress under Rental Applications in your
                    dashboard.
                  </p>
                  <Link
                    href="/dashboard/user/applications"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
                  >
                    View my applications
                    <ArrowRight size={15} />
                  </Link>
                </div>
              ) : (
                <>
                  {applyError && !applyOpen && (
                    <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                      {applyError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={openApplyDialog}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40"
                  >
                    <ClipboardList size={17} />
                    Apply to rent this property
                  </button>
                  {!user && (
                    <p className="mt-3 text-center text-xs text-zinc-500">
                      You will be asked to log in or create a house seeker
                      account to apply.
                    </p>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>

        <PropertyReviewsSection propertyId={property.id} />
      </div>

      {/* Rental application dialog */}
      {applyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => !applySubmitting && setApplyOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Apply to rent this property"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-[#0A0A0A] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800/60 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Rental application
                </h2>
                <p className="mt-0.5 truncate text-xs text-zinc-500">
                  {property.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                disabled={applySubmitting}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleApply} className="space-y-4 px-6 py-5">
              <div>
                <label
                  htmlFor="apply-message"
                  className="mb-2 block text-sm text-zinc-300"
                >
                  Message to the property owner{" "}
                  <span className="text-zinc-500">(optional)</span>
                </label>
                <textarea
                  id="apply-message"
                  rows={5}
                  maxLength={2000}
                  value={applyMessage}
                  onChange={(event) => setApplyMessage(event.target.value)}
                  placeholder="Introduce yourself and mention your rental plans..."
                  className="w-full resize-none rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20"
                />
                <p className="mt-1 text-right text-[11px] text-zinc-600">
                  {applyMessage.length}/2000
                </p>
              </div>

              {applyError && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {applyError}
                </p>
              )}

              <button
                type="submit"
                disabled={applySubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40 disabled:opacity-60"
              >
                <ClipboardList size={17} />
                {applySubmitting
                  ? "Submitting..."
                  : "Submit application"}
              </button>

              <p className="text-center text-xs leading-5 text-zinc-500">
                You can only have one active application per property. You
                can withdraw it later from your dashboard.
              </p>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default function PropertyDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-black text-white">
          <p className="text-sm text-zinc-400">
            Loading property details...
          </p>
        </main>
      }
    >
      <PropertyDetailsContent />
    </Suspense>
  );
}
