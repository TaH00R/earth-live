"use client";

import type { DisasterCategory } from "@/types/events";
import { CATEGORY_COLOR, CATEGORY_LABEL } from "@/lib/utils/category";

interface FilterPanelProps {
  categories: DisasterCategory[];
  active: Set<DisasterCategory> | "all";
  onSelect: (category: DisasterCategory | "all") => void;
  counts: Record<string, number>;
}

export default function FilterPanel({ categories, active, onSelect, counts }: FilterPanelProps) {
  return (
    <div className="pointer-events-auto flex flex-col gap-1 rounded-lg border border-white/10 bg-space-900/60 p-1.5 backdrop-blur-md shadow-[0_0_24px_rgba(0,0,0,0.35)]">
      <FilterButton
        label="ALL"
        isActive={active === "all"}
        onClick={() => onSelect("all")}
        count={Object.values(counts).reduce((a, b) => a + b, 0)}
      />
      <div className="mx-1 h-px bg-white/10" />
      {categories.map((category) => (
        <FilterButton
          key={category}
          label={CATEGORY_LABEL[category].toUpperCase()}
          isActive={active !== "all" && active.has(category)}
          onClick={() => onSelect(category)}
          color={CATEGORY_COLOR[category]}
          count={counts[category] ?? 0}
        />
      ))}
    </div>
  );
}

function FilterButton({
  label,
  isActive,
  onClick,
  color,
  count,
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
  color?: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-left font-mono text-[10px] tracking-widest2 transition-colors duration-200 ${
        isActive
          ? "bg-white/10 text-white"
          : "text-white/45 hover:bg-white/5 hover:text-white/70"
      }`}
    >
      <span className="flex items-center gap-2">
        <span
          className="h-1.5 w-1.5 rounded-full transition-opacity"
          style={{ backgroundColor: color ?? "#5ee7ff", opacity: isActive ? 1 : 0.4 }}
        />
        {label}
      </span>
      <span className="text-white/30">{count}</span>
    </button>
  );
}
