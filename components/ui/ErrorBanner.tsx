interface ErrorBannerProps {
  message: string;
}

export default function ErrorBanner({ message }: ErrorBannerProps) {
  return (
    <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-glow-amber/25 bg-space-900/70 px-3 py-1.5 font-mono text-[9px] tracking-widest2 text-glow-amber/90 backdrop-blur-md animate-fadeIn">
      <span className="h-1.5 w-1.5 rounded-full bg-glow-amber" />
      {message.toUpperCase()}
    </div>
  );
}
