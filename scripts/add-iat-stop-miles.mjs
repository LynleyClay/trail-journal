/**
 * Stamp Ice Age Trail field stops with west-to-east miles on this app's corridor.
 * Same method as the AT, PCT, CDT, and NCT scripts: snap to the LONG_TRAILS path,
 * then scale to trail.miles. These are not Ice Age Trail Alliance segment miles.
 *
 * IAT_PATH matches the iat entry in src/lib/long-trails.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const IAT_MILES = 1200;
export const IAT_PATH = [
  { lat: 45.395, lng: -92.647 },
  { lat: 45.9, lng: -91.5 },
  { lat: 45.5, lng: -90.0 },
  { lat: 44.8, lng: -89.5 },
  { lat: 44.0, lng: -89.5 },
  { lat: 43.5, lng: -89.8 },
  { lat: 42.8, lng: -88.5 },
  { lat: 43.0, lng: -87.9 },
  { lat: 44.2, lng: -87.6 },
  { lat: 44.88, lng: -87.42 },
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

export function mileAlongIat(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < IAT_PATH.length; i++) {
    const a = IAT_PATH[i - 1];
    const b = IAT_PATH[i];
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
    mile: Math.round((bestAlong / traveled) * IAT_MILES),
    offCorridorMi: Math.round(bestDist * 10) / 10,
  };
}

export function withMiles(stops) {
  return stops
    .map((stop) => {
      const { mile, offCorridorMi } = mileAlongIat(stop);
      return { ...stop, mile, offCorridorMi };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.endsWith('add-iat-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/iat-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/iat-field-stops.json', JSON.stringify(data, null, 2) + '\n');
}
