import Link from "next/link";
import {
  Search,
  Building2,
  BriefcaseBusiness,
  ArrowRight,
} from "lucide-react";

const audiences = [
  {
    icon: Search,
    title: "House seekers",
    description:
      "Find rental homes, compare options and contact property providers across Osun State.",
    action: "Explore properties",
    href: "/properties",
  },
  {
    icon: BriefcaseBusiness,
    title: "Real estate agents",
    description:
      "Showcase properties you are authorised to market and manage enquiries from potential renters.",
    action: "Join as an agent",
    href: "/register?role=agent",
  },
  {
    icon: Building2,
    title: "Landlords and property owners",
    description:
      "Advertise your rental properties and organise tenants, rent records and property activities.",
    action: "Join as a landlord",
    href: "/register?role=landlord",
  },
];

export default function WhoItsFor() {
  return (
    <section className="bg-black py-24">
      <div className="mx-auto max-w-[1440px] px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Built for the property community
          </p>
          <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
            One platform. Different property needs.
          </h2>
          <p className="mt-5 leading-8 text-zinc-400">
            RentMe Osun connects the people searching for homes with the
            people who own, manage and market rental properties.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {audiences.map((audience) => {
            const Icon = audience.icon;

            return (
              <div
                key={audience.title}
                className="flex flex-col rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-7 transition hover:border-blue-500/50"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">
                  <Icon className="h-5 w-5 text-blue-400" />
                </div>

                <h3 className="mt-6 text-xl font-bold text-white">
                  {audience.title}
                </h3>

                <p className="mt-3 flex-1 text-sm leading-7 text-zinc-400">
                  {audience.description}
                </p>

                <Link
                  href={audience.href}
                  className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 transition hover:text-blue-300"
                >
                  {audience.action}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}