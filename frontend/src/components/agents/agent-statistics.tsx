import { Users, CheckCircle, MapPin, Home } from "lucide-react";
import type { PublicOverview } from "@/lib/api/public";

interface AgentStatisticsProps {
  overview: PublicOverview["stats"] | null;
}

export default function AgentStatistics({ overview }: AgentStatisticsProps) {
  const stats = [
    {
      icon: Users,
      label: "Registered Agents",
      value: overview?.totalAgents ?? 0,
    },
    {
      icon: CheckCircle,
      label: "Verified Agents",
      value: overview?.verifiedAgents ?? 0,
    },
    {
      icon: MapPin,
      label: "Towns Covered",
      value: overview?.townsCovered ?? 0,
    },
    {
      icon: Home,
      label: "Properties Listed",
      value: overview?.totalProperties ?? 0,
    },
  ];

  return (
    <section className="relative mx-auto max-w-[1440px] px-8 pt-16">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-6 shadow-lg shadow-black/20"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                <Icon className="text-blue-400" size={24} />
              </div>
              <p className="mt-4 text-3xl font-bold text-white">{stat.value}</p>
              <p className="mt-1 text-sm text-zinc-400">{stat.label}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
