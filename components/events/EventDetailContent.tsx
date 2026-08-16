import type { DisasterEvent } from "@/types/events";
import { CATEGORY_COLOR, CATEGORY_LABEL } from "@/lib/utils/category";
import { formatMagnitude, formatTimestamp, timeAgo } from "@/lib/utils/format";

interface EventDetailContentProps {
  event: DisasterEvent;
}

export default function EventDetailContent({ event }: EventDetailContentProps) {
  const rows = buildRows(event);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{
            backgroundColor: CATEGORY_COLOR[event.category],
            boxShadow: `0 0 10px ${CATEGORY_COLOR[event.category]}`,
          }}
        />
        <span className="font-mono text-[11px] tracking-widest2 text-white/50">
          {CATEGORY_LABEL[event.category].toUpperCase()}
        </span>
      </div>

      <h2 className="text-lg font-medium leading-snug text-white">{event.title}</h2>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        {rows.map((row) => (
          <div key={row.label} className={row.wide ? "col-span-2" : undefined}>
            <div className="font-mono text-[9px] tracking-widest2 text-white/35">
              {row.label}
            </div>
            <div className="mt-0.5 text-sm text-white/90">{row.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[9px] tracking-widest2 text-white/30">
        <span>SOURCE · {event.source}</span>
        <span>{timeAgo(event.timestamp)}</span>
      </div>
    </div>
  );
}

function buildRows(event: DisasterEvent): { label: string; value: string; wide?: boolean }[] {
  const rows: { label: string; value: string; wide?: boolean }[] = [];

  if (event.category === "earthquake") {
    rows.push({ label: "Magnitude", value: formatMagnitude(event.magnitude) });
    rows.push({
      label: "Depth",
      value: event.depthKm !== undefined ? `${event.depthKm.toFixed(0)} km` : "—",
    });
  }

  rows.push({
    label: "Coordinates",
    value: `${event.point.lat.toFixed(2)}°, ${event.point.lon.toFixed(2)}°`,
  });
  rows.push({ label: "Time", value: formatTimestamp(event.timestamp) });
  if (event.closed !== undefined) {
    rows.push({ label: "Status", value: event.closed ? "Closed" : "Ongoing" });
  }

  return rows;
}
