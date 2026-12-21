import Link from "next/link";
import { MapPin, Home, ShieldCheck, User } from "lucide-react";
import type { PublicAgent } from "@/lib/api/agents";

interface AgentCardProps {
  agent: PublicAgent;
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function AgentCard({ agent }: AgentCardProps) {
  const subtitle =
    agent.specialization || agent.agencyName || "Real Estate Agent";

  return (
    <article className="group overflow-hidden rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 shadow-lg shadow-black/30 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10">
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-600/30 to-blue-900/40 text-xl font-bold text-blue-200 ring-1 ring-blue-500/20">
            {initials(agent.fullName)}
            {agent.isVerified && (
              <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 ring-2 ring-[#0A0A0A]">
                <ShieldCheck className="text-white" size={12} />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-white transition group-hover:text-blue-400">
              {agent.fullName}
            </h3>
            <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>

            {agent.agencyName && agent.specialization && (
              <p className="mt-2 text-xs text-zinc-500">
                {agent.agencyName}
              </p>
            )}

            <div className="mt-3 flex items-center gap-2 text-xs text-zinc-400">
              <MapPin size={14} className="text-blue-400" />
              {agent.operatingLocation ??
                agent.locationsServed[0] ??
                "Osun State"}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-4 border-t border-zinc-800/50 pt-4 text-sm">
          <span className="flex items-center gap-1.5 text-zinc-400">
            <Home size={16} className="text-blue-400" />
            {agent.activeListings}{" "}
            {agent.activeListings === 1 ? "listing" : "listings"}
          </span>
          {agent.yearsOfExperience !== undefined && (
            <span className="flex items-center gap-1.5 text-zinc-400">
              <User size={16} className="text-blue-400" />
              {agent.yearsOfExperience} years
            </span>
          )}
          {agent.isVerified && (
            <span className="flex items-center gap-1.5 text-xs font-medium text-blue-400">
              <ShieldCheck size={14} />
              Verified
            </span>
          )}
        </div>

        {agent.biography && (
          <p className="mt-4 line-clamp-2 text-xs leading-5 text-zinc-400">
            {agent.biography}
          </p>
        )}

        <div className="mt-5">
          <Link
            href={`/agents/${agent.slug}`}
            className="block rounded-xl border border-zinc-700/50 bg-white/[0.02] px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:border-blue-500/50 hover:bg-blue-500/10"
          >
            View Profile
          </Link>
        </div>
      </div>
    </article>
  );
}
