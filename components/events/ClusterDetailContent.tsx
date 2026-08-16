import type { EventCluster } from "@/types/events";
import { CATEGORY_COLOR, CATEGORY_LABEL } from "@/lib/utils/category";
import { timeAgo } from "@/lib/utils/format";

interface ClusterDetailContentProps {
  cluster: EventCluster;
  onSelectEvent: (eventId: string) => void;
}

export default function ClusterDetailContent({
  cluster,
  onSelectEvent,
}: ClusterDetailContentProps) {
  const sorted = [...cluster.events].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{
            backgroundColor: CATEGORY_COLOR[cluster.dominantCategory],
            boxShadow: `0 0 10px ${CATEGORY_COLOR[cluster.dominantCategory]}`,
          }}
        />
        <span className="font-mono text-[11px] tracking-widest2 text-white/50">
          {cluster.events.length} EVENTS IN REGION
        </span>
      </div>

      <div className="flex max-h-[50vh] flex-col gap-1 overflow-y-auto pr-1">
        {sorted.map((event) => (
          <button
            key={event.id}
            onClick={() => onSelectEvent(event.id)}
            className="flex items-center justify-between gap-3 rounded-md border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition-colors hover:border-white/15 hover:bg-white/[0.05]"
          >
            <div className="min-w-0">
              <div className="truncate text-sm text-white/90">{event.title}</div>
              <div className="font-mono text-[9px] tracking-widest2 text-white/35">
                {CATEGORY_LABEL[event.category].toUpperCase()}
              </div>
            </div>
            <div className="shrink-0 font-mono text-[9px] text-white/30">
              {timeAgo(event.timestamp)}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
