import type { DisasterEvent } from "@/types/events";

// Small, clearly-isolated fallback used only when both live APIs fail.
// Not a substitute for real data — kept intentionally short.
export const MOCK_EVENTS: DisasterEvent[] = [
  {
    id: "mock-eq-1",
    source: "USGS",
    category: "earthquake",
    title: "120km SE of Tokyo, Japan",
    point: { lat: 34.9, lon: 140.9 },
    timestamp: Date.now() - 1000 * 60 * 40,
    magnitude: 5.8,
    depthKm: 32,
  },
  {
    id: "mock-fire-1",
    source: "EONET",
    category: "wildfire",
    title: "Sierra Nevada Complex Fire",
    point: { lat: 37.4, lon: -119.5 },
    timestamp: Date.now() - 1000 * 60 * 60 * 6,
  },
  {
    id: "mock-volcano-1",
    source: "EONET",
    category: "volcano",
    title: "Mount Etna Eruption",
    point: { lat: 37.75, lon: 15.0 },
    timestamp: Date.now() - 1000 * 60 * 60 * 20,
  },
  {
    id: "mock-storm-1",
    source: "EONET",
    category: "storm",
    title: "Tropical Storm Kilo",
    point: { lat: 18.2, lon: -65.1 },
    timestamp: Date.now() - 1000 * 60 * 60 * 12,
  },
];
