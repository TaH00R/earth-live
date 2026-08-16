import type { DisasterEvent, TimeRange } from "@/types/events";

// "all" magnitude feeds are used for the 24h window (a few hundred events,
// worth showing in full). Longer windows switch to the M2.5+ feeds so the
// globe doesn't try to render tens of thousands of micro-quakes.
const FEED_BY_RANGE: Record<TimeRange, string> = {
  "24h": "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson",
  "7d": "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson",
  "30d": "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_month.geojson",
};

interface UsgsFeature {
  id: string;
  properties: {
    mag: number | null;
    place: string | null;
    time: number;
    type: string;
  };
  geometry: {
    type: "Point";
    coordinates: [number, number, number];
  };
}

interface UsgsResponse {
  features: UsgsFeature[];
}

export async function fetchEarthquakes(
  range: TimeRange,
  signal?: AbortSignal
): Promise<DisasterEvent[]> {
  const url = FEED_BY_RANGE[range];
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`USGS request failed: ${res.status}`);
  }
  const data: UsgsResponse = await res.json();

  return data.features
    .filter((f) => isValidCoordinate(f.geometry?.coordinates))
    .map((f) => normalizeQuake(f));
}

function isValidCoordinate(coords: [number, number, number] | undefined): boolean {
  if (!coords) return false;
  const [lon, lat] = coords;
  return (
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}

function normalizeQuake(feature: UsgsFeature): DisasterEvent {
  const [lon, lat, depth] = feature.geometry.coordinates;
  return {
    id: `usgs-${feature.id}`,
    source: "USGS",
    category: "earthquake",
    title: feature.properties.place ?? "Unknown location",
    point: { lat, lon },
    timestamp: feature.properties.time,
    magnitude: feature.properties.mag ?? undefined,
    depthKm: depth,
  };
}
