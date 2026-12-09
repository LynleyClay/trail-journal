/**
 * Snapshot CDTC public layers used for the CDT field lists.
 *
 * Gateway communities and water caches are copied as published.
 * Park camps are kept only when the point is within 1.5 miles of the
 * CDTC centerline, so a park-wide camp that the trail does not pass is left off.
 *
 * Then run scripts/build-cdt-field-stops.mjs.
 */
import { writeFileSync } from 'node:fs';

const GATEWAY =
  'https://services8.arcgis.com/WyuHwdftppQLa5KO/arcgis/rest/services/Gateway_Communities_2026_view/FeatureServer/0/query?where=1%3D1&outFields=NAME,STATE,NOTES&f=geojson&outSR=4326';
const WATER =
  'https://services8.arcgis.com/WyuHwdftppQLa5KO/arcgis/rest/services/CDT_Water_Caches_view/FeatureServer/0/query?where=1%3D1&outFields=Name,State,Website&f=geojson&outSR=4326';
const CENTERLINE =
  'https://services8.arcgis.com/WyuHwdftppQLa5KO/arcgis/rest/services/Continental_Divide_NST_3_view/FeatureServer/0/query?where=1%3D1&outFields=OBJECTID&returnGeometry=true&f=geojson&outSR=4326';
const CAMPS = [
  {
    park: 'Glacier',
    url: 'https://services8.arcgis.com/WyuHwdftppQLa5KO/arcgis/rest/services/2026_NPS_Campsites_view/FeatureServer/3/query?where=1%3D1&outFields=NAME,Website&f=geojson&outSR=4326',
    name: (p) => p.NAME,
    type: () => '',
  },
  {
    park: 'Yellowstone',
    url: 'https://services8.arcgis.com/WyuHwdftppQLa5KO/arcgis/rest/services/2026_NPS_Campsites_view/FeatureServer/2/query?where=1%3D1&outFields=POINAME,POIALTNAME,Permits&f=geojson&outSR=4326',
    name: (p) => p.POINAME,
    type: (p) => p.POIALTNAME || '',
  },
  {
    park: 'Rocky Mountain',
    url: 'https://services8.arcgis.com/WyuHwdftppQLa5KO/arcgis/rest/services/2026_NPS_Campsites_view/FeatureServer/1/query?where=1%3D1&outFields=MAPLABEL,CMPST_TYPE,Permits&f=geojson&outSR=4326',
    name: (p) => p.MAPLABEL,
    type: (p) => p.CMPST_TYPE || '',
  },
];
const BUFFER_MI = 1.5;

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

function segmentsFrom(geo) {
  const segments = [];
  for (const feature of geo.features) {
    const geometry = feature.geometry;
    const parts = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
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
  }
  return segments;
}

const CELL = 0.05;
function gridOf(segments) {
  const grid = new Map();
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    for (let la = Math.floor(s.minLat / CELL); la <= Math.floor(s.maxLat / CELL); la++) {
      for (let ln = Math.floor(s.minLng / CELL); ln <= Math.floor(s.maxLng / CELL); ln++) {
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
  for (let dLat = -8; dLat <= 8; dLat++) {
    for (let dLng = -8; dLng <= 8; dLng++) {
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

const [gateway, water, centerline] = await Promise.all([
  fetchJson(GATEWAY),
  fetchJson(WATER),
  fetchJson(CENTERLINE),
]);
writeFileSync(new URL('./cdt-gateway-communities.geojson', import.meta.url), JSON.stringify(gateway));
writeFileSync(new URL('./cdt-water-caches.geojson', import.meta.url), JSON.stringify(water));
console.log(`gateway ${gateway.features.length}, caches ${water.features.length}`);

console.log(`centerline features ${centerline.features.length}`);
const segments = segmentsFrom(centerline);
const grid = gridOf(segments);
console.log(`centerline segments ${segments.length}`);

const camps = [];
const dropped = [];
for (const layer of CAMPS) {
  const geo = await fetchJson(layer.url);
  for (const feature of geo.features) {
    const [lng, lat] = feature.geometry.coordinates;
    const offMi = nearestMiles({ lat, lng }, segments, grid);
    const row = {
      name: layer.name(feature.properties).trim(),
      park: layer.park,
      type: layer.type(feature.properties),
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      offMi: Math.round(offMi * 1000) / 1000,
    };
    if (offMi <= BUFFER_MI) camps.push(row);
    else dropped.push(row);
  }
}

const kept = [];
for (const camp of camps.sort((a, b) => a.lat - b.lat || a.name.localeCompare(b.name))) {
  const twin = kept.find(
    (k) => k.name === camp.name && Math.hypot(k.lat - camp.lat, k.lng - camp.lng) * 69 < 0.15,
  );
  if (twin) continue;
  kept.push(camp);
}

writeFileSync(
  new URL('./cdt-nps-camps.json', import.meta.url),
  JSON.stringify(
    {
      source:
        'CDTC NPS campsite layers for Glacier, Yellowstone, and Rocky Mountain, kept when within 1.5 miles of the CDTC centerline.',
      bufferMiles: BUFFER_MI,
      camps: kept,
    },
    null,
    2,
  ) + '\n',
);
console.log(`camps kept ${kept.length}, dropped ${dropped.length}`);
for (const camp of dropped) console.log(`  drop ${camp.offMi.toFixed(2)} mi  ${camp.park}  ${camp.name}`);
for (const camp of kept) console.log(`  keep ${camp.offMi.toFixed(2)} mi  ${camp.park}  ${camp.name}`);
