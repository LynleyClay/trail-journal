/**
 * Stamp Colorado Trail field stops with miles on this app's corridor.
 * Same method as the AT, PCT, CDT, NCT, IAT, FT, AZT, NET, PNT, PHT, and LT scripts:
 * snap to the LONG_TRAILS path, then scale to trail.miles. Mile 0 is the Denver end.
 * These are not Colorado Trail Foundation segment miles.
 *
 * CT_PATH matches the ct entry in src/lib/long-trails.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const CT_MILES = 567;
export const CT_PATH = [
  { lat: 39.5, lng: -105.1 },
  { lat: 39.3, lng: -105.7 },
  { lat: 38.9, lng: -106.2 },
  { lat: 38.5, lng: -106.3 },
  { lat: 37.9, lng: -106.9 },
  { lat: 37.5, lng: -107.5 },
  { lat: 37.27, lng: -107.88 },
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

export function mileAlongCt(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < CT_PATH.length; i++) {
    const a = CT_PATH[i - 1];
    const b = CT_PATH[i];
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
    mile: Math.round((bestAlong / traveled) * CT_MILES),
    offCorridorMi: Math.round(bestDist * 10) / 10,
  };
}

export function withMiles(stops) {
  return stops
    .map((stop) => {
      const { mile, offCorridorMi } = mileAlongCt(stop);
      return { ...stop, mile, offCorridorMi };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('add-ct-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/ct-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/ct-field-stops.json', JSON.stringify(data, null, 2) + '\n');
}
