/**
 * Stamp PCT field stops with northbound miles on this app's corridor.
 * Same method as scripts/add-at-shelter-miles.mjs: snap to LONG_TRAILS path,
 * then scale to trail.miles. These are not PCTA centerline miles.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const PCT_MILES = 2650;
export const PCT_PATH = [
  { lat: 32.589, lng: -116.467 },
  { lat: 33.35, lng: -116.88 },
  { lat: 34.35, lng: -117.7 },
  { lat: 36.05, lng: -118.35 },
  { lat: 37.75, lng: -119.55 },
  { lat: 39.3, lng: -120.35 },
  { lat: 41.0, lng: -122.2 },
  { lat: 42.0, lng: -122.6 },
  { lat: 43.5, lng: -122.0 },
  { lat: 45.3, lng: -121.7 },
  { lat: 46.8, lng: -121.7 },
  { lat: 47.95, lng: -121.1 },
  { lat: 49.0, lng: -120.8 },
];

function haversineMiles(a, b) {
  const R = 3958.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function toXy(p, origin) {
  const lonScale = Math.cos((origin.lat * Math.PI) / 180);
  return {
    x: (p.lng - origin.lng) * 69 * lonScale,
    y: (p.lat - origin.lat) * 69,
  };
}

export function mileAlongPct(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < PCT_PATH.length; i++) {
    const a = PCT_PATH[i - 1];
    const b = PCT_PATH[i];
    const seg = haversineMiles(a, b);
    const origin = a;
    const A = toXy(a, origin);
    const B = toXy(b, origin);
    const P = toXy(point, origin);
    const vx = B.x - A.x;
    const vy = B.y - A.y;
    const len2 = vx * vx + vy * vy || 1;
    let t = ((P.x - A.x) * vx + (P.y - A.y) * vy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = A.x + t * vx;
    const cy = A.y + t * vy;
    const d = Math.hypot(P.x - cx, P.y - cy);
    if (d < bestDist) {
      bestDist = d;
      bestAlong = traveled + t * seg;
    }
    traveled += seg;
  }
  return {
    mile: Math.round((bestAlong / traveled) * PCT_MILES),
    offCorridorMi: Math.round(bestDist * 10) / 10,
  };
}

export function withMiles(stops) {
  return stops
    .map((stop) => {
      const { mile, offCorridorMi } = mileAlongPct(stop);
      return { ...stop, mile, offCorridorMi };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.endsWith('add-pct-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/pct-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  data.mileNote =
    "Miles are northbound estimates snapped to this app's PCT corridor (2,650 mi), not PCTA centerline miles.";
  writeFileSync('content/data/pct-field-stops.json', JSON.stringify(data, null, 2) + '\n');
}
