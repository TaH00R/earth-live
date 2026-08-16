import type { DisasterCategory } from "@/types/events";

const EONET_CATEGORY_MAP: Record<string, DisasterCategory> = {
  wildfires: "wildfire",
  volcanoes: "volcano",
  severeStorms: "storm",
  floods: "flood",
  landslides: "landslide",
  earthquakes: "earthquake",
  drought: "other",
  dustHaze: "other",
  seaLakeIce: "other",
  snow: "other",
  tempExtremes: "other",
  manmade: "other",
  waterColor: "other",
};

export function mapEonetCategory(eonetId: string): DisasterCategory {
  return EONET_CATEGORY_MAP[eonetId] ?? "other";
}

export const CATEGORY_LABEL: Record<DisasterCategory, string> = {
  earthquake: "Earthquake",
  wildfire: "Wildfire",
  volcano: "Volcano",
  storm: "Severe Storm",
  flood: "Flood",
  landslide: "Landslide",
  other: "Other Event",
};

export const CATEGORY_COLOR: Record<DisasterCategory, string> = {
  earthquake: "#ff5c5c",
  wildfire: "#ff8a3d",
  volcano: "#ff3d81",
  storm: "#5ee7ff",
  flood: "#4d9aff",
  landslide: "#c9a24b",
  other: "#b48bff",
};
