
import { BadgeCheck, ShieldCheck } from "lucide-react";

type BadgeType = "identity" | "professional" | "property";

interface VerificationBadgeProps {
  type: BadgeType;
  verified: boolean;
  size?: "sm" | "md";
}

const labels: Record<BadgeType, string> = {
  identity: "Identity Verified",
  professional: "Professional Verified",
  property: "Property Verified",
};

const descriptions: Record<BadgeType, string> = {
  identity:
    "This person's government-issued identity has been verified by RentMe Osun.",
  professional:
    "This agent's professional credentials have been reviewed and verified.",
  property:
    "This property's ownership or advertising authority has been verified.",
};

export default function VerificationBadge({
  type,
  verified,
  size = "sm",
}: VerificationBadgeProps) {
  if (!verified) {
    return null;
  }

  const Icon = type === "property" ? BadgeCheck : ShieldCheck;
  const sizeClasses =
    size === "md" ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-[11px]";
  const iconSize = size === "md" ? 14 : 12;

  return (
    <span
      title={descriptions[type]}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#2563EB]/30 bg-[#2563EB]/10 font-medium text-[#60A5FA] ${sizeClasses}`}
    >
      <Icon size={iconSize} />
      {labels[type]}
    </span>
  );
}

export function VerificationBadgeLegend() {
  return (
    <div className="rounded-xl border border-[#262626] bg-[#0F0F10] p-4">
      <p className="text-xs font-semibold text-white">
        About verification badges
      </p>
      <ul className="mt-2 space-y-1.5 text-[11px] leading-5 text-zinc-500">
        <li>
          <span className="font-medium text-[#60A5FA]">
            Identity Verified
          </span>{" "}
          — government ID confirmed by our review team.
        </li>
        <li>
          <span className="font-medium text-[#60A5FA]">
            Professional Verified
          </span>{" "}
          — agent credentials reviewed and approved.
        </li>
        <li>
          <span className="font-medium text-[#60A5FA]">
            Property Verified
          </span>{" "}
          — ownership or advertising authority confirmed for this listing.
        </li>
      </ul>
      <p className="mt-2 text-[11px] leading-5 text-zinc-600">
        Badges never guarantee a listing. Always inspect the property and
        verify payments independently.
      </p>
    </div>
  );
}
