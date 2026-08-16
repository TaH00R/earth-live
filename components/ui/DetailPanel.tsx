"use client";

import type { ReactNode } from "react";

interface DetailPanelProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export default function DetailPanel({ open, onClose, children }: DetailPanelProps) {
  return (
    <aside
      className={`pointer-events-auto absolute right-0 top-0 h-full w-[min(380px,92vw)] border-l border-white/10 bg-space-900/80 backdrop-blur-xl transition-transform duration-500 ease-out ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
    >
      <div className="flex h-full flex-col overflow-y-auto p-6 pt-16">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-white/50 transition-colors hover:border-white/30 hover:text-white"
          aria-label="Close panel"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M1 1L11 11M11 1L1 11"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
        {open && children}
      </div>
    </aside>
  );
}
