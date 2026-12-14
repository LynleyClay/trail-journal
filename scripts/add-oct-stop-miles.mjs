/**
 * Stamp Oregon Coast Trail field stops with miles on this app's corridor.
 * Same method as the AT through Tahoe Rim scripts: snap to the LONG_TRAILS
 * path, then scale to trail.miles. Mile 0 is the Columbia River end of that
 * line. These are not Oregon State Parks section-map miles.
 *
 * OCT_PATH matches the oct entry in src/lib/long-trails.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const OCT_MILES = 425;
export const OCT_PATH = [
  { lat: 46.2, lng: -123.95 },
  { lat: 45.5, lng: -123.95 },
  { lat: 44.6, lng: -124.05 },
  { lat: 43.4, lng: -124.3 },
  { lat: 42.4, lng: -124.4 },
  { lat: 42.0, lng: -124.2 },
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

export function mileAlongOct(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < OCT_PATH.length; i++) {
    const a = OCT_PATH[i - 1];
    const b = OCT_PATH[i];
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
    mile: Math.round((bestAlong / traveled) * OCT_MILES),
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
      const { mile, offCorridorMi } = mileAlongOct(stop);
      return {
        ...stop,
        mile,
        offCorridorMi,
        note: withOffsetSentence(stop.note, offCorridorMi),
      };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('add-oct-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/oct-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/oct-field-stops.json', JSON.stringify(data, null, 2) + '\n');
  const stamped = JSON.parse(readFileSync('content/data/oct-field-stops.json', 'utf8'));
  const report = ['resupply', 'camping', 'water'].flatMap((key) =>
    stamped[key].map((stop) => {
      const { offCorridorMi } = mileAlongOct(stop);
      return `${key}\t${stop.mile}\t${offCorridorMi}\t${stop.name}`;
    }),
  );
  const extras = [
    { name: 'Crissey Field', lat: 42.00459, lng: -124.21016 },
    { name: 'Fort Stevens inventory', lat: 46.18422, lng: -123.95682 },
    { name: 'South Jetty wetland assessment', lat: 46.227276, lng: -124.003985 },
    { name: 'Webb census', lat: 45.215527343463, lng: -123.969623620924 },
    { name: 'Webb county', lat: 45.216059, lng: -123.969272 },
    { name: 'Barview county', lat: 45.569297, lng: -123.944862 },
    { name: 'Boice Cope census', lat: 42.903160664398, lng: -124.500833821855 },
    { name: 'East Dunes', lat: 45.287121, lng: -123.95596 },
    { name: 'Twin Rocks Turnaround', lat: 45.601201, lng: -123.947248 },
  ];
  for (const extra of extras) {
    const { mile, offCorridorMi } = mileAlongOct(extra);
    report.push(`extra\t${mile}\t${offCorridorMi}\t${extra.name}`);
  }
  console.log(report.join('\n'));
}
