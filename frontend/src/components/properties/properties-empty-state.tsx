import { SlidersHorizontal } from "lucide-react";

interface PropertiesEmptyStateProps {
  onReset: () => void;
}

export default function PropertiesEmptyState({ onReset }: PropertiesEmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-800/50 bg-[#0A0A0A]/80 px-5 py-16 text-center backdrop-blur-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 ring-1 ring-blue-500/20">
        <SlidersHorizontal className="text-blue-400" size={24} />
      </div>
      <h3 className="mt-5 text-xl font-bold">No properties found</h3>
      <p className="mt-2 text-sm text-zinc-400">
        Try changing your search or adjusting your filters.
      </p>
      <button
        onClick={onReset}
        className="mt-6 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40"
      >
        Clear filters
      </button>
    </div>
  );
}
