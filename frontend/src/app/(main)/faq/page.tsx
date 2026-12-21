import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";

import FaqBrowser from "@/components/faq/faq-browser";

export const metadata = {
  title: "FAQ | RentMe Osun",
  description:
    "Find answers to common questions about finding properties, listing rentals and using RentMe Osun across Osun State.",
};

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-zinc-900">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[140px]" />
          <div className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-blue-500/[0.06] blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-[1440px] px-8 py-24 text-center lg:py-32">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            Help Center
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Frequently Asked{" "}
            <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Questions
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-zinc-400 sm:text-lg">
            Find answers to common questions about finding properties, listing
            rentals and using RentMe Osun.
          </p>
        </div>
      </section>

      {/* FAQ browser */}
      <section className="px-8 py-20">
        <div className="mx-auto max-w-[1440px]">
          <FaqBrowser />
        </div>
      </section>

      {/* Contact CTA */}
      <section className="px-8 pb-24">
        <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-3xl border border-blue-500/30 bg-[#0A0A0A] px-7 py-16 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-600/15 via-transparent to-transparent" />
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[480px] -translate-x-1/2 rounded-full bg-blue-600/15 blur-[100px]" />

          <div className="relative mx-auto max-w-3xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10">
              <MessageCircle className="h-6 w-6 text-blue-400" />
            </div>
            <h2 className="mt-7 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Still Have Questions?
            </h2>
            <p className="mt-5 leading-8 text-zinc-400">
              Can&apos;t find what you&apos;re looking for? Reach out to the
              RentMe Osun team and we&apos;ll help you move forward.
            </p>
            <Link
              href="/contact"
              className="mt-9 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition-all duration-300 hover:bg-blue-500"
            >
              Contact Us
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
