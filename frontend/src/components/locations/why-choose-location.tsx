import { MapPin, Home, Building2, ArrowRight } from "lucide-react";

export default function WhyChooseLocation() {
  const benefits = [
    {
      icon: MapPin,
      title: "Discover Neighbourhoods",
      description:
        "Explore different areas to find the one that matches your lifestyle and preferences.",
    },
    {
      icon: Home,
      title: "Compare Properties",
      description:
        "View available rental properties across different locations to make the best choice.",
    },
    {
      icon: Building2,
      title: "Find Suitable Areas",
      description:
        "Identify locations with the amenities, schools and facilities you need.",
    },
    {
      icon: ArrowRight,
      title: "Connect with Providers",
      description:
        "Find landlords and agents in your preferred area who can help you secure a home.",
    },
  ];

  return (
    <section className="relative mx-auto max-w-[1440px] px-8 pt-16">
      <div className="rounded-3xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-8 lg:p-12 shadow-2xl shadow-black/30 backdrop-blur-xl">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Why Explore Locations Before Renting?
          </h2>
          <p className="mt-3 text-zinc-400">
            Understanding your neighbourhood helps you make informed decisions
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="rounded-xl border border-zinc-800/50 bg-white/[0.02] p-6 transition hover:border-blue-500/30 hover:bg-blue-500/5"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                  <Icon className="text-blue-400" size={24} />
                </div>
                <h3 className="mt-4 font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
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
