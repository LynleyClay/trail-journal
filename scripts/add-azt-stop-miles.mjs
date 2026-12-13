/**
 * Stamp Arizona Trail field stops with south-to-north miles on this app's corridor.
 * Same method as the AT, PCT, CDT, NCT, IAT, and FT scripts: snap to the LONG_TRAILS
 * path, then scale to trail.miles. These are not Arizona Trail Association passage miles.
 *
 * AZT_PATH matches the azt entry in src/lib/long-trails.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const AZT_MILES = 800;
export const AZT_PATH = [
  { lat: 31.334, lng: -110.468 },
  { lat: 31.7, lng: -110.7 },
  { lat: 32.4, lng: -110.7 },
  { lat: 33.5, lng: -111.0 },
  { lat: 34.3, lng: -111.3 },
  { lat: 35.2, lng: -111.7 },
  { lat: 36.0, lng: -112.1 },
  { lat: 36.5, lng: -112.0 },
  { lat: 37.0, lng: -112.0 },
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

export function mileAlongAzt(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < AZT_PATH.length; i++) {
    const a = AZT_PATH[i - 1];
    const b = AZT_PATH[i];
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
    mile: Math.round((bestAlong / traveled) * AZT_MILES),
    offCorridorMi: Math.round(bestDist * 10) / 10,
  };
}

export function withMiles(stops) {
  return stops
    .map((stop) => {
      const { mile, offCorridorMi } = mileAlongAzt(stop);
      return { ...stop, mile, offCorridorMi };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('add-azt-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/azt-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/azt-field-stops.json', JSON.stringify(data, null, 2) + '\n');
}
