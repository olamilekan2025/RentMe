export default function WhoWeAre() {
  return (
    <section className="border-b border-zinc-900 bg-[#050505] px-8 py-24">
      <div className="mx-auto grid max-w-[1440px] gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            Who We Are
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            A marketplace for everyone in the rental journey.
          </h2>
        </div>
        <div className="space-y-6 leading-8 text-zinc-400">
          <p>
            RentMe Osun is a digital platform designed to make finding
            rental properties and managing property listings easier, more
            organised and more transparent across Osun State.
          </p>
          <p>
            For people searching for houses, it brings available rentals into
            one browsable, filterable marketplace. For landlords and property
            owners, it provides a structured way to present their properties
            to genuine prospective tenants. For agents and property managers,
            it offers dedicated tools to organise listings and connect with
            clients.
          </p>
          <p>
            Whether you&apos;re looking for your next home or looking to rent
            one out, RentMe Osun is built around the way property rental
            actually works in Osun State.
          </p>
        </div>
      </div>
    </section>
  );
}
