export type DisasterCategory =
  | "earthquake"
  | "wildfire"
  | "volcano"
  | "storm"
  | "flood"
  | "landslide"
  | "other";

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface DisasterEvent {
  id: string;
  source: "USGS" | "EONET";
  category: DisasterCategory;
  title: string;
  point: GeoPoint;
  polygon?: GeoPoint[];
  path?: GeoPoint[];
  timestamp: number;
  magnitude?: number;
  depthKm?: number;
  closed?: boolean;
  raw?: Record<string, unknown>;
}

export interface EventCluster {
  id: string;
  point: GeoPoint;
  events: DisasterEvent[];
  dominantCategory: DisasterCategory;
}

export type TimeRange = "24h" | "7d" | "30d";

export interface FilterState {
  categories: Set<DisasterCategory> | "all";
  timeRange: TimeRange;
}
