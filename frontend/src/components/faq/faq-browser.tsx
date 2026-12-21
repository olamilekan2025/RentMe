"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, MessageCircle, RotateCcw, Search } from "lucide-react";

import { allFaqItems, faqCategories } from "@/components/faq/faq-data";

type CategoryFilter = string; // "all" or a category id

export default function FaqBrowser() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allFaqItems.filter((item) => {
      if (category !== "all" && item.categoryId !== category) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        (typeof item.answer === "string" &&
          item.answer.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  const hasActiveFilters = query.trim() !== "" || category !== "all";

  function resetFilters() {
    setQuery("");
    setCategory("all");
  }

  return (
    <div>
      {/* Search */}
      <div className="relative mx-auto max-w-2xl">
        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search questions..."
          aria-label="Search FAQ questions"
          className="w-full rounded-2xl border border-zinc-800 bg-[#0A0A0A] py-4 pl-14 pr-5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      {/* Category filters */}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => setCategory("all")}
          aria-pressed={category === "all"}
          className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 ${
            category === "all"
              ? "border-blue-500 bg-blue-600 text-white"
              : "border-zinc-800 bg-[#0A0A0A] text-zinc-400 hover:border-blue-500/40 hover:text-white"
          }`}
        >
          All
        </button>
        {faqCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            aria-pressed={category === cat.id}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 ${
              category === cat.id
                ? "border-blue-500 bg-blue-600 text-white"
                : "border-zinc-800 bg-[#0A0A0A] text-zinc-400 hover:border-blue-500/40 hover:text-white"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {hasActiveFilters && (
        <div className="mt-5 flex items-center justify-between text-sm text-zinc-400">
          <p>
            {filtered.length} {filtered.length === 1 ? "result" : "results"}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 font-semibold text-blue-400 transition hover:text-blue-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        </div>
      )}

      {/* Accordion */}
      {filtered.length > 0 ? (
        <div className="mx-auto mt-8 max-w-4xl space-y-3">
          {filtered.map((item, index) => {
            const id = `${item.categoryId}-${index}`;
            const isOpen = openId === id;
            return (
              <div
                key={id}
                className={`overflow-hidden rounded-2xl border transition-colors duration-300 ${
                  isOpen
                    ? "border-blue-500/40 bg-[#0A0A0A]"
                    : "border-zinc-800 bg-[#0A0A0A]/60 hover:border-zinc-700"
                }`}
              >
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : id)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${id}`}
                    id={`faq-button-${id}`}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="flex min-w-0 items-center gap-4">
                      <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-blue-400">
                        {item.categoryLabel}
                      </span>
                      <span className="text-[15px] font-semibold text-white">
                        {item.question}
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-zinc-500 transition-transform duration-300 ${
                        isOpen ? "rotate-180 text-blue-400" : ""
                      }`}
                    />
                  </button>
                </h3>
                <div
                  id={`faq-panel-${id}`}
                  role="region"
                  aria-labelledby={`faq-button-${id}`}
                  hidden={!isOpen}
                  className="px-6 pb-6 pl-[4.5rem] pr-10 text-sm leading-7 text-zinc-400"
                >
                  {item.answer}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-md rounded-3xl border border-zinc-800 bg-[#0A0A0A] px-8 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10">
            <Search className="h-6 w-6 text-blue-400" />
          </div>
          <h3 className="mt-5 text-lg font-bold text-white">
            No matching questions
          </h3>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            Try a different search term or category — or reach out and we&apos;ll
            help directly.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-white transition hover:border-blue-500 hover:bg-blue-500/10"
            >
              <RotateCcw className="h-4 w-4" />
              Clear filters
            </button>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <MessageCircle className="h-4 w-4" />
              Contact us
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
