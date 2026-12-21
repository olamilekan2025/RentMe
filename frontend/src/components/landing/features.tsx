import {
  Search,
  MapPin,
  Building2,
  Users,
  Wallet,
  Wrench,
  Heart,
  MessageCircle,
} from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Easy property discovery",
    description:
      "Search rental properties by town, property type, price range and other useful details.",
  },
  {
    icon: MapPin,
    title: "Osun-focused locations",
    description:
      "Explore rental opportunities in Osogbo, Ile-Ife, Ilesa, Ede and other Osun communities.",
  },
  {
    icon: Building2,
    title: "Property listing tools",
    description:
      "Give landlords and agents a central place to publish and manage their property listings.",
  },
  {
    icon: MessageCircle,
    title: "Direct enquiries",
    description:
      "Make it easier for house seekers to contact the person responsible for a property.",
  },
  {
    icon: Heart,
    title: "Save favourite homes",
    description:
      "Registered users can keep track of properties they are interested in.",
  },
  {
    icon: Users,
    title: "Tenant management",
    description:
      "Help landlords and property managers organise tenant information and rental records.",
  },
  {
    icon: Wallet,
    title: "Rent and expense tracking",
    description:
      "Keep rental income, outstanding balances and property expenses organised.",
  },
  {
    icon: Wrench,
    title: "Maintenance management",
    description:
      "Organise maintenance requests and keep track of property-related issues.",
  },
];

export default function Features() {
  return (
    <section className="bg-black py-24">
      <div className="mx-auto max-w-[1440px] px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Everything in one place
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            More than a property listing platform.
          </h2>
          <p className="mt-5 leading-8 text-zinc-400">
            RentMe Osun brings property discovery and rental management
            together, helping house seekers, agents and property owners work
            with greater clarity.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-500/60"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                  <Icon className="h-5 w-5 text-blue-400" />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-white">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-zinc-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}