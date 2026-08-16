"use client";

import { useEffect, useRef } from "react";
import type { DisasterEvent, EventCluster, FilterState } from "@/types/events";
import { GlobeEngine } from "./GlobeEngine";

interface GlobeCanvasProps {
  events: DisasterEvent[];
  filters: FilterState;
  selectedEventId: string | null;
  onSelectEvent: (event: DisasterEvent) => void;
  onSelectCluster: (cluster: EventCluster) => void;
  onBackgroundClick: () => void;
  onZoomChange: (progress: number) => void;
  focusRequestId: number;
  focusTarget: DisasterEvent | EventCluster | null;
}

export default function GlobeCanvas({
  events,
  filters,
  selectedEventId,
  onSelectEvent,
  onSelectCluster,
  onBackgroundClick,
  onZoomChange,
  focusRequestId,
  focusTarget,
}: GlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GlobeEngine | null>(null);
  const callbacksRef = useRef({
    onSelectEvent,
    onSelectCluster,
    onBackgroundClick,
    onZoomChange,
  });

  callbacksRef.current = { onSelectEvent, onSelectCluster, onBackgroundClick, onZoomChange };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const engine = new GlobeEngine(container, {
      onSelectEvent: (event) => callbacksRef.current.onSelectEvent(event),
      onSelectCluster: (cluster) => callbacksRef.current.onSelectCluster(cluster),
      onBackgroundClick: () => callbacksRef.current.onBackgroundClick(),
      onZoomChange: (distance, min, max) => {
        const progress = (distance - min) / (max - min);
        callbacksRef.current.onZoomChange(progress);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setData(events, filters, selectedEventId);
  }, [events, filters, selectedEventId]);

  useEffect(() => {
    if (focusRequestId === 0 || !engineRef.current) return;
    if (!focusTarget) {
      engineRef.current.resetView();
      return;
    }
    if ("events" in focusTarget) {
      engineRef.current.focusOnCluster(focusTarget);
    } else {
      engineRef.current.focusOnEvent(focusTarget);
    }
    // focusRequestId is the trigger; focusTarget carries the payload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequestId]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 h-full w-full [&>canvas]:outline-none"
    />
  );
}
