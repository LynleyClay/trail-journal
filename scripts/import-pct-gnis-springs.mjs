/**
 * Snapshot named USGS springs that sit beside the PCT.
 *
 * Source: National Map geonames, feature class Spring, CA/OR/WA.
 * Kept when the mapped point is within 0.3 miles of the PCTA centerline
 * (services5 PCTA_Centerline). This is not the PCT Water Report and not a
 * paid databook. Unnamed seeps are not included.
 *
 * Writes scripts/pct-gnis-springs.json. Then run build-pct-field-stops.mjs.
 */
import { writeFileSync } from 'node:fs';

const CENTERLINE_URL =
  'https://services5.arcgis.com/ZldHa25efPFpMmfB/arcgis/rest/services/PCTA_Centerline/FeatureServer/0/query?where=1%3D1&outFields=OBJECTID&f=geojson&outSR=4326';
const SPRING_URL =
  'https://carto.nationalmap.gov/arcgis/rest/services/geonames/MapServer/7/query';
const BUFFER_MI = 0.3;

function toXy(p, origin) {
  const lonScale = Math.cos((origin.lat * Math.PI) / 180);
  return {
    x: (p.lng - origin.lng) * 69 * lonScale,
    y: (p.lat - origin.lat) * 69,
  };
}

function distToSeg(p, a, b) {
  const A = toXy(a, a);
  const B = toXy(b, a);
  const P = toXy(p, a);
  const vx = B.x - A.x;
  const vy = B.y - A.y;
  const len2 = vx * vx + vy * vy || 1e-12;
  let t = ((P.x - A.x) * vx + (P.y - A.y) * vy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(P.x - A.x - t * vx, P.y - A.y - t * vy);
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function allSprings() {
  const springs = [];
  for (let offset = 0; ; offset += 2000) {
    const params = new URLSearchParams({
      where: "gaz_featureclass='Spring' AND state_alpha IN ('CA','OR','WA')",
      outFields: 'gaz_id,gaz_name,state_alpha,county_name',
      returnGeometry: 'true',
      outSR: '4326',
      f: 'geojson',
      resultOffset: String(offset),
      resultRecordCount: '2000',
    });
    const page = await fetchJson(`${SPRING_URL}?${params}`);
    const features = page.features || [];
    springs.push(...features);
    if (features.length < 2000) break;
  }
  return springs;
}

function segmentsFromCenterline(geo) {
  const geometry = geo.features[0].geometry;
  const parts = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
  const segments = [];
  for (const part of parts) {
    for (let i = 1; i < part.length; i++) {
      const a = { lng: part[i - 1][0], lat: part[i - 1][1] };
      const b = { lng: part[i][0], lat: part[i][1] };
      segments.push({
        a,
        b,
        minLat: Math.min(a.lat, b.lat),
        maxLat: Math.max(a.lat, b.lat),
        minLng: Math.min(a.lng, b.lng),
        maxLng: Math.max(a.lng, b.lng),
      });
    }
  }
  return segments;
}

const CELL = 0.05;
function gridOf(segments) {
  const grid = new Map();
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const lat0 = Math.floor(s.minLat / CELL);
    const lat1 = Math.floor(s.maxLat / CELL);
    const lng0 = Math.floor(s.minLng / CELL);
    const lng1 = Math.floor(s.maxLng / CELL);
    for (let la = lat0; la <= lat1; la++) {
      for (let ln = lng0; ln <= lng1; ln++) {
        const key = `${la},${ln}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(i);
      }
    }
  }
  return grid;
}

function nearestMiles(point, segments, grid) {
  const la = Math.floor(point.lat / CELL);
  const ln = Math.floor(point.lng / CELL);
  let best = Infinity;
  const seen = new Set();
  for (let dLat = -3; dLat <= 3; dLat++) {
    for (let dLng = -3; dLng <= 3; dLng++) {
      const bucket = grid.get(`${la + dLat},${ln + dLng}`);
      if (!bucket) continue;
      for (const idx of bucket) {
        if (seen.has(idx)) continue;
        seen.add(idx);
        const d = distToSeg(point, segments[idx].a, segments[idx].b);
        if (d < best) best = d;
      }
    }
  }
  return best;
}

const [centerline, features] = await Promise.all([fetchJson(CENTERLINE_URL), allSprings()]);
const segments = segmentsFromCenterline(centerline);
const grid = gridOf(segments);
const springs = [];
for (const feature of features) {
  const [lng, lat] = feature.geometry.coordinates;
  const offMi = nearestMiles({ lat, lng }, segments, grid);
  if (offMi > BUFFER_MI) continue;
  springs.push({
    id: feature.properties.gaz_id,
    name: feature.properties.gaz_name,
    state: feature.properties.state_alpha,
    county: feature.properties.county_name,
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    offMi: Math.round(offMi * 1000) / 1000,
  });
}
springs.sort((a, b) => a.lat - b.lat || a.lng - b.lng || a.name.localeCompare(b.name));

const snapshot = {
  source:
    'USGS Geographic Names Information System springs (National Map geonames, feature class Spring) within 0.3 miles of the PCTA centerline. Not the PCT Water Report.',
  bufferMiles: BUFFER_MI,
  springs,
};
writeFileSync(new URL('./pct-gnis-springs.json', import.meta.url), JSON.stringify(snapshot, null, 2) + '\n');
console.log(`wrote ${springs.length} springs within ${BUFFER_MI} mi`);
