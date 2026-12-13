/**
 * Stamp Florida Trail field stops with south-to-north miles on this app's corridor.
 * Same method as the AT, PCT, CDT, NCT, and IAT scripts: snap to the LONG_TRAILS
 * path, then scale to trail.miles. These are not Florida Trail Data Book miles.
 *
 * FT_PATH matches the ft entry in src/lib/long-trails.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const FT_MILES = 1500;
export const FT_PATH = [
  { lat: 25.86, lng: -81.03 },
  { lat: 27.0, lng: -81.3 },
  { lat: 28.5, lng: -81.4 },
  { lat: 29.2, lng: -81.6 },
  { lat: 29.7, lng: -82.3 },
  { lat: 30.2, lng: -82.4 },
  { lat: 30.4, lng: -84.3 },
  { lat: 30.6, lng: -86.5 },
  { lat: 30.33, lng: -87.14 },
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

export function mileAlongFt(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < FT_PATH.length; i++) {
    const a = FT_PATH[i - 1];
    const b = FT_PATH[i];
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
    mile: Math.round((bestAlong / traveled) * FT_MILES),
    offCorridorMi: Math.round(bestDist * 10) / 10,
  };
}

export function withMiles(stops) {
  return stops
    .map((stop) => {
      const { mile, offCorridorMi } = mileAlongFt(stop);
      return { ...stop, mile, offCorridorMi };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.endsWith('add-ft-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/ft-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/ft-field-stops.json', JSON.stringify(data, null, 2) + '\n');
}
