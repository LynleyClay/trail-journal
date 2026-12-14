/**
 * Stamp Mountains-to-Sea field stops with miles on this app's corridor.
 * Same method as the AT through Pinhoti scripts: snap to the LONG_TRAILS
 * path, then scale to trail.miles. Mile 0 is the western end of that corridor.
 * These are not Friends of the Mountains-to-Sea Trail segment miles.
 *
 * MST_PATH matches the mst entry in src/lib/long-trails.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const MST_MILES = 1175;
export const MST_PATH = [
  { lat: 35.563, lng: -83.498 },
  { lat: 35.6, lng: -82.5 },
  { lat: 35.8, lng: -81.5 },
  { lat: 35.9, lng: -80.0 },
  { lat: 35.8, lng: -78.6 },
  { lat: 35.7, lng: -77.0 },
  { lat: 35.6, lng: -75.8 },
  { lat: 35.964, lng: -75.633 },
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

export function mileAlongMst(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < MST_PATH.length; i++) {
    const a = MST_PATH[i - 1];
    const b = MST_PATH[i];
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
    mile: Math.round((bestAlong / traveled) * MST_MILES),
    offCorridorMi: Math.round(bestDist * 10) / 10,
  };
}

function withOffsetSentence(note, offCorridorMi) {
  const unit = offCorridorMi === 1 ? 'mile' : 'miles';
  const sentence =
    offCorridorMi < 0.05
      ? 'On this corridor the pin is on the line.'
      : `On this corridor the pin is about ${offCorridorMi} ${unit} off the line.`;
  const token = 'On this corridor the pin is about OFFMILES miles off the line.';
  if (note.includes(token)) return note.replace(token, sentence);
  const existing =
    /On this corridor the pin is (?:on the line|about [\d.]+ miles? off the line)\./;
  if (existing.test(note)) return note.replace(existing, sentence);
  throw new Error(`Missing corridor sentence: ${note.slice(0, 80)}`);
}

export function withMiles(stops) {
  return stops
    .map((stop) => {
      const { mile, offCorridorMi } = mileAlongMst(stop);
      return {
        ...stop,
        mile,
        offCorridorMi,
        note: withOffsetSentence(stop.note, offCorridorMi),
      };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('add-mst-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/mst-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/mst-field-stops.json', JSON.stringify(data, null, 2) + '\n');
  const stamped = JSON.parse(readFileSync('content/data/mst-field-stops.json', 'utf8'));
  const report = ['resupply', 'camping', 'water'].flatMap((key) =>
    stamped[key].map((stop) => {
      const { offCorridorMi } = mileAlongMst(stop);
      return `${key}\t${stop.mile}\t${offCorridorMi}\t${stop.name}`;
    }),
  );
  const extras = [
    { name: 'Kuwohi tower', lat: 35.563, lng: -83.498 },
    { name: 'Kuwohi parking lot', lat: 35.562787, lng: -83.498541 },
    { name: "Jockey's Ridge main access", lat: 35.9642, lng: -75.633 },
  ];
  for (const extra of extras) {
    const { mile, offCorridorMi } = mileAlongMst(extra);
    report.push(`highlight\t${mile}\t${offCorridorMi}\t${extra.name}`);
  }
  console.log(report.join('\n'));
}
