import Link from "next/link";
import { ArrowRight, Search, MessageCircle, KeyRound, Building2, Camera, ClipboardList } from "lucide-react";

const seekerSteps = [
  {
    icon: Search,
    title: "Discover properties",
    description:
      "Search available rental listings by location, property type and your requirements.",
  },
  {
    icon: MessageCircle,
    title: "Contact the provider",
    description:
      "Send an enquiry to the agent or landlord responsible for the property.",
  },
  {
    icon: KeyRound,
    title: "Arrange your next step",
    description:
      "Discuss viewing arrangements and rental terms directly with the property provider.",
  },
];

const providerSteps = [
  {
    icon: Building2,
    title: "Create your account",
    description:
      "Register as an agent or landlord and set up your property profile.",
  },
  {
    icon: Camera,
    title: "Add your property",
    description:
      "Provide property details, location, rental price and clear photographs.",
  },
  {
    icon: ClipboardList,
    title: "Manage your listings",
    description:
      "Keep your listings organised and respond to enquiries from interested renters.",
  },
];

export default function HowItWorks() {
  return (
    <section className="border-y border-zinc-900 bg-[#050505] py-24">
      <div className="mx-auto max-w-[1440px] px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Simple from the start
          </p>
          <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
            A simpler way to rent and list properties.
          </h2>
          <p className="mt-5 leading-8 text-zinc-400">
            Whether you are searching for a home or looking to reach
            prospective renters, getting started is straightforward.
          </p>
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-7 sm:p-9">
            <div className="mb-8">
              <p className="text-sm font-semibold text-blue-400">
                FOR HOUSE SEEKERS
              </p>
              <h3 className="mt-2 text-2xl font-bold text-white">
                Find your next home
              </h3>
            </div>

            <div className="space-y-7">
              {seekerSteps.map((step, index) => {
                const Icon = step.icon;

                return (
                  <div key={step.title} className="flex gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-zinc-500">
                        STEP 0{index + 1}
                      </p>
                      <h4 className="mt-1 font-semibold text-white">
                        {step.title}
                      </h4>
                      <p className="mt-2 text-sm leading-6 text-zinc-400">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href="/properties"
              className="mt-9 inline-flex items-center gap-2 font-semibold text-blue-400 hover:text-blue-300"
            >
              Start exploring
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-7 sm:p-9">
            <div className="mb-8">
              <p className="text-sm font-semibold text-blue-400">
                FOR AGENTS AND LANDLORDS
              </p>
              <h3 className="mt-2 text-2xl font-bold text-white">
                Reach more potential renters
              </h3>
            </div>

            <div className="space-y-7">
              {providerSteps.map((step, index) => {
                const Icon = step.icon;

                return (
                  <div key={step.title} className="flex gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-zinc-500">
                        STEP 0{index + 1}
                      </p>
                      <h4 className="mt-1 font-semibold text-white">
                        {step.title}
                      </h4>
                      <p className="mt-2 text-sm leading-6 text-zinc-400">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href="/register"
              className="mt-9 inline-flex items-center gap-2 font-semibold text-blue-400 hover:text-blue-300"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}