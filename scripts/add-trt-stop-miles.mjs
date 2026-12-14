/**
 * Stamp Tahoe Rim Trail field stops with miles on this app's corridor.
 * Same method as the AT through Mountains-to-Sea scripts: snap to the
 * LONG_TRAILS path, then scale to trail.miles. Mile 0 is the Tahoe City
 * end of that loop. These are not Tahoe Rim Trail Association segment miles.
 *
 * TRT_PATH matches the trt entry in src/lib/long-trails.ts. The path is a
 * clockwise loop, and the first and last points are the same.
 */
import { readFileSync, writeFileSync } from 'node:fs';

export const TRT_MILES = 165;
export const TRT_PATH = [
  { lat: 39.168, lng: -120.145 },
  { lat: 39.25, lng: -120.05 },
  { lat: 39.1, lng: -119.9 },
  { lat: 38.9, lng: -119.95 },
  { lat: 38.85, lng: -120.1 },
  { lat: 39.0, lng: -120.2 },
  { lat: 39.168, lng: -120.145 },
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

export function mileAlongTrt(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < TRT_PATH.length; i++) {
    const a = TRT_PATH[i - 1];
    const b = TRT_PATH[i];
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
    mile: Math.round((bestAlong / traveled) * TRT_MILES),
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
      const { mile, offCorridorMi } = mileAlongTrt(stop);
      return {
        ...stop,
        mile,
        offCorridorMi,
        note: withOffsetSentence(stop.note, offCorridorMi),
      };
    })
    .sort((a, b) => a.mile - b.mile || a.lat - b.lat || a.name.localeCompare(b.name));
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('add-trt-stop-miles.mjs');
if (isMain) {
  const data = JSON.parse(readFileSync('content/data/trt-field-stops.json', 'utf8'));
  for (const key of ['resupply', 'camping', 'water']) {
    data[key] = withMiles(data[key]).map(({ offCorridorMi, ...stop }) => stop);
  }
  writeFileSync('content/data/trt-field-stops.json', JSON.stringify(data, null, 2) + '\n');
  const stamped = JSON.parse(readFileSync('content/data/trt-field-stops.json', 'utf8'));
  const report = ['resupply', 'camping', 'water'].flatMap((key) =>
    stamped[key].map((stop) => {
      const { offCorridorMi } = mileAlongTrt(stop);
      return `${key}\t${stop.mile}\t${offCorridorMi}\t${stop.name}`;
    }),
  );
  const extras = [
    { name: '64 Acres Riverside', lat: 39.163133, lng: -120.1462 },
    { name: '64 Acres Lakeside census', lat: 39.160625301687, lng: -120.145237229466 },
    { name: 'Alpenglow Sports', lat: 39.17033279412, lng: -120.141849645555 },
    { name: 'Mt. Rose Campground', lat: 39.3122, lng: -119.8973 },
    { name: 'Mt. Rose Trailhead inventory', lat: 39.31346, lng: -119.89745 },
    { name: 'Tramway Market', lat: 38.969002559252, lng: -119.885878638816 },
    { name: 'South Lake Tahoe Post Office', lat: 38.934178125639, lng: -119.973987459025 },
    { name: 'Echo Chalet', lat: 38.83423875, lng: -120.0445596 },
    { name: 'Echo Chalet census', lat: 38.834091120755, lng: -120.043997370181 },
    { name: 'Watson Lake inventory point', lat: 39.132633, lng: -120.81542 },
    { name: 'Watson Lake GNIS', lat: 39.22483, lng: -120.13772 },
    { name: 'Spooner Lake GNIS', lat: 39.10708, lng: -119.90851 },
    { name: 'Barker Pass trailhead', lat: 39.076922, lng: -120.23514 },
    { name: 'Tahoe City Post Office census', lat: 39.174090654285, lng: -120.137686345744 },
    { name: 'Kings Beach census', lat: 39.236180763989, lng: -120.020054576076 },
    { name: 'Incline Village census', lat: 39.24717735883, lng: -119.963554292215 },
    { name: 'Zephyr Cove 212 Elks Point', lat: 38.988357742147, lng: -119.940224279082 },
  ];
  for (const extra of extras) {
    const { mile, offCorridorMi } = mileAlongTrt(extra);
    report.push(`extra\t${mile}\t${offCorridorMi}\t${extra.name}`);
  }
  console.log(report.join('\n'));
}
