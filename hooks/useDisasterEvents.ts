import { useEffect, useRef, useState } from "react";
import type { DisasterEvent, TimeRange } from "@/types/events";
import { fetchEarthquakes } from "@/lib/api/usgs";
import { fetchEonetEvents } from "@/lib/api/eonet";
import { MOCK_EVENTS } from "@/lib/api/mockData";

interface DisasterEventsState {
  events: DisasterEvent[];
  loading: boolean;
  error: string | null;
  usingFallback: boolean;
}

export function useDisasterEvents(timeRange: TimeRange): DisasterEventsState {
  const [state, setState] = useState<DisasterEventsState>({
    events: [],
    loading: true,
    error: null,
    usingFallback: false,
  });
  const requestId = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const currentRequest = ++requestId.current;

    setState((prev) => ({ ...prev, loading: true, error: null }));

    const timeout = setTimeout(() => controller.abort(), 15000);

    Promise.allSettled([
      fetchEarthquakes(timeRange, controller.signal),
      fetchEonetEvents(timeRange, controller.signal),
    ])
      .then(([quakes, eonet]) => {
        if (requestId.current !== currentRequest) return;
        clearTimeout(timeout);

        const events: DisasterEvent[] = [];
        if (quakes.status === "fulfilled") events.push(...quakes.value);
        if (eonet.status === "fulfilled") events.push(...eonet.value);

        const bothFailed =
          quakes.status === "rejected" && eonet.status === "rejected";

        if (bothFailed) {
          setState({
            events: MOCK_EVENTS,
            loading: false,
            error: "Live data unavailable — showing sample events.",
            usingFallback: true,
          });
          return;
        }

        setState({
          events,
          loading: false,
          error:
            quakes.status === "rejected"
              ? "USGS earthquake feed unavailable."
              : eonet.status === "rejected"
              ? "EONET feed unavailable."
              : null,
          usingFallback: false,
        });
      })
      .catch(() => {
        if (requestId.current !== currentRequest) return;
        clearTimeout(timeout);
        setState({
          events: MOCK_EVENTS,
          loading: false,
          error: "Live data unavailable — showing sample events.",
          usingFallback: true,
        });
      });

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [timeRange]);

  return state;
}
