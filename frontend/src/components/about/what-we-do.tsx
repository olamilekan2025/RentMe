import {
  Building2,
  Heart,
  Mail,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

const capabilities = [
  {
    icon: Search,
    title: "Property Discovery",
    description:
      "House seekers can browse available rental listings across Osun State, filter by location, property type, budget and bedrooms, and compare options in one place.",
  },
  {
    icon: Building2,
    title: "Property Listings",
    description:
      "Landlords and agents can create and manage property listings with real details — photos, rent, location and specifications — from their dashboards.",
  },
  {
    icon: Mail,
    title: "Enquiries",
    description:
      "Prospective tenants can send enquiries directly from a listing, connecting interested house seekers with the people managing the property.",
  },
  {
    icon: Heart,
    title: "Saved Properties",
    description:
      "Registered users can save properties they're interested in and return to them later from their account.",
  },
  {
    icon: UserCheck,
    title: "Account Verification",
    description:
      "Agents and landlords go through an identity verification process, giving the platform a layer of accountability for public profiles.",
  },
  {
    icon: ShieldCheck,
    title: "Property Management",
    description:
      "Authorised landlords and agents get dedicated dashboards to organise listings, track activity and manage their rental business.",
  },
];

export default function WhatWeDo() {
  return (
    <section className="border-b border-zinc-900 bg-[#050505] px-8 py-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-14 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            What We Do
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Everything rental, in one platform.
          </h2>
          <p className="mt-4 leading-7 text-zinc-400">
            RentMe Osun brings the key parts of the rental process together —
            from discovering a property to managing it after it&apos;s
            listed.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-7 transition-all duration-300 hover:border-blue-500/40 hover:bg-[#0C0F16]"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-blue-600/0 blur-3xl transition-all duration-500 group-hover:bg-blue-600/15" />
                <div className="relative">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 transition group-hover:border-blue-500/40">
                    <Icon className="h-5 w-5 text-blue-400" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-zinc-400">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
