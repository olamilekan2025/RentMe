import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

const benefits = [
  "Create a property provider account",
  "Prepare and manage property listings",
  "Receive enquiries from interested renters",
  "Organise your property information",
];

export default function PricingPreview() {
  return (
    <section className="border-y border-zinc-900 bg-[#050505] py-24">
      <div className="mx-auto max-w-[1440px] px-8">
        <div className="rounded-3xl border border-zinc-800 bg-[#0A0A0A] p-8 text-center sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Simple plans. Clear value.
          </p>

          <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
            Your property journey starts here.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-8 text-zinc-400">
            We are developing flexible options for agents and landlords.
            Create an account to get started and manage your property
            information in one place.
          </p>

          <div className="mx-auto mt-9 max-w-md text-left">
            <ul className="space-y-4">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/15">
                    <Check className="h-3 w-3 text-blue-400" />
                  </span>
                  <span className="text-sm text-zinc-300">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/register"
            className="mt-10 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white transition hover:bg-blue-700"
          >
            Create your account
            <ArrowRight className="h-4 w-4" />
          </Link>

          <p className="mt-5 text-xs text-zinc-500">
            Listing plans and subscription pricing will be announced when
            they are finalised.
          </p>
        </div>
      </div>
    </section>
  );
}