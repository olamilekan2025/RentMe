import { ShieldCheck } from "lucide-react";

export default function CommitmentToTrust() {
  return (
    <section className="border-b border-zinc-900 px-8 py-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-[#0A0A0A] px-7 py-14 sm:px-12">
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-blue-600/10 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-[auto_1fr] lg:items-start lg:gap-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10">
              <ShieldCheck className="h-8 w-8 text-blue-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Our Commitment to Trust
              </h2>
              <div className="mt-5 space-y-4 leading-8 text-zinc-400">
                <p>
                  A rental marketplace only works when people can trust what
                  they see. RentMe Osun is built around responsible listings,
                  verified accounts and accurate information.
                </p>
                <p>
                  Agents and landlords go through an identity verification
                  process before their public profiles go live, and listings
                  are managed by the account holders responsible for them.
                  We encourage users to review listing details carefully and
                  report anything suspicious.
                </p>
                <p>
                  Verification on RentMe Osun confirms that an account holder
                  has completed our checks — it does not guarantee any
                  property, transaction or outcome. Always verify details
                  directly before committing to a rental.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
