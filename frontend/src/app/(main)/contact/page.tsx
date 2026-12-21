import Link from "next/link";
import {
  ArrowRight,
  Building2,
  HelpCircle,
  MessageSquare,
  Search,
  Wrench,
} from "lucide-react";

import ContactForm from "@/components/contact/contact-form";

export const metadata = {
  title: "Contact Us | RentMe Osun",
  description:
    "Get in touch with the RentMe Osun team — questions, feedback and assistance for renters, landlords and agents across Osun State.",
};

const channels = [
  {
    icon: MessageSquare,
    title: "General Enquiries",
    description:
      "Questions about how RentMe Osun works, your account or the platform itself.",
  },
  {
    icon: Search,
    title: "House Seeker Assistance",
    description:
      "Need help finding a property, saving listings or sending an enquiry? Start with the FAQ or browse available homes.",
  },
  {
    icon: Building2,
    title: "Landlord & Agent Assistance",
    description:
      "Questions about registering, listing properties or managing your account — see the landlord and agent registration pages.",
  },
  {
    icon: Wrench,
    title: "Technical Support & Feedback",
    description:
      "Reporting a problem or sharing suggestions helps us improve the platform for everyone.",
  },
];

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-black text-white">
      {/* A. Contact Hero */}
      <section className="relative isolate overflow-hidden border-b border-zinc-900">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[140px]" />
          <div className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-blue-500/[0.06] blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-[1440px] px-8 py-24 text-center lg:py-32">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            Get In Touch
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            We&apos;re Here to Help You{" "}
            <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Move Forward.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-zinc-400 sm:text-lg">
            Have a question, feedback or assistance request? The RentMe Osun
            team is happy to help — reach out using the form below or explore
            the resources on this page.
          </p>
        </div>
      </section>

      {/* B. Contact Information */}
      <section className="border-b border-zinc-900 bg-[#050505] px-8 py-24">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-14 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
              How Can We Help?
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Choose what best describes your enquiry.
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {channels.map((channel) => {
              const Icon = channel.icon;
              return (
                <div
                  key={channel.title}
                  className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] p-6 transition-all duration-300 hover:border-blue-500/40"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                    <Icon className="h-5 w-5 text-blue-400" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">
                    {channel.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    {channel.description}
                  </p>
                </div>
              );
            })}
          </div>

          <p className="mt-8 rounded-2xl border border-blue-500/20 bg-blue-500/[0.06] px-6 py-4 text-sm leading-7 text-zinc-300">
            Direct contact details (email, phone, office hours) aren&apos;t
            published yet — the contact form below is the best way to reach
            the team. For property-specific questions, use the enquiry option
            on the relevant listing.
          </p>
        </div>
      </section>

      {/* C. Contact Form */}
      <section className="border-b border-zinc-900 px-8 py-24">
        <div className="mx-auto grid max-w-[1440px] gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
              Send a Message
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Tell us how we can help.
            </h2>
            <p className="mt-5 leading-8 text-zinc-400">
              Fill in the form and our team will review your message. Please
              don&apos;t include passwords, payment card details or other
              sensitive credentials.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                "We aim to respond to every genuine enquiry.",
                "Include your account email so we can locate your profile.",
                "For listing issues, mention the property title or link.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-7 text-zinc-400">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-zinc-800 bg-[#0A0A0A] p-7 shadow-2xl shadow-black/40 sm:p-10">
            <ContactForm />
          </div>
        </div>
      </section>

      {/* E. FAQ CTA */}
      <section className="border-b border-zinc-900 bg-[#050505] px-8 py-24">
        <div className="mx-auto max-w-[1440px]">
          <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-[#0A0A0A] px-7 py-14 text-center sm:px-12">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-600/15 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10">
                <HelpCircle className="h-7 w-7 text-blue-400" />
              </div>
              <h2 className="mt-6 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Looking for a Quick Answer?
              </h2>
              <p className="mt-4 leading-8 text-zinc-400">
                Many common questions about finding properties, listing
                rentals and using RentMe Osun are answered in our FAQ — you
                might not need to wait for a reply.
              </p>
              <Link
                href="/faq"
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition-all duration-300 hover:bg-blue-500"
              >
                Visit FAQs
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* F. Final CTA */}
      <section className="px-8 py-24">
        <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-3xl border border-blue-500/30 bg-[#0A0A0A] px-7 py-16 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-600/15 via-transparent to-transparent" />
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[480px] -translate-x-1/2 rounded-full bg-blue-600/15 blur-[100px]" />

          <div className="relative mx-auto max-w-3xl">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to Find Your Next Home?
            </h2>
            <p className="mt-5 leading-8 text-zinc-400">
              Explore available rental properties across Osun State, or create
              an account to save listings, send enquiries and manage your
              rental journey.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/properties"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white transition hover:bg-blue-700"
              >
                Explore Properties
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-xl border border-zinc-700 px-6 py-3.5 font-semibold text-white transition hover:border-blue-500 hover:bg-blue-500/10"
              >
                Create an Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
