import Link from "next/link";
import { House, Mail, MapPin } from "lucide-react";

const footerLinks = {
  platform: [
    { label: "Browse properties", href: "/properties" },
    { label: "For agents", href: "/register?role=agent" },
    { label: "For landlords", href: "/register?role=landlord" },
  ],
  company: [
    { label: "About us", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "FAQs", href: "/faq" },
  ],
  legal: [
    { label: "Privacy policy", href: "/privacy" },
    { label: "Terms of service", href: "/terms" },
  ],
};

export default function Footer() {
  return (
    <footer className="border-t border-zinc-900 bg-black">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
                <House className="h-5 w-5 text-white" />
              </span>
              <span className="text-xl font-extrabold tracking-tight text-white">
                RentMe <span className="text-blue-500">Osun</span>
              </span>
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-7 text-zinc-400">
              Find a place. Make it home. Discover rental properties and
              connect with property providers across Osun State.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Platform</h3>
            <ul className="mt-5 space-y-3">
              {footerLinks.platform.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-400 transition hover:text-blue-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Company</h3>
            <ul className="mt-5 space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-400 transition hover:text-blue-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Legal</h3>
            <ul className="mt-5 space-y-3">
              {footerLinks.legal.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-400 transition hover:text-blue-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-7 space-y-3 text-sm text-zinc-400">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-400" />
                Osun State, Nigeria
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-400" />
                Contact details coming soon
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-zinc-900 pt-7 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
           © 2026 RentMe Osun. All rights reserved.
          </p>
          <p>Find a place. Make it home.</p>
        </div>
      </div>
    </footer>
  );
}