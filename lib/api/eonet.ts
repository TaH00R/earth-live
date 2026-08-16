import type { DisasterEvent, GeoPoint, TimeRange } from "@/types/events";
import { mapEonetCategory } from "@/lib/utils/category";

const RANGE_TO_DAYS: Record<TimeRange, number> = {
  "24h": 1,
  "7d": 7,
  "30d": 30,
};

interface EonetGeometry {
  date: string;
  type: "Point" | "Polygon";
  coordinates: unknown;
}

interface EonetEvent {
  id: string;
  title: string;
  closed: string | null;
  categories: { id: string; title: string }[];
  geometry: EonetGeometry[];
}

interface EonetResponse {
  events: EonetEvent[];
}

export async function fetchEonetEvents(
  range: TimeRange,
  signal?: AbortSignal
): Promise<DisasterEvent[]> {
  const days = RANGE_TO_DAYS[range];
  const url = `https://eonet.gsfc.nasa.gov/api/v3/events?status=all&days=${days}&limit=400`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`EONET request failed: ${res.status}`);
  }
  const data: EonetResponse = await res.json();

  return data.events
    .map((event) => normalizeEonetEvent(event))
    .filter((event): event is DisasterEvent => event !== null);
}

function normalizeEonetEvent(event: EonetEvent): DisasterEvent | null {
  const geometry = event.geometry;
  if (!geometry || geometry.length === 0) return null;

  const category = mapEonetCategory(event.categories[0]?.id ?? "");
  const latest = geometry[geometry.length - 1];
  if (!latest) return null;

  const point = extractPoint(latest);
  if (!point) return null;

  const polygon = latest.type === "Polygon" ? extractPolygon(latest) : undefined;
  const path =
    category === "storm" && geometry.length > 1 ? extractPath(geometry) : undefined;

  return {
    id: `eonet-${event.id}`,
    source: "EONET",
    category,
    title: event.title,
    point,
    polygon,
    path,
    timestamp: Date.parse(latest.date),
    closed: Boolean(event.closed),
  };
}

function extractPoint(geometry: EonetGeometry): GeoPoint | null {
  if (geometry.type === "Point") {
    const coords = geometry.coordinates as [number, number];
    return isValid(coords) ? { lon: coords[0], lat: coords[1] } : null;
  }
  if (geometry.type === "Polygon") {
    const rings = geometry.coordinates as [number, number][][];
    const ring = rings[0];
    if (!ring || ring.length === 0) return null;
    const centroid = ring.reduce(
      (acc, [lon, lat]) => ({ lon: acc.lon + lon, lat: acc.lat + lat }),
      { lon: 0, lat: 0 }
    );
    return { lon: centroid.lon / ring.length, lat: centroid.lat / ring.length };
  }
  return null;
}

function extractPolygon(geometry: EonetGeometry): GeoPoint[] | undefined {
  const rings = geometry.coordinates as [number, number][][];
  const ring = rings[0];
  if (!ring) return undefined;
  return ring
    .filter(isValid)
    .map(([lon, lat]) => ({ lon, lat }));
}

function extractPath(geometry: EonetGeometry[]): GeoPoint[] {
  return geometry
    .filter((g) => g.type === "Point")
    .map((g) => g.coordinates as [number, number])
    .filter(isValid)
    .map(([lon, lat]) => ({ lon, lat }));
}

function isValid(coords: [number, number]): boolean {
  const [lon, lat] = coords;
  return (
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}
