"use client";

import { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { DisasterCategory, DisasterEvent, EventCluster } from "@/types/events";
import { useDisasterEvents } from "@/hooks/useDisasterEvents";
import { useEventFilters } from "@/hooks/useEventFilters";
import FilterPanel from "@/components/ui/FilterPanel";
import Timeline from "@/components/ui/Timeline";
import Header from "@/components/ui/Header";
import ErrorBanner from "@/components/ui/ErrorBanner";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import DetailPanel from "@/components/ui/DetailPanel";
import EventDetailContent from "@/components/events/EventDetailContent";
import ClusterDetailContent from "@/components/events/ClusterDetailContent";

const GlobeCanvas = dynamic(() => import("@/components/globe/GlobeCanvas"), {
  ssr: false,
});

type Selection =
  | { type: "event"; event: DisasterEvent }
  | { type: "cluster"; cluster: EventCluster }
  | null;

export default function Page() {
  const { filters, setCategory, setTimeRange, allCategories } = useEventFilters();
  const { events, loading, error } = useDisasterEvents(filters.timeRange);

  const [selection, setSelection] = useState<Selection>(null);
  const [focusRequestId, setFocusRequestId] = useState(0);

  const bumpFocus = useCallback(() => setFocusRequestId((id) => id + 1), []);

  const handleSelectEvent = useCallback(
    (event: DisasterEvent) => {
      setSelection({ type: "event", event });
      bumpFocus();
    },
    [bumpFocus]
  );

  const handleSelectCluster = useCallback(
    (cluster: EventCluster) => {
      setSelection({ type: "cluster", cluster });
      bumpFocus();
    },
    [bumpFocus]
  );

  const handleSelectEventFromCluster = useCallback(
    (eventId: string) => {
      if (selection?.type !== "cluster") return;
      const event = selection.cluster.events.find((e) => e.id === eventId);
      if (event) handleSelectEvent(event);
    },
    [selection, handleSelectEvent]
  );

  const handleClose = useCallback(() => setSelection(null), []);
  const handleBackgroundClick = useCallback(() => setSelection(null), []);

  const focusTarget = useMemo(() => {
    if (!selection) return null;
    return selection.type === "event" ? selection.event : selection.cluster;
  }, [selection]);

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const event of events) {
      result[event.category] = (result[event.category] ?? 0) + 1;
    }
    return result;
  }, [events]);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-space-950">
      <GlobeCanvas
        events={events}
        filters={filters}
        selectedEventId={selection?.type === "event" ? selection.event.id : null}
        onSelectEvent={handleSelectEvent}
        onSelectCluster={handleSelectCluster}
        onBackgroundClick={handleBackgroundClick}
        onZoomChange={() => {}}
        focusRequestId={focusRequestId}
        focusTarget={focusTarget}
      />

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
        <Header eventCount={events.length} loading={loading} />

        <div className="pointer-events-none flex flex-1 items-start justify-between">
          <div className="pointer-events-auto mt-1">
            <FilterPanel
              categories={allCategories as DisasterCategory[]}
              active={filters.categories}
              onSelect={setCategory}
              counts={counts}
            />
          </div>
          {error && (
            <div className="pointer-events-auto">
              <ErrorBanner message={error} />
            </div>
          )}
        </div>

        <div className="pointer-events-none flex justify-center">
          <Timeline value={filters.timeRange} onChange={setTimeRange} />
        </div>
      </div>

      {loading && events.length === 0 && <LoadingIndicator />}

      <DetailPanel open={selection !== null} onClose={handleClose}>
        {selection?.type === "event" && <EventDetailContent event={selection.event} />}
        {selection?.type === "cluster" && (
          <ClusterDetailContent
            cluster={selection.cluster}
            onSelectEvent={handleSelectEventFromCluster}
          />
        )}
      </DetailPanel>
    </main>
  );
}
