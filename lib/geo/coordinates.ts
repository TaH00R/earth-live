import { Vector3 } from "three";
import type { GeoPoint } from "@/types/events";

/**
 * Converts geographic lat/lon (degrees) to a position on a sphere of `radius`,
 * matching the UV orientation of an equirectangular Earth texture wrapped
 * on a Three.js SphereGeometry (texture seam at lon = -180/180, prime
 * meridian facing +z at lat = 0).
 */
export function geoToVector3(point: GeoPoint, radius: number): Vector3 {
  const latRad = (point.lat * Math.PI) / 180;
  const lonRad = (point.lon * Math.PI) / 180;

  const x = radius * Math.cos(latRad) * Math.sin(lonRad + Math.PI / 2);
  const y = radius * Math.sin(latRad);
  const z = radius * Math.cos(latRad) * Math.cos(lonRad + Math.PI / 2);

  return new Vector3(x, y, z);
}

export function vector3ToGeo(v: Vector3, radius: number): GeoPoint {
  const normalized = v.clone().normalize().multiplyScalar(radius);
  const lat = (Math.asin(normalized.y / radius) * 180) / Math.PI;
  const lon =
    ((Math.atan2(normalized.x, normalized.z) * 180) / Math.PI - 90 + 540) % 360 - 180;
  return { lat, lon };
}

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Angular distance in degrees, used for on-screen proximity clustering. */
export function angularDistanceDeg(a: GeoPoint, b: GeoPoint): number {
  return haversineDistanceKm(a, b) / 111.32;
}
