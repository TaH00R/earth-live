"use client";

import type { TimeRange } from "@/types/events";

const RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: "24h", label: "24H" },
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
];

interface TimelineProps {
  value: TimeRange;
  onChange: (range: TimeRange) => void;
}

export default function Timeline({ value, onChange }: TimelineProps) {
  const activeIndex = RANGE_OPTIONS.findIndex((r) => r.value === value);
  const progress = RANGE_OPTIONS.length <= 1 ? 0 : activeIndex / (RANGE_OPTIONS.length - 1);

  return (
    <div className="pointer-events-auto flex w-[min(560px,90vw)] flex-col items-center gap-2 rounded-lg border border-white/10 bg-space-900/60 px-5 py-3 backdrop-blur-md shadow-[0_0_24px_rgba(0,0,0,0.35)]">
      <div className="relative flex w-full items-center">
        <div className="h-px w-full bg-white/15" />
        <div
          className="absolute h-px bg-glow-cyan/70 transition-all duration-300"
          style={{ width: `${progress * 100}%` }}
        />
        {RANGE_OPTIONS.map((option, i) => {
          const pos = RANGE_OPTIONS.length <= 1 ? 0 : (i / (RANGE_OPTIONS.length - 1)) * 100;
          const isActive = option.value === value;
          return (
            <button
              key={option.value}
              onClick={() => onChange(option.value)}
              className="group absolute flex -translate-x-1/2 flex-col items-center"
              style={{ left: `${pos}%` }}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full border transition-all duration-200 ${
                  isActive
                    ? "border-glow-cyan bg-glow-cyan shadow-[0_0_10px_rgba(94,231,255,0.8)]"
                    : "border-white/30 bg-space-900 group-hover:border-white/60"
                }`}
              />
            </button>
          );
        })}
      </div>
      <div className="flex w-full justify-between font-mono text-[10px] tracking-widest2 text-white/40">
        {RANGE_OPTIONS.map((option) => (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`transition-colors ${
              option.value === value ? "text-white" : "hover:text-white/70"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
