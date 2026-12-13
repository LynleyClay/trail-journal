/**
 * Stamp Long Trail field stops with miles on this app's corridor.
 * Same method as the AT, PCT, CDT, NCT, IAT, FT, AZT, NET, PNT, and PHT scripts:
 * snap to the LONG_TRAILS path, then scale to trail.miles. Mile 0 is the
 * Massachusetts end. These are not Green Mountain Club guidebook miles.
 *
 * LT_PATH matches the lt entry in src/lib/long-trails.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const LT_MILES = 273;
export const LT_PATH = [
  { lat: 42.745, lng: -73.14 },
  { lat: 43.15, lng: -73.05 },
  { lat: 43.65, lng: -72.84 },
  { lat: 44.15, lng: -72.9 },
  { lat: 44.32, lng: -72.89 },
  { lat: 44.92, lng: -72.52 },
  { lat: 45.013, lng: -72.462 },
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

export function mileAlongLt(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < LT_PATH.length; i++) {
    const a = LT_PATH[i - 1];
    const b = LT_PATH[i];
    const seg = haversineMiles(a, b);
    const A = toXy(a, a);
    const B = toXy(b, a);
    const P = toXy(point, a);
    const vx = B.x - A.x;
    const vy = B.y - A.y;
    const len2 = vx * vx + vy * vy || 1;
    let t = ((P.x - A.x) * vx + (P.y - A.y) * vy) / len2;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(P.x - (A.x + t * vx), P.y - (A.y + t * vy));
    if (d < bestDist) {
      bestDist = d;
      bestAlong = traveled + t * seg;
    }
    traveled += seg;
  }
  return {
    mile: Math.round((bestAlong / traveled) * LT_MILES),
    offCorridorMi: Math.round(bestDist * 10) / 10,
  };
}

export function withMiles(stops) {
  return stops
    .map((stop) => {
      const { mile, offCorridorMi } = mileAlongLt(stop);
      return { ...stop, mile, offCorridorMi };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('add-lt-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/lt-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/lt-field-stops.json', JSON.stringify(data, null, 2) + '\n');
}
