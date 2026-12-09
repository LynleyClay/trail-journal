import { readFileSync, writeFileSync } from 'node:fs';

const AT_MILES = 2190;
const AT_PATH = [
  { lat: 34.6268, lng: -84.1938 },
  { lat: 35.6118, lng: -83.4895 },
  { lat: 36.106, lng: -82.11 },
  { lat: 37.271, lng: -79.941 },
  { lat: 38.544, lng: -78.337 },
  { lat: 39.325, lng: -77.739 },
  { lat: 40.502, lng: -76.39 },
  { lat: 40.971, lng: -75.137 },
  { lat: 41.25, lng: -74.65 },
  { lat: 42.181, lng: -74.255 },
  { lat: 42.448, lng: -73.254 },
  { lat: 43.147, lng: -72.997 },
  { lat: 44.26, lng: -71.3 },
  { lat: 45.2, lng: -69.3 },
  { lat: 45.9044, lng: -68.9213 },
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

function mileAlongAt(point) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let traveled = 0;
  for (let i = 1; i < AT_PATH.length; i++) {
    const a = AT_PATH[i - 1];
    const b = AT_PATH[i];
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
  return Math.round((bestAlong / traveled) * AT_MILES);
}

function withMiles(stops) {
  return stops
    .map((stop) => ({ ...stop, mile: mileAlongAt(stop) }))
    .sort((a, b) => a.mile - b.mile);
}

const data = JSON.parse(readFileSync('content/data/at-nps-shelters.json', 'utf8'));
data.camping = withMiles(data.camping);
data.water = withMiles(data.water);
data.mileNote =
  'Miles are NOBO estimates snapped to the app AT corridor (2,190 mi), not AWOL/FarOut databook miles.';
writeFileSync('content/data/at-nps-shelters.json', JSON.stringify(data, null, 2) + '\n');
console.log(
  `camping miles ${data.camping[0].mile}-${data.camping.at(-1).mile}, water ${data.water[0].mile}-${data.water.at(-1).mile}`,
);
