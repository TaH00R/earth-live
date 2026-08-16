import type { DisasterEvent, EventCluster, GeoPoint } from "@/types/events";
import { angularDistanceDeg } from "./coordinates";

/**
 * Greedy grid-assisted clustering. `thresholdDeg` shrinks as the camera
 * zooms in, so clusters split apart into individual markers naturally.
 */
export function clusterEvents(
  events: DisasterEvent[],
  thresholdDeg: number
): EventCluster[] {
  if (thresholdDeg <= 0.01) {
    return events.map((e) => singletonCluster(e));
  }

  const cellSize = thresholdDeg;
  const buckets = new Map<string, DisasterEvent[]>();

  for (const event of events) {
    const cellLat = Math.floor(event.point.lat / cellSize);
    const cellLon = Math.floor(event.point.lon / cellSize);
    const key = `${cellLat}:${cellLon}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(event);
    else buckets.set(key, [event]);
  }

  const clusters: EventCluster[] = [];
  const visited = new Set<string>();

  for (const [key, bucketEvents] of buckets) {
    if (visited.has(key)) continue;
    visited.add(key);

    let merged = [...bucketEvents];

    if (merged.length === 1) {
      const solo = merged[0];
      if (solo) clusters.push(singletonCluster(solo));
      continue;
    }

    const centroid = centroidOf(merged.map((e) => e.point));
    clusters.push(makeCluster(centroid, merged));
  }

  return mergeNearbyClusters(clusters, thresholdDeg);
}

function mergeNearbyClusters(
  clusters: EventCluster[],
  thresholdDeg: number
): EventCluster[] {
  const result: EventCluster[] = [];
  const used = new Array(clusters.length).fill(false);

  for (let i = 0; i < clusters.length; i++) {
    if (used[i]) continue;
    const base = clusters[i];
    if (!base) continue;
    let events = [...base.events];
    used[i] = true;

    for (let j = i + 1; j < clusters.length; j++) {
      if (used[j]) continue;
      const other = clusters[j];
      if (!other) continue;
      if (angularDistanceDeg(base.point, other.point) < thresholdDeg) {
        events = events.concat(other.events);
        used[j] = true;
      }
    }

    const centroid =
      events.length === 1
        ? events[0]!.point
        : centroidOf(events.map((e) => e.point));
    result.push(
      events.length === 1 ? singletonCluster(events[0]!) : makeCluster(centroid, events)
    );
  }

  return result;
}

function centroidOf(points: GeoPoint[]): GeoPoint {
  const sum = points.reduce(
    (acc, p) => ({ lat: acc.lat + p.lat, lon: acc.lon + p.lon }),
    { lat: 0, lon: 0 }
  );
  return { lat: sum.lat / points.length, lon: sum.lon / points.length };
}

function dominantCategoryOf(events: DisasterEvent[]) {
  const counts = new Map<string, number>();
  for (const e of events) {
    counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
  }
  let best = events[0]!.category;
  let bestCount = 0;
  for (const [category, count] of counts) {
    if (count > bestCount) {
      bestCount = count;
      best = category as DisasterEvent["category"];
    }
  }
  return best;
}

function makeCluster(point: GeoPoint, events: DisasterEvent[]): EventCluster {
  return {
    id: `cluster-${events.map((e) => e.id).join("-").slice(0, 60)}`,
    point,
    events,
    dominantCategory: dominantCategoryOf(events),
  };
}

function singletonCluster(event: DisasterEvent): EventCluster {
  return {
    id: `single-${event.id}`,
    point: event.point,
    events: [event],
    dominantCategory: event.category,
  };
}
