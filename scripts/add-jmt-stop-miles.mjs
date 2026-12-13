/**
 * Stamp John Muir Trail field stops with miles on this app's corridor.
 * Same method as the AT, PCT, CDT, NCT, IAT, FT, AZT, NET, PNT, PHT, LT, and CT scripts:
 * snap to the LONG_TRAILS path, then scale to trail.miles. Mile 0 is the Happy Isles end.
 * These are not Inyo National Forest itinerary miles.
 *
 * JMT_PATH matches the jmt entry in src/lib/long-trails.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const JMT_MILES = 211;
export const JMT_PATH = [
  { lat: 37.733, lng: -119.558 },
  { lat: 37.8, lng: -119.35 },
  { lat: 37.5, lng: -119.0 },
  { lat: 37.2, lng: -118.85 },
  { lat: 36.8, lng: -118.45 },
  { lat: 36.578, lng: -118.292 },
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

export function mileAlongJmt(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < JMT_PATH.length; i++) {
    const a = JMT_PATH[i - 1];
    const b = JMT_PATH[i];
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
    mile: Math.round((bestAlong / traveled) * JMT_MILES),
    offCorridorMi: Math.round(bestDist * 10) / 10,
  };
}

export function withMiles(stops) {
  return stops
    .map((stop) => {
      const { mile, offCorridorMi } = mileAlongJmt(stop);
      return { ...stop, mile, offCorridorMi };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('add-jmt-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/jmt-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/jmt-field-stops.json', JSON.stringify(data, null, 2) + '\n');
  const report = ['resupply', 'camping', 'water'].flatMap((key) =>
    withMiles(JSON.parse(readFileSync('content/data/jmt-field-stops.json', 'utf8'))[key]).map(
      (stop) => `${key}\t${stop.mile}\t${stop.offCorridorMi}\t${stop.name}`,
    ),
  );
  console.log(report.join('\n'));
}
