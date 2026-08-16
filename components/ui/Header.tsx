interface HeaderProps {
  eventCount: number;
  loading: boolean;
}

export default function Header({ eventCount, loading }: HeaderProps) {
  return (
    <div className="pointer-events-none flex items-start justify-between">
      <div className="pointer-events-auto">
        <h1 className="font-mono text-sm font-semibold tracking-widest2 text-white">
          EARTH<span className="text-glow-cyan">//</span>LIVE
        </h1>
        <p className="mt-0.5 font-mono text-[9px] tracking-widest2 text-white/35">
          GLOBAL DISASTER MONITOR
        </p>
      </div>
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-space-900/60 px-3 py-1.5 backdrop-blur-md">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            loading ? "bg-white/30" : "bg-glow-green animate-pulse"
          }`}
        />
        <span className="font-mono text-[9px] tracking-widest2 text-white/50">
          {loading ? "SYNCING" : `${eventCount} LIVE EVENTS`}
        </span>
      </div>
    </div>
  );
}
