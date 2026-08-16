export default function LoadingIndicator() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border border-white/10 border-t-glow-cyan/70" />
      <span className="font-mono text-[9px] tracking-widest2 text-white/30">
        LOADING EVENT DATA
      </span>
    </div>
  );
}
