import { Building2, Home, Users } from "lucide-react";

const audiences = [
  {
    icon: Home,
    title: "House Seekers",
    description:
      "People looking for rental accommodation in Osun State — browse listings, save favourites and send enquiries without the usual hassle.",
  },
  {
    icon: Building2,
    title: "Landlords",
    description:
      "Property owners who want to showcase their rental properties, reach serious tenants and manage their listings in one organised place.",
  },
  {
    icon: Users,
    title: "Agents",
    description:
      "Property professionals who want to manage listings, connect with prospective tenants and grow their rental business across the state.",
  },
];

export default function WhoWeServe() {
  return (
    <section className="border-b border-zinc-900 px-8 py-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-14 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            Who We Serve
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built for every side of the market.
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {audiences.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-8 text-center transition-all duration-300 hover:border-blue-500/40"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-600/25">
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="mt-5 text-lg font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
