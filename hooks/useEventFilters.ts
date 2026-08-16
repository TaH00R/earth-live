import { useCallback, useState } from "react";
import type { DisasterCategory, FilterState, TimeRange } from "@/types/events";

const ALL_CATEGORIES: DisasterCategory[] = [
  "earthquake",
  "wildfire",
  "volcano",
  "storm",
  "flood",
  "landslide",
  "other",
];

export function useEventFilters() {
  const [filters, setFilters] = useState<FilterState>({
    categories: "all",
    timeRange: "24h",
  });

  const setCategory = useCallback((category: DisasterCategory | "all") => {
    setFilters((prev) => ({
      ...prev,
      categories: category === "all" ? "all" : new Set([category]),
    }));
  }, []);

  const setTimeRange = useCallback((timeRange: TimeRange) => {
    setFilters((prev) => ({ ...prev, timeRange }));
  }, []);

  return { filters, setCategory, setTimeRange, allCategories: ALL_CATEGORIES };
}

export function isCategoryActive(
  filters: FilterState,
  category: DisasterCategory
): boolean {
  return filters.categories === "all" || filters.categories.has(category);
}
