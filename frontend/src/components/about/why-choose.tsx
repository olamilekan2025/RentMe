import { BadgeCheck } from "lucide-react";

const benefits = [
  "A central place to discover rental properties across Osun State.",
  "An organised browsing experience with search, filters and sorting.",
  "Convenient property enquiries sent directly from each listing.",
  "Dedicated dashboards and experiences for different account types.",
  "A platform focused specifically on the Osun State property market.",
];

export default function WhyChoose() {
  return (
    <section className="border-b border-zinc-900 bg-[#050505] px-8 py-24">
      <div className="mx-auto grid max-w-[1440px] gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            Why Choose RentMe Osun?
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            A simpler way to rent in Osun State.
          </h2>
          <p className="mt-5 leading-8 text-zinc-400">
            Instead of scattered listings and endless back-and-forth,
            RentMe Osun gives the rental market a single, organised home.
          </p>
        </div>
        <ul className="space-y-4">
          {benefits.map((benefit) => (
            <li
              key={benefit}
              className="flex items-start gap-4 rounded-2xl border border-zinc-800/60 bg-[#0A0A0A] px-6 py-5"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/15">
                <BadgeCheck className="h-3.5 w-3.5 text-blue-400" />
              </span>
              <span className="leading-7 text-zinc-300">{benefit}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
